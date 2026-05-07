'use client'

import { useEffect, useRef, useState } from 'react'
import { X, Camera } from 'lucide-react'
import { UserProfile, FreelancerProfile } from '@/hooks/useUser'
import { createClient } from '@/lib/supabase/client'
import { CATEGORIES } from '@/lib/mock-data'
import { ServiceCategory } from '@/types/database'

interface Props {
  open: boolean
  user: UserProfile
  freelancerProfile: FreelancerProfile | null
  onClose: () => void
  onSaved: () => void
}

export default function EditVendorProfileSheet({ open, user, freelancerProfile, onClose, onSaved }: Props) {
  const [mounted, setMounted] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [categories, setCategories] = useState<ServiceCategory[]>([])
  const [location, setLocation] = useState('')
  const [avatar, setAvatar] = useState('')
  const [avatarPreview, setAvatarPreview] = useState('')
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setName(user.name)
      setPhone(user.phone)
      setCategories(freelancerProfile?.categories ?? [])
      setLocation(freelancerProfile?.location ?? '')
      setAvatar(user.avatar)
      setAvatarPreview(user.avatar)
      setError('')
      setTimeout(() => setMounted(true), 10)
    } else {
      setMounted(false)
      setAvatarUploading(false)
      setSaving(false)
    }
  }, [open, user, freelancerProfile])

  if (!open) return null

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    setAvatarPreview(URL.createObjectURL(file))
    setAvatarUploading(true)
    try {
      const supabase = createClient()
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) throw new Error('not authenticated')
      const ext = file.type === 'image/png' ? 'png' : 'jpg'
      const { data: storageData, error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(`${authUser.id}/avatar.${ext}`, await file.arrayBuffer(), {
          contentType: file.type, upsert: true,
        })
      if (uploadError) throw uploadError
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(storageData.path)
      setAvatar(publicUrl)
      setAvatarPreview(publicUrl)
    } catch {
      setAvatarPreview(user.avatar)
    } finally {
      setAvatarUploading(false)
    }
  }

  const toggleCategory = (cat: ServiceCategory) => {
    setCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    )
  }

  const handleSave = async () => {
    if (avatarUploading || saving) return
    setSaving(true)
    setError('')
    try {
      const supabase = createClient()
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) { setError('로그인이 필요합니다.'); setSaving(false); return }

      const avatarUrl = avatar.startsWith('http') ? avatar : null
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          name: name.trim() || user.name,
          phone: phone.trim() || null,
          avatar_url: avatarUrl,
        })
        .eq('id', authUser.id)

      if (profileError) { setError(profileError.message); setSaving(false); return }

      if (categories.length > 0) {
        const { error: flError } = await supabase
          .from('freelancers')
          .update({
            category: categories[0],
            categories,
            location: location.trim() || null,
          })
          .eq('profile_id', authUser.id)

        if (flError) { setError(flError.message); setSaving(false); return }
      }

      onSaved()
      onClose()
    } catch {
      setError('저장 중 오류가 발생했습니다.')
      setSaving(false)
    }
  }

  return (
    <>
      <div
        className="fixed inset-0 z-[60] bg-black/40 transition-opacity duration-300"
        style={{ opacity: mounted ? 1 : 0 }}
        onClick={onClose}
      />
      <div
        className="fixed bottom-0 left-0 right-0 z-[70] bg-white rounded-t-3xl max-w-lg mx-auto transition-transform duration-300 ease-out flex flex-col"
        style={{ transform: mounted ? 'translateY(0)' : 'translateY(100%)', maxHeight: '88vh' }}
      >
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 flex-shrink-0">
          <p className="text-sm font-bold text-gray-900">업체 프로필 수정</p>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Avatar */}
          <div className="flex flex-col items-center">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            <div className="relative">
              <img
                src={avatarPreview || `https://api.dicebear.com/7.x/thumbs/svg?seed=${user.id || 'default'}`}
                alt="avatar"
                className="w-20 h-20 rounded-full object-cover bg-gray-100 border-4 border-white shadow"
              />
              {avatarUploading && (
                <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center">
                  <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                </div>
              )}
              <button
                onClick={() => fileRef.current?.click()}
                disabled={avatarUploading}
                className="absolute bottom-0 right-0 w-7 h-7 rounded-full flex items-center justify-center shadow-md disabled:opacity-60"
                style={{ background: 'var(--tiffany)' }}
              >
                <Camera className="w-3.5 h-3.5 text-white" />
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-2">
              {avatarUploading ? '업로드 중...' : '사진을 눌러 변경하세요'}
            </p>
          </div>

          {/* Name */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">업체명 / 활동명</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="업체명이나 활동명을 입력하세요"
              maxLength={30}
              className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none"
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
              onBlur={e => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.background = '#f9fafb' }}
            />
          </div>

          {/* Phone */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">연락처</label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="010-0000-0000"
              className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none"
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
              onBlur={e => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.background = '#f9fafb' }}
            />
          </div>

          {/* Categories */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-2">
              업체 유형
              <span className="font-normal text-gray-400 ml-1">(중복 선택 가능)</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => toggleCategory(cat.id)}
                  className="py-2.5 px-3 rounded-xl border-2 text-xs font-semibold transition-all text-left"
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

          {/* Location */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">활동 지역</label>
            <input
              type="text"
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="예: 서울 강남, 경기 성남"
              className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none"
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
              onBlur={e => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.background = '#f9fafb' }}
            />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="flex-shrink-0 px-5 py-4 border-t border-gray-100">
          <button
            onClick={handleSave}
            disabled={avatarUploading || saving}
            className="w-full py-3.5 rounded-xl text-sm font-semibold text-white transition-opacity disabled:opacity-50"
            style={{ background: 'var(--tiffany)' }}
          >
            {saving ? '저장 중...' : avatarUploading ? '사진 업로드 중...' : '저장하기'}
          </button>
        </div>
      </div>
    </>
  )
}
