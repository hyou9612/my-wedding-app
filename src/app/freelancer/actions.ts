'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { ServiceCategory, BookingStatus } from '@/types/database'

export type ProductDetail = {
  id: string
  category: string | null
  name: string
  price: number
  description: string | null
  discountType: 'none' | 'percent' | 'coupon'
  discountValue: string | null
  location: string | null
  availableDates: string[]
  maxPerDay: number
  isActive: boolean
}

export type ReviewDetail = {
  id: string
  coupleName: string
  coupleAvatar: string
  rating: number
  comment: string | null
  createdAt: string
}

export type FreelancerDetail = {
  id: string
  profileId: string
  name: string
  avatarUrl: string
  categories: ServiceCategory[]
  bio: string
  location: string
  priceMin: number
  priceMax: number
  rating: number
  reviewCount: number
  isAvailable: boolean
  portfolio: string[]
  products: ProductDetail[]
  reviews: ReviewDetail[]
}

export async function getFreelancerDetail(freelancerId: string): Promise<FreelancerDetail | null> {
  const supabase = await createClient()

  const { data: freelancer } = await supabase
    .from('freelancers')
    .select('id, profile_id, category, categories, bio, location, price_range_min, price_range_max, rating, review_count, is_available')
    .eq('id', freelancerId)
    .maybeSingle()

  if (!freelancer) return null

  const f = freelancer as {
    id: string; profile_id: string; category: string; categories: string[] | null
    bio: string | null; location: string | null; price_range_min: number | null
    price_range_max: number | null; rating: number; review_count: number; is_available: boolean
  }

  const [profileResult, portfolioResult, productsResult, reviewsResult] = await Promise.all([
    supabase.from('profiles').select('id, name, avatar_url').eq('id', f.profile_id).maybeSingle(),
    supabase.from('portfolio_items').select('image_url, order_index').eq('freelancer_id', f.id).order('order_index'),
    supabase.from('products')
      .select('id, category, name, price, description, discount_type, discount_value, location, available_dates, max_per_day, is_active, order_index')
      .eq('freelancer_id', f.id)
      .eq('is_active', true)
      .order('order_index'),
    supabase.from('reviews')
      .select('id, rating, comment, created_at, couple_id')
      .eq('freelancer_id', f.id)
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  const profile = profileResult.data as { id: string; name: string; avatar_url: string | null } | null

  const coupleIds = (reviewsResult.data ?? []).map((r: { couple_id: string }) => r.couple_id)
  const coupleProfilesResult = coupleIds.length > 0
    ? await supabase.from('profiles').select('id, name, avatar_url').in('id', coupleIds)
    : { data: [] }
  const coupleMap: Record<string, { name: string; avatar_url: string | null }> = {}
  for (const cp of (coupleProfilesResult.data ?? []) as { id: string; name: string; avatar_url: string | null }[]) {
    coupleMap[cp.id] = cp
  }

  const cats = (f.categories?.length ? f.categories : [f.category]).filter(Boolean) as ServiceCategory[]

  const products: ProductDetail[] = (productsResult.data ?? []).map((p: {
    id: string; category: string | null; name: string; price: number; description: string | null
    discount_type: 'none' | 'percent' | 'coupon'; discount_value: string | null
    location: string | null; available_dates: string[] | null; max_per_day: number | null
    is_active: boolean
  }) => ({
    id: p.id,
    category: p.category,
    name: p.name,
    price: p.price,
    description: p.description,
    discountType: p.discount_type,
    discountValue: p.discount_value,
    location: p.location,
    availableDates: p.available_dates ?? [],
    maxPerDay: p.max_per_day ?? 1,
    isActive: p.is_active,
  }))

  const reviews: ReviewDetail[] = (reviewsResult.data ?? []).map((r: {
    id: string; rating: number; comment: string | null; created_at: string; couple_id: string
  }) => {
    const cp = coupleMap[r.couple_id]
    return {
      id: r.id,
      coupleName: cp?.name ?? '익명',
      coupleAvatar: cp?.avatar_url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${r.couple_id}`,
      rating: r.rating,
      comment: r.comment,
      createdAt: new Date(r.created_at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }),
    }
  })

  return {
    id: f.id,
    profileId: f.profile_id,
    name: profile?.name ?? '알 수 없음',
    avatarUrl: profile?.avatar_url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${f.id}`,
    categories: cats,
    bio: f.bio ?? '',
    location: f.location ?? '',
    priceMin: f.price_range_min ?? 0,
    priceMax: f.price_range_max ?? 0,
    rating: f.rating,
    reviewCount: f.review_count,
    isAvailable: f.is_available,
    portfolio: (portfolioResult.data ?? []).map((p: { image_url: string }) => p.image_url),
    products,
    reviews,
  }
}

export async function createBooking(data: {
  freelancerId: string
  productId: string
  serviceDate: string
  timeNote: string
  couponCode: string
  message: string
  price: number
}): Promise<{ error?: string; bookingId?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const { data: created, error } = await supabase
    .from('bookings')
    .insert({
      couple_id: user.id,
      freelancer_id: data.freelancerId,
      product_id: data.productId || null,
      service_date: data.serviceDate,
      time_note: data.timeNote || null,
      coupon_code: data.couponCode || null,
      message: data.message || null,
      price: data.price || null,
    })
    .select('id')
    .single()

  if (error) return { error: error.message }

  // Notify the freelancer about the new booking
  const { data: fl } = await supabase
    .from('freelancers').select('profile_id').eq('id', data.freelancerId).maybeSingle()
  if (fl?.profile_id) {
    await supabase.from('notifications').insert({
      user_id: fl.profile_id,
      type: 'new_booking',
      content: '새 예약 신청이 도착했어요.',
      booking_id: created.id,
    })
  }

  revalidatePath('/mypage')
  return { bookingId: created.id }
}

export type BookingRequest = {
  id: string
  coupleId: string
  coupleName: string
  coupleAvatar: string
  productId: string | null
  productName: string | null
  serviceDate: string
  timeNote: string | null
  message: string | null
  status: BookingStatus
  price: number | null
  createdAt: string
}

export async function getMyBookingRequests(): Promise<BookingRequest[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: freelancer } = await supabase
    .from('freelancers')
    .select('id')
    .eq('profile_id', user.id)
    .maybeSingle()

  if (!freelancer) return []

  const { data: bookings } = await supabase
    .from('bookings')
    .select('id, couple_id, product_id, service_date, time_note, message, status, price, created_at')
    .eq('freelancer_id', freelancer.id)
    .order('created_at', { ascending: false })

  if (!bookings?.length) return []

  const coupleIds = [...new Set(bookings.map((b: { couple_id: string }) => b.couple_id))]
  const productIds = [...new Set(bookings.map((b: { product_id: string | null }) => b.product_id).filter(Boolean))] as string[]

  const [profilesResult, productsResult] = await Promise.all([
    supabase.from('profiles').select('id, name, avatar_url').in('id', coupleIds),
    productIds.length > 0
      ? supabase.from('products').select('id, name').in('id', productIds)
      : { data: [] },
  ])

  const profileMap: Record<string, { name: string; avatar_url: string | null }> = {}
  for (const p of (profilesResult.data ?? []) as { id: string; name: string; avatar_url: string | null }[]) {
    profileMap[p.id] = p
  }
  const productMap: Record<string, string> = {}
  for (const p of (productsResult.data ?? []) as { id: string; name: string }[]) {
    productMap[p.id] = p.name
  }

  return bookings.map((b: {
    id: string; couple_id: string; product_id: string | null; service_date: string
    time_note: string | null; message: string | null; status: string; price: number | null; created_at: string
  }) => ({
    id: b.id,
    coupleId: b.couple_id,
    coupleName: profileMap[b.couple_id]?.name ?? '익명',
    coupleAvatar: profileMap[b.couple_id]?.avatar_url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${b.couple_id}`,
    productId: b.product_id,
    productName: b.product_id ? (productMap[b.product_id] ?? null) : null,
    serviceDate: b.service_date,
    timeNote: b.time_note,
    message: b.message,
    status: b.status as BookingRequest['status'],
    price: b.price,
    createdAt: new Date(b.created_at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }),
  }))
}

// Returns a map of date → confirmed booking count for a product
export async function getProductBookingCounts(productId: string): Promise<Record<string, number>> {
  const supabase = await createClient()

  const { data } = await supabase
    .from('bookings')
    .select('service_date')
    .eq('product_id', productId)
    .eq('status', 'confirmed')

  const counts: Record<string, number> = {}
  for (const row of (data ?? []) as { service_date: string }[]) {
    counts[row.service_date] = (counts[row.service_date] ?? 0) + 1
  }
  return counts
}

export async function acceptBooking(bookingId: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const { data: freelancer } = await supabase
    .from('freelancers').select('id').eq('profile_id', user.id).maybeSingle()
  if (!freelancer) return { error: '프리랜서 프로필이 없습니다.' }

  const { data: booking, error } = await supabase
    .from('bookings')
    .update({ status: 'confirmed' })
    .eq('id', bookingId)
    .eq('freelancer_id', freelancer.id)
    .select('couple_id')
    .single()

  if (error) return { error: error.message }

  // Notify the couple
  await supabase.from('notifications').insert({
    user_id: booking.couple_id,
    type: 'booking_confirmed',
    content: '예약이 확정됐어요! 마이페이지에서 확인하세요.',
    booking_id: bookingId,
  })

  revalidatePath('/mypage')
  return {}
}

export async function rejectBooking(bookingId: string, reason?: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const { data: freelancer } = await supabase
    .from('freelancers').select('id').eq('profile_id', user.id).maybeSingle()
  if (!freelancer) return { error: '프리랜서 프로필이 없습니다.' }

  const { data: booking, error } = await supabase
    .from('bookings')
    .update({ status: 'rejected', reject_reason: reason ?? null })
    .eq('id', bookingId)
    .eq('freelancer_id', freelancer.id)
    .select('couple_id')
    .single()

  if (error) return { error: error.message }

  // Notify the couple
  const reasonNote = reason ? ` 사유: ${reason}` : ''
  await supabase.from('notifications').insert({
    user_id: booking.couple_id,
    type: 'booking_rejected',
    content: `예약이 거절됐어요.${reasonNote}`,
    booking_id: bookingId,
  })

  revalidatePath('/mypage')
  return {}
}
