'use client'

import { useState } from 'react'
import { X, ChevronLeft, ChevronRight, Calendar, MapPin, DollarSign } from 'lucide-react'
import { SEOUL_DISTRICTS } from '@/lib/community-data'

export interface FilterState {
  availableOnly: boolean
  selectedDate: string
  location: string
  priceMin: string
  priceMax: string
  sortBy: 'rating' | 'review_count' | 'price_asc' | 'price_desc'
}

export const DEFAULT_FILTERS: FilterState = {
  availableOnly: false,
  selectedDate: '',
  location: '',
  priceMin: '',
  priceMax: '',
  sortBy: 'rating',
}

const LOCATION_OPTIONS = [
  ...SEOUL_DISTRICTS.map(d => `서울 ${d}`),
  '경기 성남', '경기 수원', '경기 고양',
]

const SORT_OPTIONS = [
  { value: 'rating',       label: '평점 높은 순' },
  { value: 'review_count', label: '리뷰 많은 순' },
  { value: 'price_asc',   label: '가격 낮은 순' },
  { value: 'price_desc',  label: '가격 높은 순' },
] as const

interface FilterSheetProps {
  open: boolean
  filters: FilterState
  onChange: (filters: FilterState) => void
  onClose: () => void
}

export default function FilterSheet({ open, filters, onChange, onClose }: FilterSheetProps) {
  const today = new Date()
  const [calYear, setCalYear] = useState(today.getFullYear())
  const [calMonth, setCalMonth] = useState(today.getMonth())
  const [showCal, setShowCal] = useState(false)

  if (!open) return null

  const handleReset = () => {
    onChange(DEFAULT_FILTERS)
    setShowCal(false)
  }

  const handleDateSelect = (date: string) => {
    onChange({ ...filters, selectedDate: filters.selectedDate === date ? '' : date })
    setShowCal(false)
  }

  const activeCount = [
    filters.availableOnly,
    !!filters.selectedDate,
    !!filters.location,
    !!filters.priceMin || !!filters.priceMax,
    filters.sortBy !== 'rating',
  ].filter(Boolean).length

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl max-w-lg mx-auto shadow-2xl flex flex-col" style={{ maxHeight: '88vh' }}>
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-0 flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 flex-shrink-0">
          <h3 className="text-sm font-bold text-gray-900">
            필터
            {activeCount > 0 && (
              <span
                className="ml-1.5 text-[11px] font-bold px-1.5 py-0.5 rounded-full text-white"
                style={{ background: 'var(--tiffany)' }}
              >
                {activeCount}
              </span>
            )}
          </h3>
          <div className="flex items-center gap-2">
            {activeCount > 0 && (
              <button
                onClick={handleReset}
                className="text-[11px] font-semibold text-gray-400 hover:text-gray-600 transition-colors"
              >
                초기화
              </button>
            )}
            <button onClick={onClose} className="p-1 text-gray-300 hover:text-gray-500">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">

          {/* 날짜 필터 */}
          <div>
            <p className="text-xs font-bold text-gray-500 tracking-widest uppercase mb-2.5 flex items-center gap-1.5">
              <Calendar className="w-3 h-3" />날짜 선택
            </p>
            <button
              onClick={() => setShowCal(v => !v)}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm transition-colors"
              style={
                filters.selectedDate
                  ? { borderColor: 'var(--tiffany)', background: 'var(--tiffany-light)', color: 'var(--tiffany)' }
                  : { borderColor: '#e5e7eb', background: '#f9fafb', color: '#6b7280' }
              }
            >
              <span className="font-medium">
                {filters.selectedDate || '날짜 선택 (선택사항)'}
              </span>
              {filters.selectedDate ? (
                <button
                  onClick={e => { e.stopPropagation(); onChange({ ...filters, selectedDate: '' }) }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <ChevronRight className="w-4 h-4 text-gray-400" />
              )}
            </button>

            {showCal && (
              <div className="mt-2 bg-white rounded-xl border border-gray-100 p-3 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (calMonth === 0) { setCalMonth(11); setCalYear(y => y - 1) }
                      else setCalMonth(m => m - 1)
                    }}
                    className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-100"
                  >
                    <ChevronLeft className="w-4 h-4 text-gray-500" />
                  </button>
                  <span className="text-xs font-bold text-gray-800">{calYear}년 {calMonth + 1}월</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (calMonth === 11) { setCalMonth(0); setCalYear(y => y + 1) }
                      else setCalMonth(m => m + 1)
                    }}
                    className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-100"
                  >
                    <ChevronRight className="w-4 h-4 text-gray-500" />
                  </button>
                </div>
                <DatePickerCalendar
                  year={calYear}
                  month={calMonth}
                  selectedDate={filters.selectedDate}
                  onSelect={handleDateSelect}
                />
              </div>
            )}
          </div>

          {/* 예약 가능 토글 */}
          <div>
            <p className="text-xs font-bold text-gray-500 tracking-widest uppercase mb-2.5">예약 현황</p>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm font-medium text-gray-700">예약 가능한 전문가만 보기</span>
              <div
                onClick={() => onChange({ ...filters, availableOnly: !filters.availableOnly })}
                className="w-11 h-6 rounded-full transition-colors relative flex-shrink-0"
                style={{ background: filters.availableOnly ? 'var(--tiffany)' : '#e5e7eb' }}
              >
                <span
                  className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform"
                  style={{ transform: filters.availableOnly ? 'translateX(22px)' : 'translateX(4px)' }}
                />
              </div>
            </label>
          </div>

          {/* 지역 필터 */}
          <div>
            <p className="text-xs font-bold text-gray-500 tracking-widest uppercase mb-2.5 flex items-center gap-1.5">
              <MapPin className="w-3 h-3" />활동 지역
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => onChange({ ...filters, location: '' })}
                className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors"
                style={
                  !filters.location
                    ? { background: 'var(--tiffany)', borderColor: 'var(--tiffany)', color: 'white' }
                    : { background: '#f9fafb', borderColor: '#e5e7eb', color: '#6b7280' }
                }
              >
                전체
              </button>
              {LOCATION_OPTIONS.slice(0, 12).map(loc => (
                <button
                  key={loc}
                  onClick={() => onChange({ ...filters, location: filters.location === loc ? '' : loc })}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors"
                  style={
                    filters.location === loc
                      ? { background: 'var(--tiffany)', borderColor: 'var(--tiffany)', color: 'white' }
                      : { background: '#f9fafb', borderColor: '#e5e7eb', color: '#6b7280' }
                  }
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>

          {/* 가격 필터 */}
          <div>
            <p className="text-xs font-bold text-gray-500 tracking-widest uppercase mb-2.5 flex items-center gap-1.5">
              <DollarSign className="w-3 h-3" />가격 범위 (만원)
            </p>
            <div className="flex items-center gap-2">
              <div className="flex-1 relative">
                <input
                  type="number"
                  value={filters.priceMin}
                  onChange={e => onChange({ ...filters, priceMin: e.target.value })}
                  placeholder="최소"
                  min={0}
                  className="w-full px-3 py-2.5 pr-8 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none text-right"
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
                  onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.background = '#f9fafb' }}
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-gray-400">만원</span>
              </div>
              <span className="text-gray-300 font-bold">—</span>
              <div className="flex-1 relative">
                <input
                  type="number"
                  value={filters.priceMax}
                  onChange={e => onChange({ ...filters, priceMax: e.target.value })}
                  placeholder="최대"
                  min={0}
                  className="w-full px-3 py-2.5 pr-8 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none text-right"
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
                  onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.background = '#f9fafb' }}
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-gray-400">만원</span>
              </div>
            </div>
          </div>

          {/* 정렬 */}
          <div>
            <p className="text-xs font-bold text-gray-500 tracking-widest uppercase mb-2.5">정렬</p>
            <div className="grid grid-cols-2 gap-2">
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => onChange({ ...filters, sortBy: opt.value })}
                  className="py-2.5 px-4 rounded-xl text-xs font-medium border transition-all"
                  style={
                    filters.sortBy === opt.value
                      ? { background: 'var(--tiffany)', borderColor: 'var(--tiffany)', color: 'white' }
                      : { background: 'white', borderColor: '#e5e7eb', color: '#6b7280' }
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Apply button */}
        <div className="flex-shrink-0 px-5 py-4 border-t border-gray-100">
          <button
            onClick={onClose}
            className="w-full py-3.5 text-white rounded-xl text-sm font-semibold transition-opacity hover:opacity-90"
            style={{ background: 'var(--tiffany)' }}
          >
            {activeCount > 0 ? `필터 ${activeCount}개 적용` : '적용하기'}
          </button>
        </div>
      </div>
    </>
  )
}

// ── DatePickerCalendar ────────────────────────────────────────────────────────

function DatePickerCalendar({
  year, month, selectedDate, onSelect,
}: {
  year: number
  month: number
  selectedDate: string
  onSelect: (date: string) => void
}) {
  const todayDate = new Date()
  todayDate.setHours(0, 0, 0, 0)
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  return (
    <div>
      <div className="grid grid-cols-7 mb-1">
        {['일', '월', '화', '수', '목', '금', '토'].map(d => (
          <div key={d} className="text-center text-[10px] text-gray-400 font-medium py-1">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((day, i) => {
          if (!day) return <div key={`e-${i}`} />
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
          const cellDate = new Date(year, month, day)
          const isPast = cellDate < todayDate
          const isSelected = selectedDate === dateStr

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => !isPast && onSelect(dateStr)}
              disabled={isPast}
              className="aspect-square flex items-center justify-center rounded-full text-xs font-medium transition-all"
              style={
                isSelected
                  ? { background: 'var(--tiffany)', color: 'white', fontWeight: 700 }
                  : isPast
                  ? { color: '#d1d5db' }
                  : { color: '#374151' }
              }
            >
              {day}
            </button>
          )
        })}
      </div>
    </div>
  )
}
