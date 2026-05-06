'use client'

import { useState, useEffect, useRef } from 'react'
import {
  X, Plus, Trash2, Pencil, Tag, Percent,
  ChevronLeft, ChevronRight, MapPin, Calendar,
} from 'lucide-react'
import { ServiceCategory } from '@/types/database'
import { FreelancerProfile } from '@/hooks/useUser'
import { CATEGORIES } from '@/lib/mock-data'
import { SEOUL_DISTRICTS } from '@/lib/community-data'
import {
  getMyProducts,
  upsertProduct,
  deleteProductById,
  MyProduct,
} from '@/app/mypage/actions'
import { getProductBookingCounts } from '@/app/freelancer/actions'

const LOCATION_OPTIONS = [
  ...SEOUL_DISTRICTS.map(d => `서울 ${d}`),
  '경기 성남', '경기 수원', '경기 고양',
]

interface ProductForm {
  category: string
  location: string
  name: string
  price: string
  description: string
  maxPerDay: string
  discountType: 'none' | 'percent' | 'coupon'
  discountValue: string
  availableDates: string[]
}

const EMPTY_FORM: ProductForm = {
  category: '',
  location: '',
  name: '',
  price: '',
  description: '',
  maxPerDay: '1',
  discountType: 'none',
  discountValue: '',
  availableDates: [],
}

interface Props {
  open: boolean
  profile: FreelancerProfile
  initialEditProductId?: string
  initialAddMode?: boolean
  onClose: () => void
  onSaved: () => void
}

