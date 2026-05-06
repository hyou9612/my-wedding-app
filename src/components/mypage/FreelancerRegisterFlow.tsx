'use client'

import { useState, useRef } from 'react'
import { ArrowLeft, ArrowRight, Check, Plus, X, CheckCircle2, Trash2, Tag, Percent } from 'lucide-react'
import { ServiceCategory } from '@/types/database'
import { FreelancerProfile } from '@/hooks/useUser'
import { CATEGORIES } from '@/lib/mock-data'
import { SEOUL_DISTRICTS } from '@/lib/community-data'
import { registerFreelancer } from '@/app/mypage/actions'
import { createClient } from '@/lib/supabase/client'

interface Props {
  onComplete: (profile: FreelancerProfile) => void
  onClose: () => void
}

interface Product {
  id: string
  category: string
  name: string
  price: string
  description: string
  discountType: 'none' | 'percent' | 'coupon'
  discountValue: string
}

const STEPS = ['카테고리', '기본 정보', '포트폴리오', '상품', '스케줄', '완료']

const EMPTY_PRODUCT: Omit<Product, 'id'> = {
  category: '',
  name: '',
  price: '',
  description: '',
  discountType: 'none',
  discountValue: '',
}

export default function FreelancerRegisterFlow({ onComplete, onClose }: Props) {
  const [step, setStep] = useState(0)

  // Step 0 — categories
  const [categories, setCategories] = useState<ServiceCategory[]>([])

  // Step 1 — basic info
  const [bio, setBio] = useState('')
  const [location, setLocation] = useState('')
  const [priceMin, setPriceMin] = useState('')
  const [priceMax, setPriceMax] = useState('')
  const [isAvailable, setIsAvailable] = useState(true)

  // Step 2 — portfolio
  const [portfolio, setPortfolio] = useState<string[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  // Step 3 — products
  const [products, setProducts] = useState<Product[]>([])
  const [showProductForm, setShowProductForm] = useState(false)
  const [productForm, setProductForm] = useState<Omit<Product, 'id'>>(EMPTY_PRODUCT)

  // Step 4 — schedule
  const [availableDates, setAvailableDates] = useState<string[]>([])
  const today = new Date()
  const [calYear, setCalYear] = useState(today.getFullYear())
  const [calMonth, setCalMonth] = useState(today.getMonth())

  // Submit
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [done, setDone] = useState(false)

  const canNext = [
    categories.length > 0,
    bio.trim().length > 0 && location !== '' && priceMin !== '' && priceMax !== '',
    true,
    true,
    true,
  ]

  const handleNext = () => {
    if (step < STEPS.length - 1) setStep(s => s + 1)
  }

  const handleBack = () => {
    if (step === 0) { onClose(); return }
    setStep(s => s - 1)
  }

  const toggleCategory = (id: ServiceCategory) => {
    setCategories(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    )
  }

  const handleImageAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || portfolio.length >= 6) return
    const reader = new FileReader()
    reader.onload = ev => {
      setPortfolio(prev => [...prev, ev.target?.result as string])
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const handleAddProduct = () => {
    if (!productForm.name.trim() || !productForm.price || !productForm.category) return
    const newProduct: Product = { ...productForm, id: Date.now().toString() }
    setProducts(prev => [...prev, newProduct])
    setProductForm(EMPTY_PRODUCT)
    setShowProductForm(false)
  }

  const toggleDate = (dateStr: string) => {
    setAvailableDates(prev =>
      prev.includes(dateStr) ? prev.filter(d => d !== dateStr) : [...prev, dateStr]
    )
  }

  const prevMonth = () => {
    if (calMonth === 0) { setCalYear(y => y - 1); setCalMonth(11) }
    else setCalMonth(m => m - 1)
  }

  const nextMonth = () => {
    if (calMonth === 11) { setCalYear(y => y + 1); setCalMonth(0) }
    else setCalMonth(m => m + 1)
  }

  const handleComplete = async () => {
    setSubmitting(true)
    setSubmitError('')

    const supabase = createClient()
    const { data: { user: authUser } } = await supabase.auth.getUser()

    // Upload portfolio images from base64 to Storage
    const uploadedUrls: string[] = []
    for (let i = 0; i < portfolio.length; i++) {
      const imageData = portfolio[i]
      if (imageData.startsWith('data:') && authUser) {
        try {
          const base64 = imageData.split(',')[1]
          const byteArray = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
          const blob = new Blob([byteArray], { type: 'image/jpeg' })
          const fileName = `${authUser.id}/${Date.now()}_${i}.jpg`
          const { data: storageData, error } = await supabase.storage
            .from('portfolio')
            .upload(fileName, blob, { contentType: 'image/jpeg' })
          if (!error && storageData) {
            const { data: { publicUrl } } = supabase.storage.from('portfolio').getPublicUrl(storageData.path)
            uploadedUrls.push(publicUrl)
          }
        } catch { /* skip failed uploads */ }
      } else {
        uploadedUrls.push(imageData)
      }
    }

    const result = await registerFreelancer({
      categories,
      bio,
      location,
      priceMin: Number(priceMin) * 10000,
      priceMax: Number(priceMax) * 10000,
      isAvailable,
      portfolioUrls: uploadedUrls,
      products: products.map(p => ({
        category: p.category,
        name: p.name,
        price: Number(p.price) * 10000,
        description: p.description,
        discountType: p.discountType,
        discountValue: p.discountValue,
      })),
      availableDates,
    })

    if (result.error) {
      setSubmitError(result.error)
      setSubmitting(false)
      return
    }

    setDone(true)
    const profile: FreelancerProfile = {
      categories,
      bio,
      location,
      priceMin: Number(priceMin) * 10000,
      priceMax: Number(priceMax) * 10000,
      portfolio: uploadedUrls,
      isAvailable,
      isRegistered: true,
    }
    setTimeout(() => onComplete(profile), 1600)
  }

  return (
    <div className="fixed inset-0 z-[80] bg-white flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 flex-shrink-0">
        <button
          onClick={handleBack}
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-700" />
        </button>
        <div className="flex-1">
          <p className="text-sm font-bold text-gray-900">프리랜서 프로필 등록</p>
          <p className="text-[11px] text-gray-400">단계 {step + 1} / {STEPS.length}</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="flex-shrink-0 px-4 pt-3 pb-1">
        <div className="flex gap-1.5 mb-1">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className="flex-1 h-1 rounded-full transition-all duration-300"
              style={{ background: i <= step ? 'var(--tiffany)' : '#e5e7eb' }}
            />
          ))}
        </div>
        <div className="flex gap-1.5">
          {STEPS.map((label, i) => (
            <div key={i} className="flex-1 text-center">
              <span
                className="text-[9px] font-medium"
                style={{ color: i === step ? 'var(--tiffany)' : i < step ? '#9ca3af' : '#d1d5db' }}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 py-4">

        {/* ── Step 0: 카테고리 ──────────────────────────────────────── */}
        {step === 0 && (
          <div>
            <h2 className="text-lg font-bold text-gray-900 mb-1">어떤 서비스를 제공하시나요?</h2>
            <p className="text-sm text-gray-400 mb-5">여러 개 선택 가능해요</p>
            <div className="grid grid-cols-2 gap-3">
              {CATEGORIES.map(cat => {
                const selected = categories.includes(cat.id)
                return (
                  <button
                    key={cat.id}
                    onClick={() => toggleCategory(cat.id)}
                    className="relative p-4 rounded-2xl border-2 text-left transition-all active:scale-[0.98]"
                    style={
                      selected
                        ? { borderColor: 'var(--tiffany)', background: 'var(--tiffany-light)' }
                        : { borderColor: '#f3f4f6', background: '#fafafa' }
                    }
                  >
                    {selected && (
                      <div
                        className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center"
                        style={{ background: 'var(--tiffany)' }}
                      >
                        <Check className="w-3 h-3 text-white" />
                      </div>
                    )}
                    <span className="text-2xl mb-2 block">{cat.emoji}</span>
                    <p className="text-xs font-bold text-gray-900 leading-tight">{cat.label}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{cat.desc}</p>
                  </button>
                )
              })}
            </div>
            {categories.length > 0 && (
              <p className="text-center text-xs mt-4" style={{ color: 'var(--tiffany)' }}>
                {categories.length}개 선택됨
              </p>
            )}
          </div>
        )}

        {/* ── Step 1: 기본 정보 ─────────────────────────────────────── */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-gray-900 mb-1">활동 정보를 입력해주세요</h2>
              <p className="text-sm text-gray-400">커플들이 가장 먼저 보게 될 정보예요</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">소개글</label>
              <textarea
                value={bio}
                onChange={e => setBio(e.target.value.slice(0, 200))}
                placeholder="나를 소개해주세요. 경력, 스타일, 강점 등을 자유롭게 써주세요."
                rows={4}
                className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none resize-none leading-relaxed"
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
                onBlur={e => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.background = '#f9fafb' }}
              />
              <p className="text-right text-[10px] text-gray-400 mt-1">{bio.length}/200</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">주요 활동 지역</label>
              <select
                value={location}
                onChange={e => setLocation(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 outline-none appearance-none"
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)' }}
                onBlur={e => { e.currentTarget.style.borderColor = '#f3f4f6' }}
              >
                <option value="">지역을 선택해주세요</option>
                {SEOUL_DISTRICTS.map(d => (
                  <option key={d} value={`서울 ${d}`}>{`서울 ${d}`}</option>
                ))}
                <option value="경기 성남">경기 성남</option>
                <option value="경기 수원">경기 수원</option>
                <option value="경기 고양">경기 고양</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">가격대 (만원 단위)</label>
              <div className="flex items-center gap-3">
                <div className="flex-1 relative">
                  <input
                    type="number"
                    value={priceMin}
                    onChange={e => setPriceMin(e.target.value)}
                    placeholder="최저"
                    className="w-full px-4 py-3 pr-10 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none"
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
                    onBlur={e => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.background = '#f9fafb' }}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">만원</span>
                </div>
                <span className="text-gray-300 font-medium">~</span>
                <div className="flex-1 relative">
                  <input
                    type="number"
                    value={priceMax}
                    onChange={e => setPriceMax(e.target.value)}
                    placeholder="최고"
                    className="w-full px-4 py-3 pr-10 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none"
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
                    onBlur={e => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.background = '#f9fafb' }}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">만원</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">현재 예약 가능 여부</label>
              <button onClick={() => setIsAvailable(v => !v)} className="flex items-center gap-3">
                <div
                  className="relative w-11 h-6 rounded-full transition-colors"
                  style={{ background: isAvailable ? 'var(--tiffany)' : '#e5e7eb' }}
                >
                  <div
                    className="absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform"
                    style={{ transform: isAvailable ? 'translateX(22px)' : 'translateX(4px)' }}
                  />
                </div>
                <span className="text-sm font-medium" style={{ color: isAvailable ? 'var(--tiffany)' : '#9ca3af' }}>
                  {isAvailable ? '예약 가능' : '예약 불가'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* ── Step 2: 포트폴리오 ───────────────────────────────────── */}
        {step === 2 && (
          <div>
            <h2 className="text-lg font-bold text-gray-900 mb-1">작업물을 보여주세요</h2>
            <p className="text-sm text-gray-400 mb-5">최대 6장 (건너뛰기 가능)</p>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageAdd} />
            <div className="grid grid-cols-3 gap-2">
              {portfolio.map((url, i) => (
                <div key={i} className="relative rounded-xl overflow-hidden bg-gray-100" style={{ aspectRatio: '1' }}>
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setPortfolio(prev => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-1.5 right-1.5 w-6 h-6 bg-black/60 rounded-full flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5 text-white" />
                  </button>
                </div>
              ))}
              {portfolio.length < 6 && (
                <button
                  onClick={() => fileRef.current?.click()}
                  className="rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-1 hover:border-gray-300 transition-colors"
                  style={{ aspectRatio: '1' }}
                >
                  <Plus className="w-6 h-6 text-gray-300" />
                  <span className="text-[10px] text-gray-300">사진 추가</span>
                </button>
              )}
            </div>
            <p className="text-[11px] text-gray-400 text-center mt-4">{portfolio.length}/6 장 업로드됨</p>
          </div>
        )}

        {/* ── Step 3: 상품 ─────────────────────────────────────────── */}
        {step === 3 && (
          <div>
            <h2 className="text-lg font-bold text-gray-900 mb-1">상품을 등록해주세요</h2>
            <p className="text-sm text-gray-400 mb-5">여러 개 추가 가능해요 (건너뛰기 가능)</p>

            {/* Products list */}
            <div className="space-y-3 mb-4">
              {products.map(p => (
                <ProductCard key={p.id} product={p} onDelete={() => setProducts(prev => prev.filter(x => x.id !== p.id))} />
              ))}
            </div>

            {/* Add product form */}
            {showProductForm ? (
              <div className="bg-gray-50 rounded-2xl border border-gray-100 p-4 space-y-3">
                <p className="text-sm font-bold text-gray-800 mb-1">상품 추가</p>

                {/* Category selector */}
                <div>
                  <p className="text-xs font-semibold text-gray-700 mb-2">카테고리 <span className="text-red-400">*</span></p>
                  <div className="flex flex-wrap gap-2">
                    {categories.map(catId => {
                      const cat = CATEGORIES.find(c => c.id === catId)
                      if (!cat) return null
                      return (
                        <button
                          key={catId}
                          type="button"
                          onClick={() => setProductForm(f => ({ ...f, category: catId }))}
                          className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors"
                          style={
                            productForm.category === catId
                              ? { background: 'var(--tiffany)', borderColor: 'var(--tiffany)', color: 'white' }
                              : { background: '#f9fafb', borderColor: '#e5e7eb', color: '#6b7280' }
                          }
                        >
                          {cat.emoji} {cat.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <input
                  type="text"
                  value={productForm.name}
                  onChange={e => setProductForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="상품명 (예: 기본 웨딩 헤어)"
                  maxLength={50}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 outline-none"
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb' }}
                />

                <div className="relative">
                  <input
                    type="number"
                    value={productForm.price}
                    onChange={e => setProductForm(f => ({ ...f, price: e.target.value }))}
                    placeholder="가격"
                    className="w-full px-3 py-2.5 pr-12 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 outline-none"
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb' }}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">만원</span>
                </div>

                <textarea
                  value={productForm.description}
                  onChange={e => setProductForm(f => ({ ...f, description: e.target.value.slice(0, 100) }))}
                  placeholder="상품 설명 (선택사항)"
                  rows={2}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 outline-none resize-none"
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb' }}
                />

                {/* Discount type */}
                <div>
                  <p className="text-xs font-semibold text-gray-700 mb-2">할인 설정</p>
                  <div className="flex gap-2 flex-wrap mb-2">
                    {([
                      { value: 'none', label: '할인 없음' },
                      { value: 'percent', label: '할인율' },
                      { value: 'coupon', label: '쿠폰 코드' },
                    ] as const).map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setProductForm(f => ({ ...f, discountType: opt.value, discountValue: '' }))}
                        className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors"
                        style={
                          productForm.discountType === opt.value
                            ? { background: 'var(--tiffany)', borderColor: 'var(--tiffany)', color: 'white' }
                            : { background: '#f9fafb', borderColor: '#e5e7eb', color: '#6b7280' }
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {productForm.discountType === 'percent' && (
                    <div className="relative">
                      <input
                        type="number"
                        value={productForm.discountValue}
                        onChange={e => setProductForm(f => ({ ...f, discountValue: e.target.value }))}
                        placeholder="할인율"
                        min={1}
                        max={99}
                        className="w-full px-3 py-2.5 pr-10 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 outline-none"
                        onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)' }}
                        onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb' }}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">%</span>
                    </div>
                  )}
                  {productForm.discountType === 'coupon' && (
                    <input
                      type="text"
                      value={productForm.discountValue}
                      onChange={e => setProductForm(f => ({ ...f, discountValue: e.target.value.toUpperCase() }))}
                      placeholder="쿠폰 코드 (예: WEDDING10)"
                      maxLength={20}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 outline-none font-mono"
                      onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)' }}
                      onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb' }}
                    />
                  )}
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => { setShowProductForm(false); setProductForm(EMPTY_PRODUCT) }}
                    className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-500 transition-colors hover:bg-gray-50"
                  >
                    취소
                  </button>
                  <button
                    onClick={handleAddProduct}
                    disabled={!productForm.name.trim() || !productForm.price || !productForm.category}
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-opacity disabled:opacity-40"
                    style={{ background: 'var(--tiffany)' }}
                  >
                    추가하기
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowProductForm(true)}
                className="w-full py-3.5 rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center gap-2 text-sm font-semibold text-gray-400 hover:border-gray-300 transition-colors"
              >
                <Plus className="w-4 h-4" />
                상품 추가하기
              </button>
            )}
          </div>
        )}

        {/* ── Step 4: 스케줄 ────────────────────────────────────────── */}
        {step === 4 && (
          <div>
            <h2 className="text-lg font-bold text-gray-900 mb-1">예약 가능 날짜를 선택해주세요</h2>
            <p className="text-sm text-gray-400 mb-5">선택하지 않으면 커플이 직접 문의해요 (건너뛰기 가능)</p>

            {/* Month navigation */}
            <div className="flex items-center justify-between mb-4 px-1">
              <button onClick={prevMonth} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100">
                <ArrowLeft className="w-4 h-4 text-gray-500" />
              </button>
              <span className="text-sm font-bold text-gray-800">
                {new Date(calYear, calMonth).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' })}
              </span>
              <button onClick={nextMonth} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100">
                <ArrowRight className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <MonthCalendar
              year={calYear}
              month={calMonth}
              selectedDates={availableDates}
              onToggle={toggleDate}
            />

            {availableDates.length > 0 && (
              <p className="text-center text-xs mt-4" style={{ color: 'var(--tiffany)' }}>
                {availableDates.length}일 선택됨
              </p>
            )}
          </div>
        )}

        {/* ── Step 5: 완료 ─────────────────────────────────────────── */}
        {step === 5 && (
          <div className="flex flex-col items-center py-4">
            {done ? (
              <>
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center mb-5"
                  style={{ background: 'var(--tiffany-light)' }}
                >
                  <CheckCircle2 className="w-10 h-10" style={{ color: 'var(--tiffany)' }} />
                </div>
                <p className="text-lg font-bold text-gray-900 mb-1">등록 완료!</p>
                <p className="text-sm text-gray-400">마이페이지로 이동 중이에요...</p>
              </>
            ) : (
              <>
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center mb-4 text-3xl"
                  style={{ background: 'var(--tiffany-light)' }}
                >
                  {CATEGORIES.find(c => c.id === categories[0])?.emoji}
                </div>
                <p className="text-base font-bold text-gray-900 mb-1">이렇게 등록할게요</p>
                <p className="text-sm text-gray-400 mb-5">내용을 확인하고 등록 완료를 눌러주세요</p>

                <div className="w-full space-y-2.5">
                  <InfoRow
                    label="서비스"
                    value={categories.map(c => CATEGORIES.find(x => x.id === c)?.label).join(', ')}
                  />
                  <InfoRow label="활동 지역" value={location || '미입력'} />
                  <InfoRow
                    label="가격대"
                    value={priceMin && priceMax ? `${priceMin}만원 ~ ${priceMax}만원` : '미입력'}
                  />
                  <InfoRow label="예약 가능" value={isAvailable ? '가능' : '불가'} />
                  <InfoRow label="포트폴리오" value={`${portfolio.length}장`} />
                  <InfoRow label="상품" value={`${products.length}개`} />
                  <InfoRow label="가능 날짜" value={availableDates.length > 0 ? `${availableDates.length}일` : '미설정'} />
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Footer CTA */}
      {!done && (
        <div className="flex-shrink-0 px-5 py-4 border-t border-gray-100 bg-white">
          {submitError && (
            <p className="text-xs text-red-500 text-center mb-2">{submitError}</p>
          )}
          {step < STEPS.length - 1 ? (
            <>
              <button
                onClick={handleNext}
                disabled={!canNext[step]}
                className="w-full py-3.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-opacity disabled:opacity-40"
                style={{ background: 'var(--tiffany)' }}
              >
                다음
                <ArrowRight className="w-4 h-4" />
              </button>
              {/* Skip buttons for optional steps */}
              {(step === 2 && portfolio.length === 0) && (
                <button onClick={handleNext} className="w-full mt-2 py-2.5 text-sm font-medium text-gray-400 text-center">
                  포트폴리오 없이 건너뛰기
                </button>
              )}
              {(step === 3 && products.length === 0 && !showProductForm) && (
                <button onClick={handleNext} className="w-full mt-2 py-2.5 text-sm font-medium text-gray-400 text-center">
                  상품 없이 건너뛰기
                </button>
              )}
              {(step === 4 && availableDates.length === 0) && (
                <button onClick={handleNext} className="w-full mt-2 py-2.5 text-sm font-medium text-gray-400 text-center">
                  스케줄 없이 건너뛰기
                </button>
              )}
            </>
          ) : (
            <button
              onClick={handleComplete}
              disabled={submitting}
              className="w-full py-3.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60"
              style={{ background: 'var(--tiffany)' }}
            >
              {submitting ? (
                <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              {submitting ? '저장 중...' : '등록 완료하기'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ProductCard({ product, onDelete }: { product: Product; onDelete: () => void }) {
  const discountLabel =
    product.discountType === 'percent'
      ? `${product.discountValue}% 할인`
      : product.discountType === 'coupon'
      ? `쿠폰: ${product.discountValue}`
      : null

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 flex items-start gap-3">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-sm font-bold text-gray-900 truncate">{product.name}</span>
          {discountLabel && (
            <span
              className="flex-shrink-0 flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
              style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
            >
              {product.discountType === 'coupon' ? <Tag className="w-2.5 h-2.5" /> : <Percent className="w-2.5 h-2.5" />}
              {discountLabel}
            </span>
          )}
        </div>
        <p className="text-xs font-semibold" style={{ color: 'var(--tiffany)' }}>{product.price}만원</p>
        {product.description && (
          <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{product.description}</p>
        )}
      </div>
      <button
        onClick={onDelete}
        className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-red-50 transition-colors flex-shrink-0"
      >
        <Trash2 className="w-3.5 h-3.5 text-red-400" />
      </button>
    </div>
  )
}

function MonthCalendar({
  year, month, selectedDates, onToggle
}: {
  year: number; month: number; selectedDates: string[]; onToggle: (date: string) => void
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
          return (
            <button
              key={dateStr}
              onClick={() => !isPast && onToggle(dateStr)}
              disabled={isPast}
              className="aspect-square flex items-center justify-center rounded-full text-xs font-medium transition-all"
              style={
                isSelected
                  ? { background: 'var(--tiffany)', color: 'white' }
                  : isPast
                  ? { color: '#d1d5db' }
                  : isToday
                  ? { color: 'var(--tiffany)', fontWeight: 700 }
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

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 bg-gray-50 rounded-xl">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-xs font-semibold text-gray-800 text-right max-w-[60%] truncate">{value}</span>
    </div>
  )
}
