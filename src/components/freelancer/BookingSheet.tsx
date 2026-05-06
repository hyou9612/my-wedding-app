'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { X, ChevronLeft, ChevronRight, Calendar } from 'lucide-react'
import { createBooking, getProductBookingCounts, ProductDetail } from '@/app/freelancer/actions'
import { CATEGORIES } from '@/lib/mock-data'

interface Props {
  open: boolean
  freelancerId: string
  freelancerName: string
  products: ProductDetail[]
  initialProduct: ProductDetail | null
  onClose: () => void
  onBookingCreated?: (data: { bookingId: string; productName: string; serviceDate: string; timeNote: string }) => void
}

export default function BookingSheet({
  open, freelancerId, freelancerName, products, initialProduct, onClose, onBookingCreated,
}: Props) {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<ProductDetail | null>(null)
  const [selectedDate, setSelectedDate] = useState('')
  const [timeNote, setTimeNote] = useState('')
  const [couponCode, setCouponCode] = useState('')
  const [message, setMessage] = useState('')
  const [calYear, setCalYear] = useState(new Date().getFullYear())
  const [calMonth, setCalMonth] = useState(new Date().getMonth())
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [bookingCounts, setBookingCounts] = useState<Record<string, number>>({})

  useEffect(() => {
    if (open) {
      const initProduct = initialProduct ?? (products.length === 1 ? products[0] : null)
      setSelectedProduct(initProduct)
      setSelectedDate('')
      setTimeNote('')
      setCouponCode('')
      setMessage('')
      setError('')
      setDone(false)
      setBookingCounts({})
      const now = new Date()
      setCalYear(now.getFullYear())
      setCalMonth(now.getMonth())
      if (initProduct?.id) {
        getProductBookingCounts(initProduct.id).then(setBookingCounts)
      }
      setTimeout(() => setMounted(true), 10)
    } else {
      setMounted(false)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null

  const availableDates = selectedProduct?.availableDates ?? []
  const maxPerDay = selectedProduct?.maxPerDay ?? 1
  // 예약 불가 날짜: available이지만 이미 maxPerDay만큼 confirmed booking이 찬 날짜
  const fullyBookedDates = availableDates.filter(d => (bookingCounts[d] ?? 0) >= maxPerDay)
  // 실제 선택 가능한 날짜 = available이고 만석이 아닌 날짜
  const selectableDates = availableDates.filter(d => !fullyBookedDates.includes(d))
  const canSubmit = selectedProduct !== null && (selectedDate !== '' || availableDates.length === 0)

  const handleSubmit = async () => {
    if (!canSubmit || submitting) return
    setSubmitting(true)
    setError('')
    const result = await createBooking({
      freelancerId,
      productId: selectedProduct!.id,
      serviceDate: selectedDate,
      timeNote,
      couponCode,
      message,
      price: selectedProduct!.price,
    })
    setSubmitting(false)
    if (result.error) { setError(result.error); return }
    if (result.bookingId && onBookingCreated) {
      onBookingCreated({
        bookingId: result.bookingId,
        productName: selectedProduct!.name,
        serviceDate: selectedDate,
        timeNote,
      })
    }
    setDone(true)
  }

  return (
    <>
      <div
        className="fixed inset-0 z-[60] bg-black/40 transition-opacity duration-300"
        style={{ opacity: mounted ? 1 : 0 }}
        onClick={done ? undefined : onClose}
      />
      <div
        className="fixed bottom-0 left-0 right-0 z-[70] bg-white rounded-t-3xl max-w-lg mx-auto transition-transform duration-300 ease-out flex flex-col"
        style={{ transform: mounted ? 'translateY(0)' : 'translateY(100%)', maxHeight: '92vh' }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 flex-shrink-0">
          <p className="text-sm font-bold text-gray-900">
            {freelancerName}에게 예약 신청
          </p>
          {!done && (
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100">
              <X className="w-5 h-5 text-gray-500" />
            </button>
          )}
        </div>

        {done ? (
          /* ── 완료 화면 ──────────────────────────────────────────── */
          <div className="flex-1 flex flex-col items-center justify-center px-5 py-10 text-center">
            <div className="text-5xl mb-4">🎉</div>
            <p className="text-base font-bold text-gray-900 mb-1">예약 신청 완료!</p>
            <p className="text-sm text-gray-500 mb-8 leading-relaxed">
              {freelancerName}님께 예약 신청을 보냈어요.<br />수락되면 마이페이지에서 확인할 수 있어요.
            </p>
            <div className="w-full space-y-2.5">
              <button
                onClick={() => { router.push('/mypage'); onClose() }}
                className="w-full py-3.5 rounded-xl text-sm font-semibold text-white"
                style={{ background: 'var(--tiffany)' }}
              >
                예약 내역으로 이동
              </button>
              <button
                onClick={onClose}
                className="w-full py-3.5 rounded-xl text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                확인
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {/* Product selection (multiple) */}
              {products.length > 1 && (
                <div>
                  <p className="text-xs font-semibold text-gray-700 mb-2">
                    상품 선택 <span className="text-red-400">*</span>
                  </p>
                  <div className="space-y-2">
                    {products.map(p => {
                      const catMeta = CATEGORIES.find(c => c.id === p.category)
                      const isSelected = selectedProduct?.id === p.id
                      return (
                        <button
                          key={p.id}
                          onClick={() => {
                            setSelectedProduct(p)
                            setSelectedDate('')
                            setBookingCounts({})
                            getProductBookingCounts(p.id).then(setBookingCounts)
                          }}
                          className="w-full text-left px-4 py-3 rounded-xl border-2 transition-colors"
                          style={
                            isSelected
                              ? { borderColor: 'var(--tiffany)', background: 'var(--tiffany-light)' }
                              : { borderColor: '#e5e7eb', background: 'white' }
                          }
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              {catMeta && (
                                <span className="text-[10px] font-semibold text-gray-400 block mb-0.5">
                                  {catMeta.emoji} {catMeta.label}
                                </span>
                              )}
                              <p className="text-sm font-semibold text-gray-800 truncate">{p.name}</p>
                            </div>
                            <span className="text-sm font-bold flex-shrink-0" style={{ color: 'var(--tiffany)' }}>
                              {p.price >= 10000 ? `${Math.floor(p.price / 10000)}만원` : `${p.price.toLocaleString()}원`}
                            </span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Selected product (single) */}
              {products.length === 1 && selectedProduct && (
                <div className="px-4 py-3 rounded-xl bg-gray-50 border border-gray-100">
                  <p className="text-xs text-gray-400 mb-0.5">선택된 상품</p>
                  <p className="text-sm font-bold text-gray-900">{selectedProduct.name}</p>
                  <p className="text-sm font-bold mt-0.5" style={{ color: 'var(--tiffany)' }}>
                    {selectedProduct.price >= 10000
                      ? `${Math.floor(selectedProduct.price / 10000)}만원`
                      : `${selectedProduct.price.toLocaleString()}원`}
                  </p>
                </div>
              )}

              {/* Date selection */}
              <div>
                <p className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  예약 희망 날짜 <span className="text-red-400">*</span>
                  {selectedDate && (
                    <span
                      className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                      style={{ background: 'var(--tiffany)' }}
                    >
                      {selectedDate}
                    </span>
                  )}
                </p>

                {!selectedProduct ? (
                  <p className="text-xs text-gray-400 py-3">상품을 먼저 선택해주세요</p>
                ) : availableDates.length === 0 ? (
                  <p className="text-xs text-gray-400 py-2 px-3 rounded-xl bg-gray-50">
                    지정된 날짜 없음 — 아래 메시지로 날짜를 협의해주세요
                  </p>
                ) : (
                  <div className="bg-white rounded-xl border border-gray-100 p-3">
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
                    <AvailableCalendar
                      year={calYear}
                      month={calMonth}
                      selectableDates={selectableDates}
                      fullyBookedDates={fullyBookedDates}
                      selectedDate={selectedDate}
                      onSelect={setSelectedDate}
                    />
                    <div className="flex items-center gap-3 mt-2.5 justify-center">
                      <span className="flex items-center gap-1 text-[10px] text-gray-500">
                        <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: 'var(--tiffany)' }} />
                        예약 가능
                      </span>
                      <span className="flex items-center gap-1 text-[10px] text-gray-400">
                        <span className="w-2.5 h-2.5 rounded-full inline-block bg-gray-200" />
                        마감
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Time note */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  예약 희망 시간 <span className="text-gray-400 font-normal">(예: 오전 11시)</span>
                </label>
                <input
                  type="text"
                  value={timeNote}
                  onChange={e => setTimeNote(e.target.value)}
                  placeholder="오전 11시"
                  className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none"
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
                  onBlur={e => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.background = '#f9fafb' }}
                />
              </div>

              {/* Coupon code */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  쿠폰 코드 <span className="text-gray-400 font-normal">(선택사항)</span>
                </label>
                <input
                  type="text"
                  value={couponCode}
                  onChange={e => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="쿠폰 코드 입력"
                  className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm font-mono text-gray-800 placeholder-gray-400 outline-none"
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
                  onBlur={e => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.background = '#f9fafb' }}
                />
              </div>

              {/* Message */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  메시지 <span className="text-gray-400 font-normal">(선택사항)</span>
                </label>
                <textarea
                  value={message}
                  onChange={e => setMessage(e.target.value.slice(0, 300))}
                  rows={3}
                  placeholder="예식장, 요청사항 등을 입력해주세요"
                  className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none resize-none leading-relaxed"
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
                  onBlur={e => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.background = '#f9fafb' }}
                />
                <p className="text-right text-[10px] text-gray-400 mt-1">{message.length}/300</p>
              </div>

              {error && <p className="text-xs text-red-500">{error}</p>}
            </div>

            {/* Submit */}
            <div className="flex-shrink-0 px-5 py-4 border-t border-gray-100">
              <button
                onClick={handleSubmit}
                disabled={!canSubmit || submitting}
                className="w-full py-3.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-40 transition-opacity"
                style={{ background: 'var(--tiffany)' }}
              >
                {submitting && (
                  <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                )}
                예약하기
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}

// ── AvailableCalendar ─────────────────────────────────────────────────────────

function AvailableCalendar({
  year, month, selectableDates, fullyBookedDates, selectedDate, onSelect,
}: {
  year: number
  month: number
  selectableDates: string[]      // 예약 가능 (초록)
  fullyBookedDates: string[]     // 만석 (회색, 클릭 불가)
  selectedDate: string
  onSelect: (date: string) => void
}) {
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  const selectableSet = new Set(selectableDates)
  const fullyBookedSet = new Set(fullyBookedDates)

  const todayMidnight = new Date()
  todayMidnight.setHours(0, 0, 0, 0)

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
          const isPast = new Date(dateStr) < todayMidnight
          const isSelectable = selectableSet.has(dateStr) && !isPast
          const isFullyBooked = fullyBookedSet.has(dateStr) && !isPast
          const isSelected = selectedDate === dateStr

          let style: React.CSSProperties
          if (isSelected) {
            style = { background: 'var(--tiffany)', color: 'white', fontWeight: 700 }
          } else if (isPast) {
            style = { color: '#e5e7eb', cursor: 'default' }
          } else if (isSelectable) {
            style = { color: '#065f46', background: '#d1fae5', fontWeight: 600 }
          } else if (isFullyBooked) {
            style = { color: '#9ca3af', background: '#f3f4f6', textDecoration: 'line-through' }
          } else {
            style = { color: '#d1d5db' }
          }

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => isSelectable && onSelect(dateStr)}
              disabled={!isSelectable}
              className="aspect-square flex items-center justify-center rounded-full text-xs transition-all"
              style={style}
            >
              {day}
            </button>
          )
        })}
      </div>
    </div>
  )
}
