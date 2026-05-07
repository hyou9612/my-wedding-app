'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { CATEGORIES } from '@/lib/mock-data'
import { ServiceCategory } from '@/types/database'

interface Props {
  initialName: string
  initialAvatar: string
}

export default function VendorOnboardingClient({ initialName, initialAvatar }: Props) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(initialName)
  const [phone, setPhone] = useState('')
  const [categories, setCategories] = useState<ServiceCategory[]>([])
  const [location, setLocation] = useState('')
  const [avatarUrl, setAvatarUrl] = useState(initialAvatar)
  const [avatarPreview, setAvatarPreview] = useState(initialAvatar)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isValid = name.trim() && phone.trim() && categories.length > 0 && location.trim()

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    setAvatarPreview(URL.createObjectURL(file))
    setAvatarUploading(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('not authenticated')
      const ext = file.type === 'image/png' ? 'png' : 'jpg'
      const { data: storageData, error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(`${user.id}/avatar.${ext}`, await file.arrayBuffer(), {
          contentType: file.type,
          upsert: true,
        })
      if (uploadError) throw uploadError
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(storageData.path)
      setAvatarUrl(publicUrl)
      setAvatarPreview(publicUrl)
    } catch {
      setAvatarPreview(initialAvatar)
    } finally {
      setAvatarUploading(false)
    }
  }

  const toggleCategory = (cat: ServiceCategory) => {
    setCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    )
  }

  const handleSubmit = async () => {
    if (!isValid || saving) return
    setSaving(true)
    setError('')
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setError('로그인이 필요합니다.'); setSaving(false); return }

      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          name: name.trim(),
          phone: phone.trim(),
          avatar_url: avatarUrl || null,
          user_type: 'vendor',
          role: 'freelancer',
        })
        .eq('id', user.id)

      if (profileError) { setError(profileError.message); setSaving(false); return }

      const { error: freelancerError } = await supabase
        .from('freelancers')
        .upsert(
          {
            profile_id: user.id,
            category: categories[0],
            categories,
            location: location.trim(),
            is_available: true,
          },
          { onConflict: 'profile_id' }
        )

      if (freelancerError) { setError(freelancerError.message); setSaving(false); return }
    } catch {
      setError('저장 중 오류가 발생했습니다.')
      setSaving(false)
      return
    }
    router.push('/mypage')
    router.refresh()
  }

  const inputCls = 'w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none'
  const focusStyle = {
    onFocus: (e: React.FocusEvent<HTMLInputElement>) => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' },
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.background = '#f9fafb' },
  }

  return (
    <div className="min-h-screen bg-white max-w-lg mx-auto flex flex-col">
      <div className="px-5 pt-14 pb-6">
        <p className="text-xs font-semibold tracking-widest uppercase text-gray-300 mb-2">업체 등록</p>
        <h1 className="text-xl font-bold text-gray-800 mb-1">업체 정보를 입력해주세요 💼</h1>
        <p className="text-sm text-gray-400">예비부부들이 찾을 수 있도록 정보를 입력해주세요</p>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-6 space-y-6">
        {/* 업체 사진 */}
        <div className="flex flex-col items-center">
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          <div className="relative">
            <img
              src={avatarPreview || `https://api.dicebear.com/7.x/thumbs/svg?seed=vendor`}
              alt="avatar"
              className="w-24 h-24 rounded-full object-cover bg-gray-100 border-4 border-white shadow-md"
            />
            {avatarUploading && (
              <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center">
                <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
              </div>
            )}
            <button
              onClick={() => fileRef.current?.click()}
              disabled={avatarUploading}
              className="absolute bottom-0 right-0 w-8 h-8 rounded-full flex items-center justify-center shadow-md disabled:opacity-60"
              style={{ background: 'var(--tiffany)' }}
            >
              <Camera className="w-4 h-4 text-white" />
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2">업체 사진 (선택)</p>
        </div>

        {/* 업체명 */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">
            업체명 / 활동명 <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="업체명이나 활동명을 입력하세요"
            maxLength={30}
            className={inputCls}
            {...focusStyle}
          />
        </div>

        {/* 연락처 */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">
            연락처 <span className="text-red-400">*</span>
          </label>
          <input
            type="tel"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            placeholder="010-0000-0000"
            className={inputCls}
            {...focusStyle}
          />
        </div>

        {/* 업체 유형 */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-2">
            업체 유형 <span className="text-red-400">*</span>
            <span className="font-normal text-gray-400 ml-1">(중복 선택 가능)</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => toggleCategory(cat.id)}
                className="py-3 px-3 rounded-xl border-2 text-sm font-semibold transition-all text-left"
                style={
                  categories.includes(cat.id)
                    ? { borderColor: 'var(--tiffany)', background: 'var(--tiffany-light)', color: 'var(--tiffany)' }
                    : { borderColor: '#f3f4f6', background: '#f9fafb', color: '#6b7280' }
                }
              >
                {cat.emoji} {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* 활동 지역 */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">
            활동 지역 <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={location}
            onChange={e => setLocation(e.target.value)}
            placeholder="예: 서울 강남, 경기 성남"
            className={inputCls}
            {...focusStyle}
          />
        </div>

        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>

      <div className="px-5 py-4 border-t border-gray-100 flex-shrink-0">
        <button
          onClick={handleSubmit}
          disabled={!isValid || saving || avatarUploading}
          className="w-full py-3.5 rounded-xl text-sm font-bold text-white transition-opacity disabled:opacity-40"
          style={{ background: 'var(--tiffany)' }}
        >
          {saving ? '저장 중...' : '등록하기'}
        </button>
      </div>
    </div>
  )
}
