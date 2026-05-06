import { getFreelancerDetail } from '@/app/freelancer/actions'
import FreelancerDetailClient from './FreelancerDetailClient'
import { MOCK_FREELANCERS, CATEGORIES } from '@/lib/mock-data'
import { ServiceCategory } from '@/types/database'
import { ProductDetail, FreelancerDetail } from '@/app/freelancer/actions'
import { checkIsFavorite } from '@/app/mypage/actions'
import { createClient } from '@/lib/supabase/server'

const MOCK_IDS = new Set(MOCK_FREELANCERS.map(f => f.id))

function mockToDetail(id: string): FreelancerDetail | null {
  const f = MOCK_FREELANCERS.find(m => m.id === id)
  if (!f) return null

  const mockProducts: ProductDetail[] = f.categories.map((cat) => ({
    id: `mock-${f.id}-${cat}`,
    category: cat,
    name: `${CATEGORIES.find(c => c.id === cat)?.label ?? cat} 기본 패키지`,
    price: f.price_range_min,
    description: f.bio,
    discountType: 'none' as const,
    discountValue: null,
    location: f.location,
    availableDates: [],
    maxPerDay: 1,
    isActive: true,
  }))

  return {
    id: f.id,
    profileId: f.id,
    name: f.name,
    avatarUrl: f.avatar_url,
    categories: f.categories as ServiceCategory[],
    bio: f.bio,
    location: f.location,
    priceMin: f.price_range_min,
    priceMax: f.price_range_max,
    rating: f.rating,
    reviewCount: f.review_count,
    isAvailable: f.is_available,
    portfolio: f.portfolio_preview,
    products: mockProducts,
    reviews: [],
  }
}

interface Props {
  params: Promise<{ id: string }>
  searchParams: Promise<{ category?: string }>
}

export default async function FreelancerDetailPage({ params, searchParams }: Props) {
  const { id } = await params
  const { category } = await searchParams

  let detail: FreelancerDetail | null = null

  if (MOCK_IDS.has(id)) {
    detail = mockToDetail(id)
  } else {
    detail = await getFreelancerDetail(id).catch(() => null)
  }

  if (!detail) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <p className="text-gray-500">프리랜서를 찾을 수 없습니다.</p>
      </div>
    )
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const isOwner = !!user && user.id === detail.profileId

  const isMock = MOCK_IDS.has(id)
  const canFavorite = !!user && !isOwner && !isMock
  const initialFavorited = canFavorite ? await checkIsFavorite(detail.id) : false

  return (
    <FreelancerDetailClient
      detail={detail}
      filterCategory={category}
      isOwner={isOwner}
      initialFavorited={initialFavorited}
      canFavorite={canFavorite}
    />
  )
}
