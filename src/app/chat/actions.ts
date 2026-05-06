'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { BookingStatus } from '@/types/database'
import { ProductDetail } from '@/app/freelancer/actions'

// ── Types ─────────────────────────────────────────────────────────────────────

export type ThreadListItem = {
  threadId: string
  otherUserName: string
  otherUserAvatar: string
  productName: string | null
  bookingId: string | null
  bookingStatus: BookingStatus | null
  lastMessage: string | null
  lastMessageAt: string | null
  createdAt: string
}

export type ThreadDetail = {
  threadId: string
  coupleId: string
  freelancerId: string       // freelancers.id
  product: ProductDetail | null
  booking: {
    id: string
    status: BookingStatus
    serviceDate: string
    timeNote: string | null
    price: number | null
    rejectReason: string | null
  } | null
  otherUserName: string
  otherUserAvatar: string
  myProfileId: string
  isCouple: boolean
}

export type DirectMsg = {
  id: string
  senderId: string
  senderName: string
  senderAvatar: string
  text: string
  isSystem: boolean
  createdAt: string
}

export type AppNotification = {
  id: string
  type: string
  content: string
  bookingId: string | null
  isRead: boolean
  createdAt: string
}

// ── Thread creation / lookup ──────────────────────────────────────────────────

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// freelancerId must be freelancers.id (NOT profiles.id)
export async function createOrGetThread(
  freelancerId: string,
  productId?: string,
): Promise<{ threadId?: string; error?: string }> {
  console.log('[createOrGetThread] start', { freelancerId, productId })

  // Guard: both IDs must be valid UUIDs — mock/invalid IDs must be rejected up-front
  if (!UUID_RE.test(freelancerId)) {
    console.log('[createOrGetThread] invalid freelancerId (not UUID)', freelancerId)
    return { error: '모크 데이터는 문의가 지원되지 않아요. 실제 프리랜서에게 문의해 주세요.' }
  }

  const validProductId = productId && UUID_RE.test(productId) ? productId : undefined
  console.log('[createOrGetThread] validProductId', validProductId)

  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    console.log('[createOrGetThread] auth', { userId: user?.id, authError: authError?.message })
    if (authError || !user) return { error: '로그인이 필요합니다.' }

    // Find existing thread by couple + freelancer + product_id
    const admin = createAdminClient()
    const existingBase = admin
      .from('chat_threads')
      .select('id')
      .eq('couple_id', user.id)
      .eq('freelancer_id', freelancerId)

    const { data: existing, error: selectError } = validProductId
      ? await existingBase.eq('product_id', validProductId).maybeSingle()
      : await existingBase.is('product_id', null).maybeSingle()

    console.log('[createOrGetThread] select result', { existing, selectError: selectError?.message })

    if (selectError) {
      console.error('[createOrGetThread] select error', selectError.message)
      return { error: '채팅방 조회 중 오류가 발생했습니다.' }
    }
    if (existing?.id) {
      console.log('[createOrGetThread] found existing thread', existing.id)
      return { threadId: existing.id }
    }

    // Create new thread
    console.log('[createOrGetThread] inserting new thread...')
    const { data: rows, error: insertError } = await supabase
      .from('chat_threads')
      .insert({
        couple_id: user.id,
        freelancer_id: freelancerId,
        product_id: validProductId ?? null,
      })
      .select('id')

    console.log('[createOrGetThread] insert result', { rows, insertError: insertError?.message, details: insertError?.details })

    if (insertError) {
      // Unique constraint violation — another request already created the thread, fetch it
      if (insertError.code === '23505') {
        const { data: retry } = validProductId
          ? await admin.from('chat_threads').select('id').eq('couple_id', user.id).eq('freelancer_id', freelancerId).eq('product_id', validProductId).maybeSingle()
          : await admin.from('chat_threads').select('id').eq('couple_id', user.id).eq('freelancer_id', freelancerId).is('product_id', null).maybeSingle()
        if (retry?.id) return { threadId: retry.id }
      }
      console.error('[createOrGetThread] insert error', insertError.message, insertError.details)
      return { error: insertError.message }
    }

    const threadId = Array.isArray(rows) ? rows[0]?.id : (rows as { id: string } | null)?.id
    console.log('[createOrGetThread] threadId', threadId)
    if (!threadId) return { error: '채팅방 생성에 실패했습니다. 잠시 후 다시 시도해주세요.' }

    revalidatePath('/chat')
    return { threadId }
  } catch (e) {
    console.error('[createOrGetThread] unexpected', e)
    return { error: '채팅방 생성 중 오류가 발생했습니다.' }
  }
}

