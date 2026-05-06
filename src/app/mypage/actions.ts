'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { ServiceCategory, BookingStatus } from '@/types/database'

export async function updateProfile(updates: {
  name?: string
  phone?: string
  avatarUrl?: string
  badge?: string
  dDay?: number
}): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const hasCore = updates.name !== undefined || updates.phone !== undefined || updates.avatarUrl !== undefined
  if (hasCore) {
    const { error } = await supabase
      .from('profiles')
      .update({
        name: updates.name,
        phone: updates.phone ?? null,
        avatar_url: updates.avatarUrl,
      })
      .eq('id', user.id)
    if (error) return { error: error.message }
  }

  const hasOptional = updates.badge !== undefined || updates.dDay !== undefined
  if (hasOptional) {
    await supabase
      .from('profiles')
      .update({ badge: updates.badge, d_day: updates.dDay })
      .eq('id', user.id)
  }

  revalidatePath('/mypage')
  return {}
}

export async function registerFreelancer(data: {
  categories: ServiceCategory[]
  bio: string
  location: string
  priceMin: number
  priceMax: number
  isAvailable: boolean
  portfolioUrls: string[]
  products: {
    name: string
    price: number
    description: string
    discountType: 'none' | 'percent' | 'coupon'
    discountValue: string
    category: string
  }[]
  availableDates: string[]
}): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const primaryCategory = data.categories[0]

  const { data: freelancer, error: freelancerError } = await supabase
    .from('freelancers')
    .upsert(
      {
        profile_id: user.id,
        category: primaryCategory,
        categories: data.categories,
        bio: data.bio,
        location: data.location,
        price_range_min: data.priceMin,
        price_range_max: data.priceMax,
        is_available: data.isAvailable,
        available_dates: data.availableDates,
      },
      { onConflict: 'profile_id' }
    )
    .select('id')
    .single()

  if (freelancerError) return { error: freelancerError.message }

  await supabase.from('portfolio_items').delete().eq('freelancer_id', freelancer.id)
  if (data.portfolioUrls.length > 0) {
    const { error: portfolioError } = await supabase.from('portfolio_items').insert(
      data.portfolioUrls.map((url, i) => ({
        freelancer_id: freelancer.id,
        image_url: url,
        order_index: i,
      }))
    )
    if (portfolioError) return { error: portfolioError.message }
  }

  await supabase.from('products').delete().eq('freelancer_id', freelancer.id)
  if (data.products.length > 0) {
    const { error: productsError } = await supabase.from('products').insert(
      data.products.map((p, i) => ({
        freelancer_id: freelancer.id,
        category: p.category || null,
        name: p.name,
        price: p.price,
        description: p.description || null,
        discount_type: p.discountType,
        discount_value: p.discountValue || null,
        order_index: i,
      }))
    )
    if (productsError) return { error: productsError.message }
  }

  await supabase.from('profiles').update({ role: 'freelancer' }).eq('id', user.id)

  revalidatePath('/mypage')
  return {}
}

export async function toggleAvailability(isAvailable: boolean): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const { error } = await supabase
    .from('freelancers')
    .update({ is_available: isAvailable })
    .eq('profile_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/mypage')
  return {}
}

// ── Freelancer profile edit ───────────────────────────────────────────────────

export async function updateFreelancerInfo(data: {
  categories: ServiceCategory[]
  bio: string
  location: string
  priceMin: number
  priceMax: number
  isAvailable: boolean
}): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const { error } = await supabase
    .from('freelancers')
    .update({
      category: data.categories[0],
      categories: data.categories,
      bio: data.bio,
      location: data.location,
      price_range_min: data.priceMin,
      price_range_max: data.priceMax,
      is_available: data.isAvailable,
    })
    .eq('profile_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/mypage')
  return {}
}

// ── Product management ────────────────────────────────────────────────────────

export type MyProduct = {
  id: string
  category: string | null
  name: string
  price: number
  description: string | null
  discount_type: 'none' | 'percent' | 'coupon'
  discount_value: string | null
  location: string | null
  available_dates: string[] | null
  max_per_day: number
  order_index: number
}

