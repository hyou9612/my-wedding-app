'use client'

import { useState, useMemo } from 'react'
import { Bell } from 'lucide-react'
import CategoryList from './CategoryList'
import SearchBar from './SearchBar'
import FilterSheet, { FilterState, DEFAULT_FILTERS } from './FilterSheet'
import FreelancerCard from './FreelancerCard'
import BottomNav from '@/components/shared/BottomNav'
import { MOCK_FREELANCERS, CATEGORIES } from '@/lib/mock-data'
import { MockFreelancer } from '@/lib/mock-data'
import { ServiceCategory } from '@/types/database'

interface Props {
  dbFreelancers?: MockFreelancer[]
}

export default function HomeClient({ dbFreelancers = [] }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | null>(null)
  const [search, setSearch] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS)

  const activeFilterCount = [
    filters.availableOnly,
    !!filters.selectedDate,
    !!filters.location,
    !!filters.priceMin || !!filters.priceMax,
    filters.sortBy !== 'rating',
  ].filter(Boolean).length

  // Merge DB + mock, then expand: one card per category
  const allFreelancers = useMemo<MockFreelancer[]>(() => {
    const dbIds = new Set(dbFreelancers.map(f => f.id))
    const mockFallback = MOCK_FREELANCERS.filter(f => !dbIds.has(f.id))
    const merged: MockFreelancer[] = [...dbFreelancers, ...mockFallback]
    return merged.flatMap(f => {
      const catsToShow =
        f.productCategories && f.productCategories.length > 0
          ? f.productCategories
          : f.categories
      return catsToShow.map((cat: ServiceCategory) => ({
        ...f,
        category: cat,
        id: `${f.id}::${cat}`,
      }))
    })
  }, [dbFreelancers])

  const filtered = useMemo(() => {
    let list = [...allFreelancers]

    if (selectedCategory) list = list.filter((f) => f.category === selectedCategory)
    if (filters.availableOnly) list = list.filter((f) => f.is_available)

    // 날짜 필터: 해당 날짜에 가능한 날짜를 가진 프리랜서만
    if (filters.selectedDate) {
      list = list.filter(f => {
        const dates = f.allAvailableDates ?? []
        if (dates.length === 0) return true // 날짜 미설정 프리랜서는 포함
        return dates.includes(filters.selectedDate)
      })
    }

    // 지역 필터
    if (filters.location) {
      list = list.filter(f => {
        const locs = f.productLocations ?? []
        if (locs.length > 0) return locs.some(l => l.includes(filters.location))
        return f.location.includes(filters.location)
      })
    }

    // 가격 필터 (만원 단위 → 실제 단위 변환)
    if (filters.priceMin) {
      const minWon = Number(filters.priceMin) * 10000
      list = list.filter(f => f.price_range_max >= minWon)
    }
    if (filters.priceMax) {
      const maxWon = Number(filters.priceMax) * 10000
      list = list.filter(f => f.price_range_min <= maxWon)
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        (f) => f.name.toLowerCase().includes(q) || f.location.toLowerCase().includes(q)
      )
    }

    list.sort((a, b) => {
      if (filters.sortBy === 'rating') return b.rating - a.rating
      if (filters.sortBy === 'review_count') return b.review_count - a.review_count
      if (filters.sortBy === 'price_asc') return a.price_range_min - b.price_range_min
      return b.price_range_max - a.price_range_max
    })

    return list
  }, [allFreelancers, selectedCategory, search, filters])

  const categoryLabel = selectedCategory
    ? CATEGORIES.find((c) => c.id === selectedCategory)?.label
    : null

  return (
    <div className="min-h-screen bg-white">
      {/* 헤더 */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100">
        <div className="max-w-lg mx-auto px-5 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight" style={{ color: 'var(--tiffany)' }}>
              웨딩메이트
            </h1>
            <p className="text-[11px] text-gray-400 mt-0.5 tracking-tight">나만의 웨딩 전문가를 찾아보세요</p>
          </div>
          <button
            className="relative w-9 h-9 rounded-full flex items-center justify-center transition-colors"
            style={{ background: 'var(--tiffany-light)' }}
          >
            <Bell className="w-4 h-4" style={{ color: 'var(--tiffany)' }} />
            <span
              className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
              style={{ background: 'var(--gold)' }}
            />
          </button>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-5 pb-24">
        {/* 히어로 배너 */}
        <div
          className="mt-5 mb-6 rounded-2xl p-5 relative overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #0ABAB5 0%, #08A09C 100%)' }}
        >
          <div className="relative z-10">
            <p className="text-xs font-medium text-white/70 mb-1.5 tracking-wide">WEDDING MATE</p>
            <h2 className="text-[17px] font-bold text-white leading-snug mb-4">
              검증된 웨딩 전문가와<br />특별한 날을 완성하세요
            </h2>
            <button
              className="text-xs font-semibold px-4 py-2 rounded-full transition-opacity hover:opacity-80"
              style={{ background: 'rgba(255,255,255,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.3)' }}
            >
              전문가 둘러보기
            </button>
          </div>
          <div className="absolute -right-3 -top-3 w-24 h-24 rounded-full opacity-20" style={{ background: 'var(--gold)' }} />
          <div className="absolute right-8 -bottom-6 w-16 h-16 rounded-full opacity-10" style={{ background: 'var(--gold)' }} />
        </div>

        {/* 카테고리 */}
        <section className="mb-6">
          <h3 className="text-xs font-semibold text-gray-400 tracking-widest uppercase mb-3">Category</h3>
          <CategoryList selected={selectedCategory} onSelect={setSelectedCategory} />
        </section>

        {/* 활성 필터 뱃지 */}
        {(filters.selectedDate || filters.location || filters.priceMin || filters.priceMax) && (
          <section className="mb-3 flex flex-wrap gap-1.5">
            {filters.selectedDate && (
              <FilterBadge
                label={`📅 ${filters.selectedDate}`}
                onRemove={() => setFilters(f => ({ ...f, selectedDate: '' }))}
              />
            )}
            {filters.location && (
              <FilterBadge
                label={`📍 ${filters.location}`}
                onRemove={() => setFilters(f => ({ ...f, location: '' }))}
              />
            )}
            {(filters.priceMin || filters.priceMax) && (
              <FilterBadge
                label={`💰 ${filters.priceMin || '0'}~${filters.priceMax || '∞'}만원`}
                onRemove={() => setFilters(f => ({ ...f, priceMin: '', priceMax: '' }))}
              />
            )}
          </section>
        )}

        {/* 검색 + 필터 */}
        <section className="mb-5">
          <SearchBar
            value={search}
            onChange={setSearch}
            onFilterToggle={() => setFilterOpen(true)}
            filterCount={activeFilterCount}
          />
        </section>

        {/* 결과 헤더 */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-800">
            {categoryLabel ? `${categoryLabel} 전문가` : '전체 전문가'}
            <span className="ml-1.5 font-normal text-xs" style={{ color: 'var(--tiffany)' }}>
              {filtered.length}건
            </span>
          </h3>
          <span className="text-[11px] text-gray-400">
            {filters.sortBy === 'rating' && '평점순'}
            {filters.sortBy === 'review_count' && '리뷰순'}
            {filters.sortBy === 'price_asc' && '가격 낮은순'}
            {filters.sortBy === 'price_desc' && '가격 높은순'}
          </span>
        </div>

        {/* 프리랜서 그리드 */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((freelancer) => (
              <FreelancerCard key={freelancer.id} freelancer={freelancer} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <span className="text-4xl mb-4">🔍</span>
            <p className="text-sm font-medium text-gray-600">검색 결과가 없어요</p>
            <p className="text-xs text-gray-400 mt-1">다른 조건으로 검색해보세요</p>
          </div>
        )}
      </main>

      <BottomNav />

      <FilterSheet
        open={filterOpen}
        filters={filters}
        onChange={setFilters}
        onClose={() => setFilterOpen(false)}
      />
    </div>
  )
}

// ── FilterBadge ───────────────────────────────────────────────────────────────

function FilterBadge({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold"
      style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
    >
      {label}
      <button onClick={onRemove} className="ml-0.5 hover:opacity-60 transition-opacity">
        ×
      </button>
    </span>
  )
}