export async function getOrCreateThreadForBooking(bookingId: string): Promise<string | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // 1. Thread with booking_id
  const { data: byBooking } = await supabase
    .from('chat_threads')
    .select('id')
    .eq('booking_id', bookingId)
    .maybeSingle()
  if (byBooking) return byBooking.id

  // 2. Look up booking details
  const { data: booking } = await supabase
    .from('bookings')
    .select('couple_id, freelancer_id, product_id')
    .eq('id', bookingId)
    .maybeSingle()
  if (!booking) return null

  const b = booking as { couple_id: string; freelancer_id: string; product_id: string | null }

  // 3. Thread by (couple, freelancer, product)
  let q = supabase
    .from('chat_threads')
    .select('id')
    .eq('couple_id', b.couple_id)
    .eq('freelancer_id', b.freelancer_id)

  if (b.product_id) {
    q = q.eq('product_id', b.product_id)
  } else {
    q = q.is('product_id', null)
  }

  const { data: existing } = await q.maybeSingle()

  if (existing) {
    // Link booking to existing thread
    await supabase.from('chat_threads').update({ booking_id: bookingId }).eq('id', existing.id)
    return existing.id
  }

  // 4. Create new thread
  const { data: created, error } = await supabase
    .from('chat_threads')
    .insert({
      couple_id: b.couple_id,
      freelancer_id: b.freelancer_id,
      product_id: b.product_id ?? null,
      booking_id: bookingId,
    })
    .select('id')
    .single()

  if (error) return null
  return created.id
}

export async function linkBookingToThread(threadId: string, bookingId: string): Promise<void> {
  const supabase = await createClient()
  await supabase.from('chat_threads').update({ booking_id: bookingId }).eq('id', threadId)
}

// ── Thread list ───────────────────────────────────────────────────────────────