export async function getMyProducts(): Promise<MyProduct[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: freelancer } = await supabase
    .from('freelancers')
    .select('id')
    .eq('profile_id', user.id)
    .maybeSingle()

  if (!freelancer) return []

  const { data } = await supabase
    .from('products')
    .select('id, category, name, price, description, discount_type, discount_value, location, available_dates, max_per_day, order_index')
    .eq('freelancer_id', freelancer.id)
    .order('order_index')
    .order('created_at')

  return (data ?? []) as unknown as MyProduct[]
}

export async function upsertProduct(data: {
  id?: string
  category: string
  name: string
  price: number
  description: string
  discountType: 'none' | 'percent' | 'coupon'
  discountValue: string
  location: string
  availableDates: string[]
  maxPerDay: number
}): Promise<{ error?: string; productId?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const { data: freelancer } = await supabase
    .from('freelancers')
    .select('id')
    .eq('profile_id', user.id)
    .maybeSingle()

  if (!freelancer) return { error: '프리랜서 프로필이 없습니다.' }

  const payload = {
    category: data.category || null,
    name: data.name,
    price: data.price,
    description: data.description || null,
    discount_type: data.discountType,
    discount_value: data.discountValue || null,
    location: data.location || null,
    available_dates: data.availableDates,
    max_per_day: data.maxPerDay || 1,
  }

  if (data.id) {
    const { error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', data.id)
      .eq('freelancer_id', freelancer.id)
    if (error) return { error: error.message }
    revalidatePath('/mypage')
    return { productId: data.id }
  }

  const { data: created, error } = await supabase
    .from('products')
    .insert({ ...payload, freelancer_id: freelancer.id })
    .select('id')
    .single()

  if (error) return { error: error.message }
  revalidatePath('/mypage')
  return { productId: created.id }
}

export async function deleteProductById(productId: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const { data: freelancer } = await supabase
    .from('freelancers')
    .select('id')
    .eq('profile_id', user.id)
    .maybeSingle()

  if (!freelancer) return { error: '프리랜서 프로필이 없습니다.' }

  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', productId)
    .eq('freelancer_id', freelancer.id)

  if (error) return { error: error.message }
  revalidatePath('/mypage')
  return {}
}

// ── Couple's own bookings ─────────────────────────────────────────────────────

export type CoupleBooking = {
  id: string
  freelancerName: string
  freelancerAvatar: string
  productName: string | null
  serviceDate: string
  timeNote: string | null
  status: BookingStatus
  price: number | null
  createdAt: string
  rejectReason: string | null
  hasReview: boolean
}

export async function getMyCoupleBookings(): Promise<CoupleBooking[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: bookings } = await supabase
    .from('bookings')
    .select('id, freelancer_id, product_id, service_date, time_note, status, price, created_at, reject_reason')
    .eq('couple_id', user.id)
    .order('created_at', { ascending: false })

  if (!bookings?.length) return []

  const freelancerIds = [...new Set(bookings.map((b: { freelancer_id: string }) => b.freelancer_id))]
  const productIds = [...new Set(
    bookings.map((b: { product_id: string | null }) => b.product_id).filter(Boolean)
  )] as string[]

  const { data: freelancers } = await supabase
    .from('freelancers')
    .select('id, profile_id')
    .in('id', freelancerIds)

  const profileIds = (freelancers ?? []).map((f: { profile_id: string }) => f.profile_id)

  const bookingIds = bookings.map((b: { id: string }) => b.id)
  const [profilesResult, productsResult, reviewsResult] = await Promise.all([
    profileIds.length > 0
      ? supabase.from('profiles').select('id, name, avatar_url').in('id', profileIds)
      : { data: [] },
    productIds.length > 0
      ? supabase.from('products').select('id, name').in('id', productIds)
      : { data: [] },
    supabase.from('reviews').select('booking_id').in('booking_id', bookingIds),
  ])

  const freelancerProfileMap: Record<string, string> = {}
  for (const f of (freelancers ?? []) as { id: string; profile_id: string }[]) {
    freelancerProfileMap[f.id] = f.profile_id
  }
  const profileMap: Record<string, { name: string; avatar_url: string | null }> = {}
  for (const p of (profilesResult.data ?? []) as { id: string; name: string; avatar_url: string | null }[]) {
    profileMap[p.id] = p
  }
  const productMap: Record<string, string> = {}
  for (const p of (productsResult.data ?? []) as { id: string; name: string }[]) {
    productMap[p.id] = p.name
  }
  const reviewedBookingIds = new Set(
    (reviewsResult.data ?? []).map((r: { booking_id: string }) => r.booking_id)
  )

  return bookings.map((b: {
    id: string; freelancer_id: string; product_id: string | null; service_date: string
    time_note: string | null; status: string; price: number | null; created_at: string
    reject_reason: string | null
  }) => {
    const profileId = freelancerProfileMap[b.freelancer_id]
    const profile = profileId ? profileMap[profileId] : undefined
    return {
      id: b.id,
      freelancerName: profile?.name ?? '알 수 없음',
      freelancerAvatar: profile?.avatar_url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${b.freelancer_id}`,
      productName: b.product_id ? (productMap[b.product_id] ?? null) : null,
      serviceDate: b.service_date,
      timeNote: b.time_note,
      status: b.status as BookingStatus,
      price: b.price,
      createdAt: new Date(b.created_at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }),
      rejectReason: b.reject_reason,
      hasReview: reviewedBookingIds.has(b.id),
    }
  })
}

// ── Reviews ───────────────────────────────────────────────────────────────────

export type MyWrittenReview = {
  id: string
  bookingId: string
  freelancerName: string
  freelancerAvatar: string
  category: string | null
  serviceDate: string
  rating: number
  comment: string | null
  createdAt: string
}

export type ReceivedReview = {
  id: string
  coupleName: string
  coupleAvatar: string
  serviceDate: string
  rating: number
  comment: string | null
  createdAt: string
}

export async function writeReview(
  bookingId: string,
  rating: number,
  comment: string | null,
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const { data: booking } = await supabase
    .from('bookings')
    .select('couple_id, freelancer_id, status, service_date')
    .eq('id', bookingId)
    .eq('couple_id', user.id)
    .maybeSingle()

  if (!booking) return { error: '예약을 찾을 수 없습니다.' }
  const b = booking as { couple_id: string; freelancer_id: string; status: string; service_date: string }
  if (b.status !== 'completed' && b.status !== 'confirmed') return { error: '확정된 예약에만 리뷰를 작성할 수 있습니다.' }
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const serviceDate = new Date(b.service_date); serviceDate.setHours(0, 0, 0, 0)
  if (serviceDate >= today) return { error: '예약일 이후에 리뷰를 작성할 수 있습니다.' }

  const { error } = await supabase.from('reviews').insert({
    booking_id: bookingId,
    couple_id: user.id,
    freelancer_id: b.freelancer_id,
    rating,
    comment: comment?.trim() || null,
  })

  if (error) return { error: error.message }
  revalidatePath('/mypage')
  return {}
}

export async function getMyWrittenReviews(): Promise<MyWrittenReview[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: reviews } = await supabase
    .from('reviews')
    .select('id, booking_id, freelancer_id, rating, comment, created_at')
    .eq('couple_id', user.id)
    .order('created_at', { ascending: false })

  if (!reviews?.length) return []

  type RRow = { id: string; booking_id: string; freelancer_id: string; rating: number; comment: string | null; created_at: string }
  const rows = reviews as unknown as RRow[]

  const bookingIds = rows.map(r => r.booking_id)
  const freelancerIds = [...new Set(rows.map(r => r.freelancer_id))]

  const [bookingsRes, freelancersRes] = await Promise.all([
    supabase.from('bookings').select('id, service_date').in('id', bookingIds),
    supabase.from('freelancers').select('id, profile_id, category').in('id', freelancerIds),
  ])

  const bookingDateMap: Record<string, string> = {}
  for (const b of (bookingsRes.data ?? []) as { id: string; service_date: string }[]) {
    bookingDateMap[b.id] = b.service_date
  }
  const flProfileIds = (freelancersRes.data ?? []).map((f: { profile_id: string }) => f.profile_id)
  const { data: profiles } = await supabase.from('profiles').select('id, name, avatar_url').in('id', flProfileIds)
  const profileMap: Record<string, { name: string; avatar_url: string | null }> = {}
  for (const p of (profiles ?? []) as { id: string; name: string; avatar_url: string | null }[]) profileMap[p.id] = p
  const flMap: Record<string, { profile_id: string; category: string | null }> = {}
  for (const f of (freelancersRes.data ?? []) as { id: string; profile_id: string; category: string | null }[]) flMap[f.id] = f

  return rows.map(r => {
    const fl = flMap[r.freelancer_id]
    const profile = fl ? profileMap[fl.profile_id] : undefined
    return {
      id: r.id,
      bookingId: r.booking_id,
      freelancerName: profile?.name ?? '알 수 없음',
      freelancerAvatar: profile?.avatar_url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${r.freelancer_id}`,
      category: fl?.category ?? null,
      serviceDate: bookingDateMap[r.booking_id] ?? '',
      rating: r.rating,
      comment: r.comment,
      createdAt: new Date(r.created_at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }),
    }
  })
}

