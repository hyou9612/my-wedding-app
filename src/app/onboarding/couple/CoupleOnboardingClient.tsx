'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const BADGES = ['예비신부', '예비신랑', '기혼', '구경중'] as const

interface Props {
  initialName: string
  initialAvatar: string
}

export default function CoupleOnboardingClient({ initialName, initialAvatar }: Props) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(initialName)
  const [phone, setPhone] = useState('')
  const [badge, setBadge] = useState('')
  const [avatarUrl, setAvatarUrl] = useState(initialAvatar)
  const [avatarPreview, setAvatarPreview] = useState(initialAvatar)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [weddingDate, setWeddingDate] = useState('')
  const [dateUndecided, setDateUndecided] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isValid = name.trim() && phone.trim() && badge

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

  const handleSubmit = async () => {
    if (!isValid || saving) return
    setSaving(true)
    setError('')
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setError('로그인이 필요합니다.'); setSaving(false); return }

      let dDay: number | null = null
      if (!dateUndecided && weddingDate) {
        const today = new Date(); today.setHours(0, 0, 0, 0)
        const wedding = new Date(weddingDate); wedding.setHours(0, 0, 0, 0)
        dDay = Math.ceil((wedding.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
      }

      const { error: saveError } = await supabase
        .from('profiles')
        .update({
          name: name.trim(),
          phone: phone.trim(),
          badge,
          avatar_url: avatarUrl || null,
          d_day: dDay,
          user_type: 'couple',
        })
        .eq('id', user.id)

      if (saveError) { setError(saveError.message); setSaving(false); return }
    } catch {
      setError('저장 중 오류가 발생했습니다.')
      setSaving(false)
      return
    }
    router.push('/')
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
        <p className="text-xs font-semibold tracking-widest uppercase text-gray-300 mb-2">예비부부 프로필</p>
        <h1 className="text-xl font-bold text-gray-800 mb-1">반가워요! 👋</h1>
        <p className="text-sm text-gray-400">서비스 이용을 위해 몇 가지 정보를 입력해주세요</p>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-6 space-y-6">
        {/* 프로필 사진 */}
        <div className="flex flex-col items-center">
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          <div className="relative">
            <img
              src={avatarPreview || `https://api.dicebear.com/7.x/thumbs/svg?seed=couple`}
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
          <p className="text-xs text-gray-400 mt-2">프로필 사진 (선택)</p>
        </div>

        {/* 닉네임 */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">
            닉네임 <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="닉네임을 입력하세요"
            maxLength={20}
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

        {/* 뱃지 */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-2">
            나는 <span className="text-red-400">*</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {BADGES.map(b => (
              <button
                key={b}
                onClick={() => setBadge(b)}
                className="py-3 rounded-xl border-2 text-sm font-semibold transition-all"
                style={
                  badge === b
                    ? { borderColor: 'var(--tiffany)', background: 'var(--tiffany-light)', color: 'var(--tiffany)' }
                    : { borderColor: '#f3f4f6', background: '#f9fafb', color: '#6b7280' }
                }
              >
                {b === '예비신부' && '👰 '}
                {b === '예비신랑' && '🤵 '}
                {b === '기혼' && '💒 '}
                {b === '구경중' && '👀 '}
                {b}
              </button>
            ))}
          </div>
        </div>

        {/* 예식일 */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">예식일 (선택)</label>
          <input
            type="date"
            value={weddingDate}
            onChange={e => setWeddingDate(e.target.value)}
            disabled={dateUndecided}
            className={`${inputCls} disabled:opacity-40`}
            style={{ colorScheme: 'light' }}
            {...focusStyle}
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

        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>

      <div className="px-5 py-4 border-t border-gray-100 flex-shrink-0">
        <button
          onClick={handleSubmit}
          disabled={!isValid || saving || avatarUploading}
          className="w-full py-3.5 rounded-xl text-sm font-bold text-white transition-opacity disabled:opacity-40"
          style={{ background: 'var(--tiffany)' }}
        >
          {saving ? '저장 중...' : '시작하기'}
        </button>
      </div>
    </div>
  )
}
