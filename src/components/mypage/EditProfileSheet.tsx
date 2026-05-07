'use client'

import { useEffect, useRef, useState } from 'react'
import { X, Camera } from 'lucide-react'
import { UserProfile } from '@/hooks/useUser'
import { createClient } from '@/lib/supabase/client'

interface Props {
  open: boolean
  user: UserProfile
  onSave: (updates: Partial<UserProfile>) => void
  onClose: () => void
}

const BADGES = ['예비신부', '예비신랑', '기혼', '구경중']

function dDayToDate(dDay: number): string {
  if (!dDay) return ''
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + dDay)
  return d.toISOString().split('T')[0]
}

function dateToDDay(dateStr: string): number {
  if (!dateStr) return 0
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(dateStr)
  target.setHours(0, 0, 0, 0)
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

export default function EditProfileSheet({ open, user, onSave, onClose }: Props) {
  const [mounted, setMounted] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [badge, setBadge] = useState('')
  const [weddingDate, setWeddingDate] = useState('')
  const [dateUndecided, setDateUndecided] = useState(false)
  const [bio, setBio] = useState('')
  const [avatar, setAvatar] = useState('')
  const [avatarPreview, setAvatarPreview] = useState('')
  const [avatarUploading, setAvatarUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setName(user.name)
      setPhone(user.phone)
      setBadge(user.badge)
      const dateStr = user.dDay ? dDayToDate(user.dDay) : ''
      setWeddingDate(dateStr)
      setDateUndecided(!dateStr)
      setBio(user.bio)
      setAvatar(user.avatar)
      setAvatarPreview(user.avatar)
      setTimeout(() => setMounted(true), 10)
    } else {
      setMounted(false)
      setAvatarUploading(false)
    }
  }, [open, user])

  if (!open) return null

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    const previewUrl = URL.createObjectURL(file)
    setAvatarPreview(previewUrl)
    setAvatarUploading(true)
    try {
      const supabase = createClient()
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) throw new Error('not authenticated')
      const bytes = await file.arrayBuffer()
      const ext = file.type === 'image/png' ? 'png' : 'jpg'
      const fileName = `${authUser.id}/avatar.${ext}`
      const { data: storageData, error } = await supabase.storage
        .from('avatars')
        .upload(fileName, bytes, { contentType: file.type, upsert: true })
      if (error) throw error
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(storageData.path)
      setAvatar(publicUrl)
      setAvatarPreview(publicUrl)
    } catch {
      setAvatarPreview(user.avatar)
    } finally {
      setAvatarUploading(false)
    }
  }

  const handleSave = () => {
    if (avatarUploading) return
    onSave({
      name: name.trim() || user.name,
      phone: phone.trim() || user.phone,
      badge,
      dDay: dateUndecided ? 0 : dateToDDay(weddingDate),
      avatar,
      bio,
    })
    onClose()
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
          <p className="text-sm font-bold text-gray-900">프로필 수정</p>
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
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">닉네임</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="닉네임을 입력하세요"
              maxLength={20}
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

          {/* Badge */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">뱃지</label>
            <div className="flex flex-wrap gap-2">
              {BADGES.map(b => (
                <button
                  key={b}
                  onClick={() => setBadge(badge === b ? '' : b)}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors"
                  style={
                    badge === b
                      ? { background: 'var(--tiffany)', borderColor: 'var(--tiffany)', color: 'white' }
                      : { background: '#f9fafb', borderColor: '#f3f4f6', color: '#6b7280' }
                  }
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          {/* 예식일 */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">예식일</label>
            <input
              type="date"
              value={weddingDate}
              onChange={e => setWeddingDate(e.target.value)}
              disabled={dateUndecided}
              style={{ colorScheme: 'light' }}
              className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 outline-none disabled:opacity-40"
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
              onBlur={e => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.background = '#f9fafb' }}
            />
            <label className="flex items-center gap-2 mt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={dateUndecided}
                onChange={e => {
                  setDateUndecided(e.target.checked)
                  if (e.target.checked) setWeddingDate('')
                }}
                className="w-4 h-4 rounded"
                style={{ accentColor: 'var(--tiffany)' }}
              />
              <span className="text-xs text-gray-500">아직 예식일 미정</span>
            </label>
          </div>

          {/* Bio — 모든 유저 */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">소개글</label>
            <textarea
              value={bio}
              onChange={e => setBio(e.target.value.slice(0, 200))}
              rows={4}
              placeholder="나를 소개해주세요."
              className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none resize-none leading-relaxed"
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
              onBlur={e => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.background = '#f9fafb' }}
            />
            <p className="text-right text-[10px] text-gray-400 mt-1">{bio.length}/200</p>
          </div>
        </div>

        <div className="flex-shrink-0 px-5 py-4 border-t border-gray-100">
          <button
            onClick={handleSave}
            disabled={avatarUploading}
            className="w-full py-3.5 rounded-xl text-sm font-semibold text-white transition-opacity disabled:opacity-50"
            style={{ background: 'var(--tiffany)' }}
          >
            {avatarUploading ? '사진 업로드 중...' : '저장하기'}
          </button>
        </div>
      </div>
    </>
  )
}
