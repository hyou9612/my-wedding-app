'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, ArrowLeft, Check } from 'lucide-react'
import { signIn, signUp } from '@/app/auth/actions'
import { UserRole } from '@/types/database'

type Screen = 'login' | 'signup-role' | 'signup-form' | 'confirm-email'

const ROLE_OPTIONS: { id: UserRole; emoji: string; title: string; desc: string }[] = [
  { id: 'couple',     emoji: '💍', title: '예비부부',   desc: '웨딩 전문가를 찾고 있어요' },
  { id: 'freelancer', emoji: '✂️', title: '프리랜서',   desc: '내 서비스를 제공하고 싶어요' },
]

export default function AuthForm() {
  const router = useRouter()
  const [screen, setScreen] = useState<Screen>('login')
  const [role, setRole] = useState<UserRole | null>(null)

  // 폼 필드
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function clearError() { setError(null) }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    clearError()
    setLoading(true)
    const res = await signIn(email, password)
    setLoading(false)
    if (res.error) {
      setError(translateError(res.error))
      return
    }
    router.push('/onboarding')
    router.refresh()
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault()
    clearError()
    if (password !== passwordConfirm) {
      setError('비밀번호가 일치하지 않아요.')
      return
    }
    if (password.length < 6) {
      setError('비밀번호는 6자 이상이어야 해요.')
      return
    }
    if (!role) return
    setLoading(true)
    const res = await signUp({ email, password, name, role })
    setLoading(false)
    if (res.error) {
      setError(translateError(res.error))
      return
    }
    if (res.needsConfirmation) {
      setScreen('confirm-email')
      return
    }
    router.push('/onboarding')
    router.refresh()
  }

  if (screen === 'confirm-email') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-white px-6">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center mb-6"
          style={{ background: 'var(--tiffany-light)' }}
        >
          <Check className="w-8 h-8" style={{ color: 'var(--tiffany)' }} />
        </div>
        <h2 className="text-lg font-bold text-gray-800 mb-2">이메일을 확인해주세요</h2>
        <p className="text-sm text-gray-400 text-center leading-relaxed mb-8">
          <span className="font-medium text-gray-600">{email}</span>로<br />
          인증 메일을 보냈어요. 링크를 클릭하면<br />
          가입이 완료돼요.
        </p>
        <button
          onClick={() => { setScreen('login'); setEmail(''); setPassword('') }}
          className="text-sm font-medium"
          style={{ color: 'var(--tiffany)' }}
        >
          로그인 화면으로
        </button>
      </div>
    )
  }

  if (screen === 'signup-role') {
    return (
      <div className="min-h-screen bg-white px-5 pt-14 pb-10 max-w-lg mx-auto">
        <button
          onClick={() => { setScreen('login'); setRole(null); clearError() }}
          className="flex items-center gap-1.5 text-sm text-gray-400 mb-10"
        >
          <ArrowLeft className="w-4 h-4" />
          돌아가기
        </button>
        <p className="text-xs font-semibold tracking-widest uppercase text-gray-300 mb-2">Step 1 / 2</p>
        <h2 className="text-xl font-bold text-gray-800 mb-1">어떤 분이신가요?</h2>
        <p className="text-sm text-gray-400 mb-8">가입 유형을 선택해주세요</p>

        <div className="flex flex-col gap-3 mb-10">
          {ROLE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              onClick={() => setRole(opt.id)}
              className="flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left"
              style={
                role === opt.id
                  ? { borderColor: 'var(--tiffany)', background: 'var(--tiffany-light)' }
                  : { borderColor: '#e5e7eb', background: 'white' }
              }
            >
              <span className="text-3xl">{opt.emoji}</span>
              <div className="flex-1">
                <p className="font-semibold text-gray-800 text-sm">{opt.title}</p>
                <p className="text-xs text-gray-400 mt-0.5">{opt.desc}</p>
              </div>
              <div
                className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all"
                style={
                  role === opt.id
                    ? { borderColor: 'var(--tiffany)', background: 'var(--tiffany)' }
                    : { borderColor: '#d1d5db', background: 'white' }
                }
              >
                {role === opt.id && <Check className="w-3 h-3 text-white" />}
              </div>
            </button>
          ))}
        </div>

        <button
          disabled={!role}
          onClick={() => role && setScreen('signup-form')}
          className="w-full py-3.5 rounded-xl text-sm font-semibold text-white transition-opacity disabled:opacity-40"
          style={{ background: 'var(--tiffany)' }}
        >
          다음
        </button>
      </div>
    )
  }

  if (screen === 'signup-form') {
    return (
      <div className="min-h-screen bg-white px-5 pt-14 pb-10 max-w-lg mx-auto">
        <button
          onClick={() => { setScreen('signup-role'); clearError() }}
          className="flex items-center gap-1.5 text-sm text-gray-400 mb-10"
        >
          <ArrowLeft className="w-4 h-4" />
          돌아가기
        </button>
        <p className="text-xs font-semibold tracking-widest uppercase text-gray-300 mb-2">Step 2 / 2</p>
        <h2 className="text-xl font-bold text-gray-800 mb-1">정보를 입력해주세요</h2>
        <p className="text-sm text-gray-400 mb-8">
          <span
            className="font-medium px-2 py-0.5 rounded-full text-xs"
            style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
          >
            {role === 'couple' ? '💍 예비부부' : '✂️ 프리랜서'}
          </span>
          로 가입해요
        </p>

        <form onSubmit={handleSignUp} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">이름</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="실명을 입력해주세요"
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:bg-white transition-colors"
              onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--tiffany-mid)' }}
              onBlur={(e) => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">이메일</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:bg-white transition-colors"
              onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--tiffany-mid)' }}
              onBlur={(e) => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">비밀번호</label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6자 이상 입력해주세요"
                required
                className="w-full px-4 py-3 pr-11 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:bg-white transition-colors"
                onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--tiffany-mid)' }}
                onBlur={(e) => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.boxShadow = 'none' }}
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">비밀번호 확인</label>
            <input
              type={showPw ? 'text' : 'password'}
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              placeholder="비밀번호를 다시 입력해주세요"
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:bg-white transition-colors"
              onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--tiffany-mid)' }}
              onBlur={(e) => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>

          {error && (
            <p className="text-xs text-red-500 px-1">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl text-sm font-semibold text-white mt-2 transition-opacity disabled:opacity-60"
            style={{ background: 'var(--tiffany)' }}
          >
            {loading ? '처리 중...' : '가입하기'}
          </button>
        </form>
      </div>
    )
  }

  // Login screen (default)
  return (
    <div className="min-h-screen bg-white flex flex-col justify-between px-5 pt-16 pb-10 max-w-lg mx-auto">
      <div>
        {/* 로고 */}
        <div className="mb-10">
          <h1 className="text-2xl font-bold tracking-tight mb-1" style={{ color: 'var(--tiffany)' }}>
            웨딩메이트
          </h1>
          <p className="text-sm text-gray-400">다시 만나서 반가워요 👋</p>
        </div>

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">이메일</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:bg-white transition-colors"
              onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--tiffany-mid)' }}
              onBlur={(e) => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">비밀번호</label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호를 입력해주세요"
                required
                className="w-full px-4 py-3 pr-11 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:bg-white transition-colors"
                onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--tiffany-mid)' }}
                onBlur={(e) => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.boxShadow = 'none' }}
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-500 px-1">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl text-sm font-semibold text-white mt-2 transition-opacity disabled:opacity-60"
            style={{ background: 'var(--tiffany)' }}
          >
            {loading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        {/* 구분선 */}
        <div className="flex items-center gap-3 my-6">
          <div className="flex-1 h-px bg-gray-100" />
          <span className="text-xs text-gray-300">또는</span>
          <div className="flex-1 h-px bg-gray-100" />
        </div>

        {/* 카카오 로그인 (비활성, 추후 추가) */}
        <button
          disabled
          className="w-full py-3.5 rounded-xl text-sm font-medium text-gray-400 border border-gray-100 bg-gray-50 flex items-center justify-center gap-2 cursor-not-allowed"
        >
          <span>💬</span>
          카카오 로그인 (준비 중)
        </button>
      </div>

      {/* 회원가입 링크 */}
      <div className="flex items-center justify-center gap-1.5 pt-8">
        <span className="text-sm text-gray-400">처음이신가요?</span>
        <button
          onClick={() => { setScreen('signup-role'); clearError() }}
          className="text-sm font-semibold"
          style={{ color: 'var(--tiffany)' }}
        >
          회원가입
        </button>
      </div>
    </div>
  )
}

function translateError(msg: string): string {
  if (msg.includes('Invalid login credentials')) return '이메일 또는 비밀번호가 올바르지 않아요.'
  if (msg.includes('Email not confirmed')) return '이메일 인증이 필요해요. 받은 메일함을 확인해주세요.'
  if (msg.includes('User already registered')) return '이미 가입된 이메일이에요.'
  if (msg.includes('Password should be')) return '비밀번호는 6자 이상이어야 해요.'
  if (msg.includes('Unable to validate email')) return '올바른 이메일 주소를 입력해주세요.'
  return msg
}
