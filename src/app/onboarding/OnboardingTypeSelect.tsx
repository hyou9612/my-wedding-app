'use client'

import { useRouter } from 'next/navigation'

export default function OnboardingTypeSelect() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-white max-w-lg mx-auto flex flex-col">
      <div className="px-5 pt-14 pb-6">
        <p className="text-xs font-semibold tracking-widest uppercase text-gray-300 mb-2">시작하기</p>
        <h1 className="text-xl font-bold text-gray-800 mb-1">어떻게 이용하실 건가요?</h1>
        <p className="text-sm text-gray-400">목적에 맞는 유형을 선택해주세요</p>
      </div>

      <div className="flex-1 px-5 space-y-4">
        <button
          onClick={() => router.push('/onboarding/couple')}
          className="w-full rounded-2xl border-2 border-gray-100 p-6 text-left hover:border-gray-300 active:scale-[0.98] transition-all"
        >
          <span className="text-4xl block mb-3">💑</span>
          <p className="text-base font-bold text-gray-900 mb-1">예비부부</p>
          <p className="text-sm text-gray-500 leading-relaxed">웨딩 업체를 찾고 예약하고 싶어요</p>
          <div
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full"
            style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
          >
            예비신부 · 예비신랑 · 기혼 · 구경중
          </div>
        </button>

        <button
          onClick={() => router.push('/onboarding/vendor')}
          className="w-full rounded-2xl border-2 border-gray-100 p-6 text-left hover:border-gray-300 active:scale-[0.98] transition-all"
        >
          <span className="text-4xl block mb-3">💼</span>
          <p className="text-base font-bold text-gray-900 mb-1">웨딩 업체 · 프리랜서</p>
          <p className="text-sm text-gray-500 leading-relaxed">예비부부에게 웨딩 서비스를 제공해요</p>
          <div
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full"
            style={{ background: '#F3F4F6', color: '#6B7280' }}
          >
            헤어 · 스냅 · 부케 · 영상 외
          </div>
        </button>
      </div>

      <div className="h-20" />
    </div>
  )
}