export async function getMyReceivedReviews(): Promise<{ reviews: ReceivedReview[]; avgRating: number; total: number }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { reviews: [], avgRating: 0, total: 0 }

  const { data: myFreelancer } = await supabase
    .from('freelancers').select('id').eq('profile_id', user.id).maybeSingle()
  if (!myFreelancer) return { reviews: [], avgRating: 0, total: 0 }

  const { data: reviews } = await supabase
    .from('reviews')
    .select('id, booking_id, couple_id, rating, comment, created_at')
    .eq('freelancer_id', myFreelancer.id)
    .order('created_at', { ascending: false })

  if (!reviews?.length) return { reviews: [], avgRating: 0, total: 0 }

  type RRow = { id: string; booking_id: string; couple_id: string; rating: number; comment: string | null; created_at: string }
  const rows = reviews as unknown as RRow[]

  const coupleIds = [...new Set(rows.map(r => r.couple_id))]
  const bookingIds = rows.map(r => r.booking_id)

  const [profilesRes, bookingsRes] = await Promise.all([
    supabase.from('profiles').select('id, name, avatar_url').in('id', coupleIds),
    supabase.from('bookings').select('id, service_date').in('id', bookingIds),
  ])

  const profileMap: Record<string, { name: string; avatar_url: string | null }> = {}
  for (const p of (profilesRes.data ?? []) as { id: string; name: string; avatar_url: string | null }[]) profileMap[p.id] = p
  const bookingDateMap: Record<string, string> = {}
  for (const b of (bookingsRes.data ?? []) as { id: string; service_date: string }[]) bookingDateMap[b.id] = b.service_date

  const total = rows.length
  const avgRating = total > 0 ? rows.reduce((s, r) => s + r.rating, 0) / total : 0

  return {
    reviews: rows.map(r => {
      const profile = profileMap[r.couple_id]
      return {
        id: r.id,
        coupleName: profile?.name ?? '알 수 없음',
        coupleAvatar: profile?.avatar_url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${r.couple_id}`,
        serviceDate: bookingDateMap[r.booking_id] ?? '',
        rating: r.rating,
        comment: r.comment,
        createdAt: new Date(r.created_at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }),
      }
    }),
    avgRating,
    total,
  }
}

// ── Favorites (관심상품) ───────────────────────────────────────────────────────

export type FavoritedFreelancer = {
  favoriteId: string
  freelancerId: string
  name: string
  avatarUrl: string
  category: string
  location: string
  rating: number
  reviewCount: number
  priceMin: number
  priceMax: number
  portfolioUrl: string
}

export async function toggleFavorite(freelancerId: string): Promise<{ isFavorited: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { isFavorited: false, error: '로그인이 필요합니다.' }

  const { data: existing } = await supabase
    .from('favorites')
    .select('id')
    .eq('user_id', user.id)
    .eq('freelancer_id', freelancerId)
    .maybeSingle()

  if (existing) {
    await supabase.from('favorites').delete().eq('id', existing.id)
    revalidatePath('/mypage')
    return { isFavorited: false }
  }

  const { error } = await supabase.from('favorites').insert({ user_id: user.id, freelancer_id: freelancerId })
  if (error) return { isFavorited: false, error: error.message }
  revalidatePath('/mypage')
  return { isFavorited: true }
}

export async function checkIsFavorite(freelancerId: string): Promise<boolean> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false

  const { data } = await supabase
    .from('favorites')
    .select('id')
    .eq('user_id', user.id)
    .eq('freelancer_id', freelancerId)
    .maybeSingle()

  return !!data
}

export async function getFavorites(): Promise<FavoritedFreelancer[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: favs } = await supabase
    .from('favorites')
    .select('id, freelancer_id, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (!favs?.length) return []

  type FavRow = { id: string; freelancer_id: string; created_at: string }
  const rows = favs as unknown as FavRow[]
  const freelancerIds = rows.map(f => f.freelancer_id)

  const { data: freelancers } = await supabase
    .from('freelancers')
    .select('id, profile_id, category, location, price_range_min, price_range_max, rating, review_count')
    .in('id', freelancerIds)

  if (!freelancers?.length) return []

  type FlRow = { id: string; profile_id: string; category: string; location: string | null; price_range_min: number | null; price_range_max: number | null; rating: number; review_count: number }
  const flRows = freelancers as unknown as FlRow[]
  const profileIds = flRows.map(f => f.profile_id)

  const [profilesRes, portfolioRes] = await Promise.all([
    supabase.from('profiles').select('id, name, avatar_url').in('id', profileIds),
    supabase
      .from('portfolio_items')
      .select('freelancer_id, image_url, order_index')
      .in('freelancer_id', freelancerIds)
      .order('order_index')
      .limit(freelancerIds.length),
  ])

  const profileMap: Record<string, { name: string; avatar_url: string | null }> = {}
  for (const p of (profilesRes.data ?? []) as { id: string; name: string; avatar_url: string | null }[]) {
    profileMap[p.id] = p
  }
  const portfolioMap: Record<string, string> = {}
  for (const item of (portfolioRes.data ?? []) as { freelancer_id: string; image_url: string; order_index: number }[]) {
    if (!portfolioMap[item.freelancer_id]) portfolioMap[item.freelancer_id] = item.image_url
  }

  const flMap: Record<string, FlRow> = {}
  for (const f of flRows) flMap[f.id] = f

  return rows
    .filter(r => flMap[r.freelancer_id])
    .map(r => {
      const fl = flMap[r.freelancer_id]
      const profile = profileMap[fl.profile_id]
      return {
        favoriteId: r.id,
        freelancerId: r.freelancer_id,
        name: profile?.name ?? '알 수 없음',
        avatarUrl: profile?.avatar_url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${r.freelancer_id}`,
        category: fl.category,
        location: fl.location ?? '',
        rating: fl.rating,
        reviewCount: fl.review_count,
        priceMin: fl.price_range_min ?? 0,
        priceMax: fl.price_range_max ?? 0,
        portfolioUrl: portfolioMap[r.freelancer_id] ?? '',
      }
    })
}