export async function getMyThreads(): Promise<ThreadListItem[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  console.log('[getMyThreads] user', user?.id)
  if (!user) return []

  const admin = createAdminClient()
  const { data: myFreelancer } = await admin
    .from('freelancers').select('id').eq('profile_id', user.id).maybeSingle()
  console.log('[getMyThreads] myFreelancer', myFreelancer)

  let q = admin
    .from('chat_threads')
    .select('id, couple_id, freelancer_id, product_id, created_at')
    .order('created_at', { ascending: false })

  if (myFreelancer) {
    q = q.or(`couple_id.eq.${user.id},freelancer_id.eq.${myFreelancer.id}`)
  } else {
    q = q.eq('couple_id', user.id)
  }

  const { data: threads, error: threadsError } = await q
  console.log('[getMyThreads] threads', threads?.length, 'error', threadsError?.message, threadsError?.code, threadsError?.details)
  if (!threads?.length) return []

  type ThreadRow = { id: string; couple_id: string; freelancer_id: string; product_id: string | null; created_at: string }
  const rows = threads as unknown as ThreadRow[]

  const flIds = [...new Set(rows.map(t => t.freelancer_id))]
  const coupleIds = [...new Set(rows.map(t => t.couple_id))]
  const productIds = [...new Set(rows.map(t => t.product_id).filter(Boolean))] as string[]

  const { data: flRecs } = await supabase.from('freelancers').select('id, profile_id').in('id', flIds)
  const flProfileIds = (flRecs ?? []).map((f: { profile_id: string }) => f.profile_id)
  const allProfileIds = [...new Set([...coupleIds, ...flProfileIds])]

  const [profilesRes, productsRes] = await Promise.all([
    supabase.from('profiles').select('id, name, avatar_url').in('id', allProfileIds),
    productIds.length > 0
      ? supabase.from('products').select('id, name').in('id', productIds)
      : { data: [] },
  ])

  const flProfileMap: Record<string, string> = {}
  for (const f of (flRecs ?? []) as { id: string; profile_id: string }[]) flProfileMap[f.id] = f.profile_id
  const profileMap: Record<string, { name: string; avatar_url: string | null }> = {}
  for (const p of (profilesRes.data ?? []) as { id: string; name: string; avatar_url: string | null }[]) profileMap[p.id] = p
  const productMap: Record<string, string> = {}
  for (const p of (productsRes.data ?? []) as { id: string; name: string }[]) productMap[p.id] = p.name

  const lastMsgResults = await Promise.all(
    rows.map(t =>
      admin.from('direct_messages')
        .select('text, created_at')
        .eq('thread_id', t.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
    )
  )

  return rows.map((t, i) => {
    const isMyFreelancer = myFreelancer && t.freelancer_id === myFreelancer.id
    const otherProfileId = isMyFreelancer ? t.couple_id : (flProfileMap[t.freelancer_id] ?? t.freelancer_id)
    const other = profileMap[otherProfileId]
    const lastMsg = lastMsgResults[i].data as { text: string; created_at: string } | null

    return {
      threadId: t.id,
      otherUserName: other?.name ?? '알 수 없음',
      otherUserAvatar: other?.avatar_url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${otherProfileId}`,
      productName: t.product_id ? (productMap[t.product_id] ?? null) : null,
      bookingId: null,
      bookingStatus: null,
      lastMessage: lastMsg?.text ?? null,
      lastMessageAt: lastMsg?.created_at ?? null,
      createdAt: t.created_at,
    }
  }).filter(t => t.lastMessage !== null).sort((a, b) => {
    const aTime = a.lastMessageAt ?? a.createdAt
    const bTime = b.lastMessageAt ?? b.createdAt
    return bTime.localeCompare(aTime)
  })
}

// ── Thread detail ─────────────────────────────────────────────────────────────

export async function getThreadDetail(threadId: string): Promise<ThreadDetail | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // Use admin client to bypass RLS for thread lookup
  const admin = createAdminClient()
  const { data: thread } = await admin
    .from('chat_threads')
    .select('id, couple_id, freelancer_id, product_id')
    .eq('id', threadId)
    .maybeSingle()

  if (!thread) return null

  // Auth check: only participants can access
  const t = thread as { id: string; couple_id: string; freelancer_id: string; product_id: string | null; booking_id: null }
  const { data: flRec } = await admin.from('freelancers').select('profile_id').eq('id', t.freelancer_id).maybeSingle()
  const isParticipant = t.couple_id === user.id || (flRec as { profile_id: string } | null)?.profile_id === user.id
  if (!isParticipant) return null

  const flProfileId = (flRec as { profile_id: string } | null)?.profile_id ?? t.freelancer_id
  const isCouple = t.couple_id === user.id
  const otherProfileId = isCouple ? flProfileId : t.couple_id

  const [otherProfileRes, productRes, bookingRes] = await Promise.all([
    supabase.from('profiles').select('name, avatar_url').eq('id', otherProfileId).maybeSingle(),
    t.product_id
      ? supabase.from('products')
          .select('id, category, name, price, description, discount_type, discount_value, location, available_dates, max_per_day, is_active')
          .eq('id', t.product_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    t.booking_id
      ? supabase.from('bookings')
          .select('id, status, service_date, time_note, price, reject_reason')
          .eq('id', t.booking_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  const op = otherProfileRes.data as { name: string; avatar_url: string | null } | null

  let product: ProductDetail | null = null
  if (productRes.data) {
    const pr = productRes.data as {
      id: string; category: string | null; name: string; price: number; description: string | null
      discount_type: 'none' | 'percent' | 'coupon'; discount_value: string | null
      location: string | null; available_dates: string[] | null; max_per_day: number | null; is_active: boolean
    }
    product = {
      id: pr.id,
      category: pr.category,
      name: pr.name,
      price: pr.price,
      description: pr.description,
      discountType: pr.discount_type,
      discountValue: pr.discount_value,
      location: pr.location,
      availableDates: pr.available_dates ?? [],
      maxPerDay: pr.max_per_day ?? 1,
      isActive: pr.is_active,
    }
  }

  let booking: ThreadDetail['booking'] = null
  if (bookingRes.data) {
    const b = bookingRes.data as {
      id: string; status: string; service_date: string; time_note: string | null
      price: number | null; reject_reason: string | null
    }
    booking = {
      id: b.id,
      status: b.status as BookingStatus,
      serviceDate: b.service_date,
      timeNote: b.time_note,
      price: b.price,
      rejectReason: b.reject_reason,
    }
  }

  return {
    threadId: t.id,
    coupleId: t.couple_id,
    freelancerId: t.freelancer_id,
    product,
    booking,
    otherUserName: op?.name ?? '알 수 없음',
    otherUserAvatar: op?.avatar_url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${otherProfileId}`,
    myProfileId: user.id,
    isCouple,
  }
}

// ── Messages ──────────────────────────────────────────────────────────────────

export async function getThreadMessages(threadId: string): Promise<DirectMsg[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  console.log('[getThreadMessages] user', user?.id, 'threadId', threadId)
  if (!user) return []

  const admin = createAdminClient()
  const { data: messages, error } = await admin
    .from('direct_messages')
    .select('id, sender_id, text, is_system, created_at')
    .eq('thread_id', threadId)
    .order('created_at', { ascending: true })
    .limit(200)

  console.log('[getThreadMessages] rows', messages?.length, 'error', error?.message, error?.details)
  if (!messages?.length) return []

  type MsgRow = { id: string; sender_id: string; text: string; is_system: boolean; created_at: string }
  const rows = messages as unknown as MsgRow[]
  const senderIds = [...new Set(rows.map(m => m.sender_id))]

  const { data: profiles } = await supabase
    .from('profiles').select('id, name, avatar_url').in('id', senderIds)

  const profileMap: Record<string, { name: string; avatar_url: string | null }> = {}
  for (const p of (profiles ?? []) as { id: string; name: string; avatar_url: string | null }[]) profileMap[p.id] = p

  return rows.map(m => ({
    id: m.id,
    senderId: m.sender_id,
    senderName: profileMap[m.sender_id]?.name ?? '알 수 없음',
    senderAvatar: profileMap[m.sender_id]?.avatar_url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${m.sender_id}`,
    text: m.text,
    isSystem: m.is_system,
    createdAt: m.created_at,
  }))
}

export async function sendThreadMessage(
  threadId: string,
  text: string,
  isSystem = false,
): Promise<{ error?: string; message?: DirectMsg }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const { data, error } = await supabase.from('direct_messages').insert({
    thread_id: threadId,
    sender_id: user.id,
    text: text.trim(),
    is_system: isSystem,
  }).select('id, sender_id, text, is_system, created_at').single()

  console.log('[sendThreadMessage]', { threadId, userId: user.id, error: error?.message, details: error?.details })
  if (error) return { error: error.message }

  const row = data as { id: string; sender_id: string; text: string; is_system: boolean; created_at: string }
  return {
    message: {
      id: row.id,
      senderId: row.sender_id,
      senderName: '나',
      senderAvatar: `https://api.dicebear.com/7.x/thumbs/svg?seed=${row.sender_id}`,
      text: row.text,
      isSystem: row.is_system,
      createdAt: row.created_at,
    }
  }
}

// ── Notifications ─────────────────────────────────────────────────────────────

export async function getMyNotifications(): Promise<AppNotification[]> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []

    const { data } = await supabase
      .from('notifications')
      .select('id, type, content, booking_id, is_read, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)

    return ((data ?? []) as {
      id: string; type: string; content: string; booking_id: string | null; is_read: boolean; created_at: string
    }[]).map(n => ({
      id: n.id,
      type: n.type,
      content: n.content,
      bookingId: n.booking_id,
      isRead: n.is_read,
      createdAt: n.created_at,
    }))
  } catch {
    return []
  }
}

export async function markAllNotificationsRead(): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', user.id)
    .eq('is_read', false)
}