export default function FreelancerEditSheet({ open, initialEditProductId, initialAddMode, onClose, onSaved }: Props) {
  const [mounted, setMounted] = useState(false)
  const [products, setProducts] = useState<MyProduct[]>([])
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [addingNew, setAddingNew] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM)
  const [savingProduct, setSavingProduct] = useState(false)
  const [productError, setProductError] = useState('')
  const pendingEditIdRef = useRef<string | null>(null)

  const isFocusedMode = initialAddMode || !!initialEditProductId

  useEffect(() => {
    if (open) {
      resetForm()
      if (initialAddMode) {
        setAddingNew(true)
      } else if (initialEditProductId) {
        pendingEditIdRef.current = initialEditProductId
        fetchProducts()
      } else {
        fetchProducts()
      }
      setTimeout(() => setMounted(true), 10)
    } else {
      setMounted(false)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const resetForm = () => {
    setAddingNew(false)
    setEditingId(null)
    setForm(EMPTY_FORM)
    setProductError('')
  }

  const fetchProducts = async () => {
    setLoadingProducts(true)
    const data = await getMyProducts()
    setProducts(data)
    setLoadingProducts(false)
    if (pendingEditIdRef.current) {
      const target = data.find(p => p.id === pendingEditIdRef.current)
      if (target) openEdit(target)
      pendingEditIdRef.current = null
    }
  }

  const [editingBookingCounts, setEditingBookingCounts] = useState<Record<string, number>>({})

  const openEdit = (p: MyProduct) => {
    setAddingNew(false)
    setEditingId(p.id)
    setForm({
      category: p.category ?? '',
      location: p.location ?? '',
      name: p.name,
      price: String(p.price / 10000),
      description: p.description ?? '',
      maxPerDay: String(p.max_per_day ?? 1),
      discountType: p.discount_type,
      discountValue: p.discount_value ?? '',
      availableDates: p.available_dates ?? [],
    })
    setProductError('')
    setEditingBookingCounts({})
    getProductBookingCounts(p.id).then(setEditingBookingCounts)
  }

  const handleDelete = async (id: string) => {
    const result = await deleteProductById(id)
    if (result.error) { setProductError(result.error); return }
    setProducts(prev => prev.filter(p => p.id !== id))
    if (editingId === id) resetForm()
  }

  const handleSaveProduct = async () => {
    if (!form.name.trim() || !form.price || !form.category) return
    setSavingProduct(true)
    setProductError('')
    const result = await upsertProduct({
      id: editingId ?? undefined,
      category: form.category,
      name: form.name,
      price: Number(form.price) * 10000,
      description: form.description,
      discountType: form.discountType,
      discountValue: form.discountValue,
      location: form.location,
      availableDates: form.availableDates,
      maxPerDay: Number(form.maxPerDay) || 1,
    })
    setSavingProduct(false)
    if (result.error) { setProductError(result.error); return }
    if (isFocusedMode) {
      onSaved()
    } else {
      await fetchProducts()
      resetForm()
    }
  }

  if (!open) return null

  const isFormActive = addingNew || editingId !== null
  const canSaveProduct = form.name.trim() !== '' && form.price !== '' && form.category !== ''

  // Group products by category order
  const productGroups: Record<string, MyProduct[]> = {}
  for (const p of products) {
    const key = p.category ?? '__none'
    if (!productGroups[key]) productGroups[key] = []
    productGroups[key].push(p)
  }

  return (
    <>
      <div
        className="fixed inset-0 z-[80] bg-black/40 transition-opacity duration-300"
        style={{ opacity: mounted ? 1 : 0 }}
        onClick={() => { if (!isFormActive) onClose() }}
      />

      <div
        className="fixed inset-0 z-[90] bg-white flex flex-col max-w-lg mx-auto transition-transform duration-300 ease-out"
        style={{ transform: mounted ? 'translateY(0)' : 'translateY(100%)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <p className="text-base font-bold text-gray-900">
            {initialAddMode ? '상품 추가' : initialEditProductId ? '상품 수정' : '상품 관리'}
          </p>
          <button
            onClick={isFocusedMode ? onClose : (isFormActive ? resetForm : onClose)}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Sticky add button — hidden in focused mode */}
        {!isFocusedMode && (
          <div className="flex-shrink-0 px-5 pt-4 pb-3 bg-white border-b border-gray-50">
            <button
              onClick={() => { if (!isFormActive) { setAddingNew(true); setProductError('') } }}
              disabled={isFormActive}
              className="w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 text-white transition-opacity disabled:opacity-40"
              style={{ background: 'var(--tiffany)' }}
            >
              <Plus className="w-4 h-4" />
              새 상품 추가
            </button>
          </div>
        )}

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 pb-24">
          {isFocusedMode ? (
            /* ── Focused mode: show only the relevant form ── */
            loadingProducts ? (
              <div className="flex justify-center py-16">
                <div className="w-6 h-6 rounded-full border-2 border-gray-200 animate-spin" style={{ borderTopColor: 'var(--tiffany)' }} />
              </div>
            ) : initialAddMode ? (
              <ProductFormCard
                form={form}
                setForm={setForm}
                isEditing={false}
                saving={savingProduct}
                error={productError}
                canSave={canSaveProduct}
                bookingCounts={{}}
                onSave={handleSaveProduct}
                onCancel={onClose}
              />
            ) : editingId ? (
              <ProductFormCard
                form={form}
                setForm={setForm}
                isEditing
                saving={savingProduct}
                error={productError}
                canSave={canSaveProduct}
                bookingCounts={editingBookingCounts}
                onSave={handleSaveProduct}
                onCancel={onClose}
              />
            ) : null
          ) : (
            /* ── Normal mode: full product management UI ── */
            loadingProducts ? (
              <div className="flex justify-center py-16">
                <div className="w-6 h-6 rounded-full border-2 border-gray-200 animate-spin" style={{ borderTopColor: 'var(--tiffany)' }} />
              </div>
            ) : (
              <>
                {/* ── Existing products (always shown at top) ── */}
                {products.length > 0 && (
                  <div className="space-y-5 mb-5">
                    {CATEGORIES.filter(cat => productGroups[cat.id]).map(cat => (
                      <div key={cat.id}>
                        <p className="text-xs font-bold text-gray-500 mb-2 flex items-center gap-1.5">
                          <span>{cat.emoji}</span>
                          <span>{cat.label}</span>
                          <span className="text-gray-300">·</span>
                          <span style={{ color: 'var(--tiffany)' }}>{productGroups[cat.id].length}개</span>
                        </p>
                        <div className="space-y-2.5">
                          {productGroups[cat.id].map(p =>
                            editingId === p.id ? (
                              <ProductFormCard
                                key={p.id}
                                form={form}
                                setForm={setForm}
                                isEditing
                                saving={savingProduct}
                                error={productError}
                                canSave={canSaveProduct}
                                bookingCounts={editingBookingCounts}
                                onSave={handleSaveProduct}
                                onCancel={resetForm}
                              />
                            ) : (
                              <ProductListItem
                                key={p.id}
                                product={p}
                                disabled={isFormActive}
                                onEdit={() => openEdit(p)}
                                onDelete={() => handleDelete(p.id)}
                              />
                            )
                          )}
                        </div>
                      </div>
                    ))}
                    {productGroups['__none'] && (
                      <div>
                        <p className="text-xs font-bold text-gray-400 mb-2">카테고리 없음</p>
                        <div className="space-y-2.5">
                          {productGroups['__none'].map(p =>
                            editingId === p.id ? (
                              <ProductFormCard
                                key={p.id}
                                form={form}
                                setForm={setForm}
                                isEditing
                                saving={savingProduct}
                                error={productError}
                                canSave={canSaveProduct}
                                bookingCounts={editingBookingCounts}
                                onSave={handleSaveProduct}
                                onCancel={resetForm}
                              />
                            ) : (
                              <ProductListItem
                                key={p.id}
                                product={p}
                                disabled={isFormActive}
                                onEdit={() => openEdit(p)}
                                onDelete={() => handleDelete(p.id)}
                              />
                            )
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Empty state (only when no products and not adding) */}
                {products.length === 0 && !addingNew && (
                  <div className="text-center py-12">
                    <span className="text-4xl block mb-3">📦</span>
                    <p className="text-sm font-medium text-gray-500">아직 등록된 상품이 없어요</p>
                    <p className="text-xs text-gray-400 mt-1">위 버튼으로 첫 상품을 추가해보세요</p>
                  </div>
                )}

                {/* ── New product form (below existing products) ── */}
                {addingNew && (
                  <ProductFormCard
                    form={form}
                    setForm={setForm}
                    isEditing={false}
                    saving={savingProduct}
                    error={productError}
                    canSave={canSaveProduct}
                    bookingCounts={{}}
                    onSave={handleSaveProduct}
                    onCancel={resetForm}
                  />
                )}
              </>
            )
          )}
        </div>

        {/* Footer */}
        {!isFormActive && (
          <div className="flex-shrink-0 px-5 py-4 border-t border-gray-100 bg-white">
            <button
              onClick={onSaved}
              className="w-full py-3.5 rounded-xl text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              완료
            </button>
          </div>
        )}
      </div>
    </>
  )
}

// ── ProductListItem ────────────────────────────────────────────────────────────

function ProductListItem({
  product: p,
  disabled,
  onEdit,
  onDelete,
}: {
  product: MyProduct
  disabled: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const catMeta = CATEGORIES.find(c => c.id === p.category)
  const discountLabel =
    p.discount_type === 'percent' ? `${p.discount_value}% 할인`
    : p.discount_type === 'coupon' ? `쿠폰: ${p.discount_value}`
    : null

  return (
    <div
      className="bg-white rounded-2xl border border-gray-100 p-4 transition-opacity"
      style={{ opacity: disabled ? 0.4 : 1 }}
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          {catMeta && (
            <span className="inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500 mb-1">
              {catMeta.emoji} {catMeta.label}
            </span>
          )}
          <p className="text-sm font-bold text-gray-900">{p.name}</p>
          <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--tiffany)' }}>
            {(p.price / 10000).toFixed(0)}만원
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            {p.location && (
              <span className="flex items-center gap-0.5 text-[10px] text-gray-400">
                <MapPin className="w-2.5 h-2.5" />{p.location}
              </span>
            )}
            {p.available_dates && p.available_dates.length > 0 && (
              <span className="flex items-center gap-0.5 text-[10px] text-gray-400">
                <Calendar className="w-2.5 h-2.5" />{p.available_dates.length}일 가능
              </span>
            )}
          </div>
          {p.description && (
            <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{p.description}</p>
          )}
          {discountLabel && (
            <span
              className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full mt-1"
              style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
            >
              {p.discount_type === 'coupon' ? <Tag className="w-2.5 h-2.5" /> : <Percent className="w-2.5 h-2.5" />}
              {discountLabel}
            </span>
          )}
        </div>
        <div className="flex gap-1 flex-shrink-0 mt-0.5">
          <button
            onClick={onEdit}
            disabled={disabled}
            className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100 transition-colors disabled:pointer-events-none"
          >
            <Pencil className="w-3.5 h-3.5 text-gray-400" />
          </button>
          <button
            onClick={onDelete}
            disabled={disabled}
            className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-red-50 transition-colors disabled:pointer-events-none"
          >
            <Trash2 className="w-3.5 h-3.5 text-red-400" />
          </button>
        </div>
      </div>
    </div>
  )
}

// ── ProductFormCard ────────────────────────────────────────────────────────────

function ProductFormCard({
  form, setForm, isEditing, saving, error, canSave, bookingCounts, onSave, onCancel,
}: {
  form: ProductForm
  setForm: React.Dispatch<React.SetStateAction<ProductForm>>
  isEditing: boolean
  saving: boolean
  error: string
  canSave: boolean
  bookingCounts: Record<string, number>
  onSave: () => void
  onCancel: () => void
}) {
  const today = new Date()
  const [calYear, setCalYear] = useState(today.getFullYear())
  const [calMonth, setCalMonth] = useState(today.getMonth())

  const selectedCount = form.availableDates.length

  return (
    <div className="bg-gray-50 rounded-2xl border-2 border-dashed p-4 space-y-3.5" style={{ borderColor: 'var(--tiffany)' }}>

      {/* Category */}
      <div>
        <p className="text-xs font-semibold text-gray-700 mb-1.5">카테고리 <span className="text-red-400">*</span></p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setForm(f => ({ ...f, category: cat.id }))}
              className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors"
              style={
                form.category === cat.id
                  ? { background: 'var(--tiffany)', borderColor: 'var(--tiffany)', color: 'white' }
                  : { background: '#f9fafb', borderColor: '#e5e7eb', color: '#6b7280' }
              }
            >
              {cat.emoji} {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Location */}
      <div>
        <p className="text-xs font-semibold text-gray-700 mb-1.5">
          <MapPin className="w-3 h-3 inline mr-0.5" />활동 지역
        </p>
        <select
          value={form.location}
          onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
          className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 outline-none appearance-none"
          onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)' }}
          onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb' }}
        >
          <option value="">지역 선택 (선택사항)</option>
          {LOCATION_OPTIONS.map(loc => <option key={loc} value={loc}>{loc}</option>)}
        </select>
      </div>

      {/* Name */}
      <div>
        <p className="text-xs font-semibold text-gray-700 mb-1.5">상품명 <span className="text-red-400">*</span></p>
        <input
          type="text"
          value={form.name}
          onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
          placeholder="상품명을 입력하세요"
          maxLength={50}
          className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 outline-none"
          onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)' }}
          onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb' }}
        />
      </div>

      {/* Description */}
      <div>
        <p className="text-xs font-semibold text-gray-700 mb-1.5">상품 설명</p>
        <textarea
          value={form.description}
          onChange={e => setForm(f => ({ ...f, description: e.target.value.slice(0, 150) }))}
          placeholder="상품 설명 (선택사항)"
          rows={2}
          className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 outline-none resize-none"
          onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)' }}
          onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb' }}
        />
      </div>

      {/* Max per day */}
      <div>
        <p className="text-xs font-semibold text-gray-700 mb-1.5">하루 최대 예약 수</p>
        <div className="relative">
          <input
            type="number"
            value={form.maxPerDay}
            onChange={e => setForm(f => ({ ...f, maxPerDay: e.target.value }))}
            placeholder="1"
            min={1}
            max={99}
            className="w-full px-3 py-2.5 pr-12 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 outline-none"
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)' }}
            onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb' }}
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">건/일</span>
        </div>
      </div>

      {/* Price */}
      <div>
        <p className="text-xs font-semibold text-gray-700 mb-1.5">금액 <span className="text-red-400">*</span></p>
        <div className="relative">
          <input
            type="number"
            value={form.price}
            onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
            placeholder="0"
            className="w-full px-3 py-2.5 pr-12 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 outline-none"
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)' }}
            onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb' }}
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">만원</span>
        </div>
      </div>

      {/* Discount */}
      <div>
        <p className="text-xs font-semibold text-gray-700 mb-1.5">할인 설정</p>
        <div className="flex gap-2 flex-wrap mb-2">
          {([
            { value: 'none', label: '없음' },
            { value: 'percent', label: '할인율' },
            { value: 'coupon', label: '쿠폰 코드' },
          ] as const).map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setForm(f => ({ ...f, discountType: opt.value, discountValue: '' }))}
              className="px-3 py-1 rounded-full text-xs font-semibold border transition-colors"
              style={
                form.discountType === opt.value
                  ? { background: 'var(--tiffany)', borderColor: 'var(--tiffany)', color: 'white' }
                  : { background: '#f9fafb', borderColor: '#e5e7eb', color: '#6b7280' }
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
        {form.discountType === 'percent' && (
          <div className="relative">
            <input
              type="number"
              value={form.discountValue}
              onChange={e => setForm(f => ({ ...f, discountValue: e.target.value }))}
              placeholder="할인율"
              min={1} max={99}
              className="w-full px-3 py-2.5 pr-10 rounded-xl border border-gray-200 bg-white text-sm outline-none"
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)' }}
              onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb' }}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">%</span>
          </div>
        )}
        {form.discountType === 'coupon' && (
          <input
            type="text"
            value={form.discountValue}
            onChange={e => setForm(f => ({ ...f, discountValue: e.target.value.toUpperCase() }))}
            placeholder="쿠폰 코드"
            maxLength={20}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm outline-none font-mono"
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)' }}
            onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb' }}
          />
        )}
      </div>

      {/* Available dates — always expanded */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-gray-700 flex items-center gap-1">
            <Calendar className="w-3 h-3" />가능한 날짜
            {selectedCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-white text-[10px] font-bold" style={{ background: 'var(--tiffany)' }}>
                {selectedCount}일
              </span>
            )}
          </p>
          {selectedCount > 0 && (
            <button
              type="button"
              onClick={() => setForm(f => ({ ...f, availableDates: [] }))}
              className="text-[11px] text-gray-400 hover:text-red-400 transition-colors"
            >
              초기화
            </button>
          )}
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3">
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
          <MonthCalendar
            year={calYear}
            month={calMonth}
            selectedDates={form.availableDates}
            bookingCounts={bookingCounts}
            maxPerDay={Number(form.maxPerDay) || 1}
            onToggle={date => {
              setForm(f => ({
                ...f,
                availableDates: f.availableDates.includes(date)
                  ? f.availableDates.filter(d => d !== date)
                  : [...f.availableDates, date],
              }))
            }}
          />
        </div>
      </div>

      {error && <p className="text-xs text-red-500">{error}</p>}

      <div className="flex gap-2 pt-1">
        <button
          onClick={onCancel}
          className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-500 hover:bg-gray-50 transition-colors"
        >
          취소
        </button>
        <button
          onClick={onSave}
          disabled={!canSave || saving}
          className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-1.5 disabled:opacity-40 transition-opacity"
          style={{ background: 'var(--tiffany)' }}
        >
          {saving && <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />}
          {isEditing ? '수정 완료' : '추가 완료'}
        </button>
      </div>
    </div>
  )
}

// ── MonthCalendar ──────────────────────────────────────────────────────────────

function MonthCalendar({
  year, month, selectedDates, bookingCounts, maxPerDay, onToggle,
}: {
  year: number
  month: number
  selectedDates: string[]
  bookingCounts: Record<string, number>
  maxPerDay: number
  onToggle: (date: string) => void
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
          const isSelected = selectedDates.includes(dateStr)
          const isToday = dateStr === todayDate.toISOString().split('T')[0]
          const confirmedCount = bookingCounts[dateStr] ?? 0
          const isFull = isSelected && confirmedCount >= maxPerDay

          let btnStyle: React.CSSProperties
          if (isPast) {
            btnStyle = { color: '#d1d5db' }
          } else if (isSelected && isFull) {
            btnStyle = { background: '#fecaca', color: '#ef4444', fontWeight: 700 }
          } else if (isSelected) {
            btnStyle = { background: 'var(--tiffany)', color: 'white', fontWeight: 700 }
          } else if (isToday) {
            btnStyle = { color: 'var(--tiffany)', fontWeight: 700 }
          } else {
            btnStyle = { color: '#374151' }
          }

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => !isPast && onToggle(dateStr)}
              disabled={isPast}
              className="relative aspect-square flex flex-col items-center justify-center rounded-lg text-xs font-medium transition-all"
              style={btnStyle}
              title={isSelected ? `${confirmedCount}/${maxPerDay}건` : undefined}
            >
              <span>{day}</span>
              {isSelected && confirmedCount > 0 && (
                <span
                  className="text-[7px] leading-none font-bold"
                  style={{ color: isFull ? '#ef4444' : 'rgba(255,255,255,0.85)' }}
                >
                  {confirmedCount}/{maxPerDay}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div className="flex items-center gap-4 mt-2.5 justify-center">
        <span className="flex items-center gap-1 text-[10px] text-gray-500">
          <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: 'var(--tiffany)' }} />
          예약가능
        </span>
        <span className="flex items-center gap-1 text-[10px] text-gray-500">
          <span className="w-2.5 h-2.5 rounded-full inline-block bg-red-200" />
          예약마감 (자동 비활성)
        </span>
      </div>
    </div>
  )
}