// ── Home screen: fetch registered freelancers ─────────────────────────────────

interface FreelancerRow {
  id: string
  profile_id: string
  category: string
  categories: string[] | null
  bio: string | null
  location: string | null
  price_range_min: number | null
  price_range_max: number | null
  rating: number
  review_count: number
  is_available: boolean
}

interface ProfileRow {
  id: string
  name: string
  avatar_url: string | null
}

interface PortfolioRow {
  freelancer_id: string
  image_url: string
  order_index: number
}

export async function getFreelancerList() {
  const supabase = await createClient()

  const { data: freelancers } = await supabase
    .from('freelancers')
    .select('id, profile_id, category, categories, bio, location, price_range_min, price_range_max, rating, review_count, is_available')
    .order('rating', { ascending: false })
    .limit(30)

  if (!freelancers?.length) return []

  const rows = freelancers as unknown as FreelancerRow[]
  const profileIds = rows.map(f => f.profile_id)
  const freelancerIds = rows.map(f => f.id)

  const [profilesResult, portfolioResult, productsResult] = await Promise.all([
    supabase.from('profiles').select('id, name, avatar_url').in('id', profileIds),
    supabase
      .from('portfolio_items')
      .select('freelancer_id, image_url, order_index')
      .in('freelancer_id', freelancerIds)
      .order('order_index'),
    supabase
      .from('products')
      .select('freelancer_id, category, available_dates, price_range_min:price, location')
      .in('freelancer_id', freelancerIds)
      .eq('is_active', true),
  ])

  const profileMap: Record<string, ProfileRow> = {}
  for (const p of (profilesResult.data ?? []) as unknown as ProfileRow[]) {
    profileMap[p.id] = p
  }

  const portfolioMap: Record<string, string[]> = {}
  for (const item of (portfolioResult.data ?? []) as unknown as PortfolioRow[]) {
    if (!portfolioMap[item.freelancer_id]) portfolioMap[item.freelancer_id] = []
    portfolioMap[item.freelancer_id].push(item.image_url)
  }

  const productCatsMap: Record<string, ServiceCategory[]> = {}
  const productDatesMap: Record<string, string[]> = {}
  const productLocationsMap: Record<string, string[]> = {}
  for (const p of (productsResult.data ?? []) as {
    freelancer_id: string; category: string | null
    available_dates: string[] | null; location: string | null
  }[]) {
    if (p.category) {
      if (!productCatsMap[p.freelancer_id]) productCatsMap[p.freelancer_id] = []
      const cat = p.category as ServiceCategory
      if (!productCatsMap[p.freelancer_id].includes(cat)) productCatsMap[p.freelancer_id].push(cat)
    }
    if (p.available_dates?.length) {
      if (!productDatesMap[p.freelancer_id]) productDatesMap[p.freelancer_id] = []
      for (const d of p.available_dates) {
        if (!productDatesMap[p.freelancer_id].includes(d)) productDatesMap[p.freelancer_id].push(d)
      }
    }
    if (p.location) {
      if (!productLocationsMap[p.freelancer_id]) productLocationsMap[p.freelancer_id] = []
      if (!productLocationsMap[p.freelancer_id].includes(p.location)) {
        productLocationsMap[p.freelancer_id].push(p.location)
      }
    }
  }

  return rows.map(f => {
    const cats = (f.categories?.length ? f.categories : [f.category]).filter(Boolean) as ServiceCategory[]
    const productCategories = productCatsMap[f.id] ?? []
    return {
      id: f.id,
      name: profileMap[f.profile_id]?.name ?? '알 수 없음',
      category: cats[0] ?? ('hair_styling' as ServiceCategory),
      categories: cats,
      productCategories,
      location: f.location ?? '',
      rating: f.rating,
      review_count: f.review_count,
      price_range_min: f.price_range_min ?? 0,
      price_range_max: f.price_range_max ?? 0,
      is_available: f.is_available,
      avatar_url: profileMap[f.profile_id]?.avatar_url ?? '',
      portfolio_preview: portfolioMap[f.id] ?? [],
      bio: f.bio ?? '',
      allAvailableDates: productDatesMap[f.id] ?? [],
      productLocations: productLocationsMap[f.id] ?? [],
    }
  })
}
