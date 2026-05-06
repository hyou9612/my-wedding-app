'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Star, MapPin, Heart, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react'
import { CATEGORIES } from '@/lib/mock-data'
import { FreelancerDetail, ProductDetail } from '@/app/freelancer/actions'
import { toggleFavorite } from '@/app/mypage/actions'
import { createOrGetThread } from '@/app/chat/actions'
import BookingSheet from '@/components/freelancer/BookingSheet'
import BottomNav from '@/components/shared/BottomNav'

const TABS = ['상품', '포트폴리오', '리뷰'] as const

interface Props {
  detail: FreelancerDetail
  filterCategory?: string
  isOwner?: boolean
  initialFavorited?: boolean
  canFavorite?: boolean
}

function formatPrice(n: number) {
  return n >= 10000 ? `${Math.floor(n / 10000)}만원` : `${n.toLocaleString()}원`
}

export default function FreelancerDetailClient({ detail, filterCategory, isOwner = false, initialFavorited = false, canFavorite = false }: Props) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<0 | 1 | 2>(0)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<ProductDetail | null>(null)
  const [heroIdx, setHeroIdx] = useState(0)
  const [saved, setSaved] = useState(initialFavorited)
  const [inquiryLoading, setInquiryLoading] = useState<string | null>(null)
  const [inquiryError, setInquiryError] = useState<string | null>(null)

  const handleToggleFavorite = async () => {
    if (!canFavorite) return
    setSaved(v => !v)
    await toggleFavorite(detail.id)
  }

  const heroImages = detail.portfolio.length > 0 ? detail.portfolio : [detail.avatarUrl]

  const filteredProducts = filterCategory
    ? detail.products.filter(p => p.category === filterCategory)
    : detail.products

  const openBooking = (product: ProductDetail) => {
    setSelectedProduct(product)
    setBookingOpen(true)
  }

  const handleInquiry = async (product: ProductDetail) => {
    setInquiryLoading(product.id)
    setInquiryError(null)
    try {
      const { threadId, error } = await createOrGetThread(detail.id, product.id)
      if (threadId) {
        router.refresh()
        router.push(`/chat/${threadId}`)
      } else {
        setInquiryError(error ?? '채팅을 시작할 수 없어요. 로그인 후 다시 시도해주세요.')
      }
    } catch (e) {
      console.error('[handleInquiry]', e)
      setInquiryError('채팅을 시작할 수 없어요. 잠시 후 다시 시도해주세요.')
    } finally {
      setInquiryLoading(null)
    }
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 max-w-lg mx-auto">
      {/* ── Sticky top header ───────────────────────────────────────── */}
      <div className="sticky top-0 z-20 h-14 bg-white border-b border-gray-100 flex items-center justify-between px-4 flex-shrink-0">
        <button
          onClick={() => router.back()}
          className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-700" />
        </button>
        <p className="text-sm font-bold text-gray-900 truncate mx-3">{detail.name}</p>
        {canFavorite && (
          <button
            onClick={handleToggleFavorite}
            className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors flex-shrink-0"
          >
            <Heart
              className="w-5 h-5 transition-colors"
              style={{ color: saved ? '#EF4444' : '#9ca3af' }}
              fill={saved ? '#EF4444' : 'none'}
            />
          </button>
        )}
      </div>

      {/* ── Scrollable body ─────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto pb-24">
        {/* ── Hero image ────────────────────────────────────────────── */}
        <div className="relative bg-gray-200" style={{ aspectRatio: '4/3' }}>
          <img
            src={heroImages[heroIdx]}
            alt="portfolio"
            className="w-full h-full object-cover"
          />

          {/* Carousel controls */}
          {heroImages.length > 1 && (
            <>
              <button
                onClick={() => setHeroIdx(i => Math.max(0, i - 1))}
                disabled={heroIdx === 0}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center disabled:opacity-0"
              >
                <ChevronLeft className="w-4 h-4 text-white" />
              </button>
              <button
                onClick={() => setHeroIdx(i => Math.min(heroImages.length - 1, i + 1))}
                disabled={heroIdx === heroImages.length - 1}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center disabled:opacity-0"
              >
                <ChevronRight className="w-4 h-4 text-white" />
              </button>
              <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
                {heroImages.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setHeroIdx(i)}
                    className="w-1.5 h-1.5 rounded-full transition-colors"
                    style={{ background: i === heroIdx ? 'white' : 'rgba(255,255,255,0.4)' }}
                  />
                ))}
              </div>
            </>
          )}

          {/* Unavailable overlay */}
          {!detail.isAvailable && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span className="bg-white/90 text-gray-700 text-sm font-bold px-4 py-2 rounded-full">
                현재 예약 마감
              </span>
            </div>
          )}
        </div>

        {/* ── Profile section ──────────────────────────────────────── */}
        <div className="bg-white px-5 py-4 border-b border-gray-100">
          <div className="flex items-start gap-4">
            <img
              src={detail.avatarUrl}
              alt={detail.name}
              className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-sm flex-shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h1 className="text-base font-bold text-gray-900">{detail.name}</h1>
                {detail.isAvailable ? (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}>
                    예약가능
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-400">
                    예약마감
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {detail.categories.map(cat => {
                  const meta = CATEGORIES.find(c => c.id === cat)
                  if (!meta) return null
                  return (
                    <span
                      key={cat}
                      className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                      style={
                        cat === filterCategory
                          ? { background: 'var(--tiffany)', color: 'white' }
                          : { background: '#f3f4f6', color: '#4b5563' }
                      }
                    >
                      {meta.emoji} {meta.label}
                    </span>
                  )
                })}
              </div>

              <div className="flex items-center gap-3 text-xs text-gray-500">
                <div className="flex items-center gap-0.5">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span className="font-semibold text-gray-800">{detail.rating.toFixed(1)}</span>
                  <span className="text-gray-400">({detail.reviewCount})</span>
                </div>
                {detail.location && (
                  <div className="flex items-center gap-0.5">
                    <MapPin className="w-3 h-3" style={{ color: 'var(--tiffany)' }} />
                    <span>{detail.location}</span>
                  </div>
                )}
                <span className="font-semibold" style={{ color: 'var(--tiffany)' }}>
                  {formatPrice(detail.priceMin)}~
                </span>
              </div>
            </div>
          </div>

          {detail.bio && (
            <p className="mt-3 text-sm text-gray-600 leading-relaxed">{detail.bio}</p>
          )}
        </div>

        {/* ── Tab bar (sticky below header) ───────────────────────── */}
        <div className="sticky top-14 z-10 bg-white border-b border-gray-100">
          <div className="flex px-4">
            {TABS.map((tab, i) => (
              <button
                key={tab}
                onClick={() => setActiveTab(i as 0 | 1 | 2)}
                className="flex-1 py-3.5 text-sm font-semibold transition-colors relative"
                style={{ color: activeTab === i ? 'var(--tiffany)' : '#9ca3af' }}
              >
                {tab}
                {i === 0 && filteredProducts.length > 0 && (
                  <span
                    className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold"
                    style={{
                      background: activeTab === 0 ? 'var(--tiffany-light)' : '#f3f4f6',
                      color: activeTab === 0 ? 'var(--tiffany)' : '#9ca3af',
                    }}
                  >
                    {filteredProducts.length}
                  </span>
                )}
                {activeTab === i && (
                  <div
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t-full"
                    style={{ background: 'var(--tiffany)' }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ── Tab content ───────────────────────────────────────────── */}
        <div className="px-4 py-4">
          {activeTab === 0 && (
            <ProductsTab
              products={filteredProducts}
              allProducts={detail.products}
              filterCategory={filterCategory}
              isAvailable={detail.isAvailable}
              isOwner={isOwner}
              onBook={openBooking}
              onInquiry={handleInquiry}
              inquiryLoading={inquiryLoading}
              inquiryError={inquiryError}
              onClearError={() => setInquiryError(null)}
            />
          )}
          {activeTab === 1 && <PortfolioTab images={detail.portfolio} />}
          {activeTab === 2 && (
            <ReviewsTab
              reviews={detail.reviews}
              rating={detail.rating}
              reviewCount={detail.reviewCount}
            />
          )}
        </div>
      </div>

      {/* ── Bottom nav (always visible) ──────────────────────────────── */}
      <BottomNav />

      {/* ── Booking sheet ────────────────────────────────────────────── */}
      {bookingOpen && (
        <BookingSheet
          open={bookingOpen}
          freelancerId={detail.id}
          freelancerName={detail.name}
          products={filterCategory ? filteredProducts : detail.products}
          initialProduct={selectedProduct}
          onClose={() => { setBookingOpen(false); setSelectedProduct(null) }}
        />
      )}
    </div>
  )
}

// ── Products tab ─────────────────────────────────────────────────────────────

function ProductsTab({
  products,
  allProducts,
  filterCategory,
  isAvailable,
  isOwner,
  onBook,
  onInquiry,
  inquiryLoading,
  inquiryError,
  onClearError,
}: {
  products: ProductDetail[]
  allProducts: ProductDetail[]
  filterCategory?: string
  isAvailable: boolean
  isOwner: boolean
  onBook: (p: ProductDetail) => void
  onInquiry: (p: ProductDetail) => void
  inquiryLoading: string | null
  inquiryError: string | null
  onClearError: () => void
}) {
  if (products.length === 0 && filterCategory && allProducts.length > 0) {
    return (
      <div className="flex flex-col items-center py-12 text-center">
        <span className="text-4xl mb-3">📦</span>
        <p className="text-sm font-medium text-gray-500">해당 카테고리 상품이 없어요</p>
        <p className="text-xs text-gray-400 mt-1">다른 상품도 제공하고 있어요</p>
        <div className="mt-4 space-y-2 w-full">
          {allProducts.slice(0, 3).map(p => (
            <ProductCard key={p.id} product={p} isAvailable={isAvailable} isOwner={isOwner} onBook={onBook} onInquiry={onInquiry} inquiryLoading={inquiryLoading} />
          ))}
        </div>
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center py-12 text-center">
        <span className="text-4xl mb-3">📦</span>
        <p className="text-sm font-medium text-gray-500">등록된 상품이 없어요</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {inquiryError && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-100">
          <span className="text-sm text-red-500 flex-1 leading-snug">{inquiryError}</span>
          <button onClick={onClearError} className="text-red-400 hover:text-red-600 flex-shrink-0 mt-0.5">✕</button>
        </div>
      )}
      {products.map(p => (
        <ProductCard key={p.id} product={p} isAvailable={isAvailable} isOwner={isOwner} onBook={onBook} onInquiry={onInquiry} inquiryLoading={inquiryLoading} />
      ))}
    </div>
  )
}

function ProductCard({
  product: p,
  isAvailable,
  isOwner,
  onBook,
  onInquiry,
  inquiryLoading,
}: {
  product: ProductDetail
  isAvailable: boolean
  isOwner: boolean
  onBook: (p: ProductDetail) => void
  onInquiry: (p: ProductDetail) => void
  inquiryLoading: string | null
}) {
  const catMeta = CATEGORIES.find(c => c.id === p.category)
  const discountLabel =
    p.discountType === 'percent' ? `${p.discountValue}% 할인`
    : p.discountType === 'coupon' ? `쿠폰 ${p.discountValue}`
    : null
  const isLoading = inquiryLoading === p.id

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4">
      <div className="flex-1 min-w-0 mb-3">
        {catMeta && (
          <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 mb-1.5">
            {catMeta.emoji} {catMeta.label}
          </span>
        )}
        <p className="text-sm font-bold text-gray-900 mb-0.5">{p.name}</p>
        {p.description && (
          <p className="text-xs text-gray-500 leading-relaxed mb-1.5 line-clamp-2">{p.description}</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold" style={{ color: 'var(--tiffany)' }}>
            {p.price >= 10000 ? `${Math.floor(p.price / 10000)}만원` : `${p.price.toLocaleString()}원`}
          </span>
          {p.location && (
            <span className="flex items-center gap-0.5 text-[11px] text-gray-400">
              <MapPin className="w-2.5 h-2.5" />{p.location}
            </span>
          )}
          {discountLabel && (
            <span
              className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full"
              style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
            >
              {discountLabel}
            </span>
          )}
        </div>
        {p.availableDates.length > 0 && (
          <p className="text-[11px] text-gray-400 mt-1">
            예약 가능 날짜 {p.availableDates.length}일
          </p>
        )}
      </div>

      {/* Action buttons — hidden for the freelancer who owns this profile */}
      {!isOwner && (
        <div className="flex gap-2">
          <button
            onClick={() => onInquiry(p)}
            disabled={isLoading || !!inquiryLoading}
            className="flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border-2 transition-colors disabled:opacity-50"
            style={{ borderColor: 'var(--tiffany)', color: 'var(--tiffany)', background: 'white' }}
          >
            {isLoading ? (
              <div className="w-3.5 h-3.5 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--tiffany)', borderTopColor: 'transparent' }} />
            ) : (
              <MessageCircle className="w-3.5 h-3.5" />
            )}
            문의하기
          </button>
          <button
            onClick={() => onBook(p)}
            disabled={!isAvailable}
            className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white disabled:opacity-40 transition-opacity"
            style={{ background: 'var(--tiffany)' }}
          >
            예약하기
          </button>
        </div>
      )}
    </div>
  )
}

// ── Portfolio tab ────────────────────────────────────────────────────────────

function PortfolioTab({ images }: { images: string[] }) {
  if (images.length === 0) {
    return (
      <div className="flex flex-col items-center py-12 text-center">
        <span className="text-4xl mb-3">🖼️</span>
        <p className="text-sm font-medium text-gray-500">포트폴리오가 없어요</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-3 gap-1">
      {images.map((url, i) => (
        <div key={i} className="relative rounded-xl overflow-hidden bg-gray-100" style={{ aspectRatio: '1' }}>
          <img src={url} alt="" className="w-full h-full object-cover" />
        </div>
      ))}
    </div>
  )
}

// ── Reviews tab ──────────────────────────────────────────────────────────────

function ReviewsTab({
  reviews,
  rating,
  reviewCount,
}: {
  reviews: { id: string; coupleName: string; coupleAvatar: string; rating: number; comment: string | null; createdAt: string }[]
  rating: number
  reviewCount: number
}) {
  if (reviews.length === 0) {
    return (
      <div className="flex flex-col items-center py-12 text-center">
        <span className="text-4xl mb-3">⭐</span>
        <p className="text-sm font-medium text-gray-500">아직 리뷰가 없어요</p>
      </div>
    )
  }

  return (
    <div>
      <div
        className="rounded-2xl p-4 mb-4 text-center"
        style={{ background: 'linear-gradient(135deg, var(--tiffany-light), #E0F4FF)' }}
      >
        <p className="text-3xl font-bold text-gray-900 mb-1">{rating.toFixed(1)}</p>
        <StarRow rating={rating} size="md" />
        <p className="text-xs text-gray-400 mt-1.5">총 {reviewCount}개 리뷰</p>
      </div>

      <div className="space-y-3">
        {reviews.map(r => (
          <div key={r.id} className="bg-white rounded-2xl border border-gray-100 p-4">
            <div className="flex items-center gap-3 mb-2">
              <img src={r.coupleAvatar} alt={r.coupleName} className="w-9 h-9 rounded-full bg-gray-100" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-900">{r.coupleName}</span>
                  <span className="text-[10px] text-gray-400">{r.createdAt}</span>
                </div>
                <StarRow rating={r.rating} size="sm" />
              </div>
            </div>
            {r.comment && (
              <p className="text-sm text-gray-600 leading-relaxed">{r.comment}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function StarRow({ rating, size }: { rating: number; size: 'sm' | 'md' }) {
  const sz = size === 'md' ? 'w-4 h-4' : 'w-3 h-3'
  return (
    <div className="flex items-center gap-0.5 justify-center">
      {[1, 2, 3, 4, 5].map(s => (
        <Star
          key={s}
          className={sz}
          style={{ color: s <= Math.round(rating) ? '#F59E0B' : '#e5e7eb' }}
          fill={s <= Math.round(rating) ? '#F59E0B' : '#e5e7eb'}
        />
      ))}
    </div>
  )
}
