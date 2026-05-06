'use client'

import { useState, useRef } from 'react'
import { ArrowLeft, Upload, FileText, Image, CheckCircle2, Users, ChevronRight, RotateCcw } from 'lucide-react'
import { WEDDING_HALLS, WeddingHall, matchHall } from '@/lib/community-data'
import { saveHallDistrict } from '@/hooks/useLocationSettings'
import ChatRoom from './ChatRoom'

type View = 'entry' | 'browse' | 'analyzing' | 'recognized' | 'error' | 'chat'

export default function WeddingHallChat() {
  const [view, setView] = useState<View>('entry')
  const [assignedHall, setAssignedHall] = useState<WeddingHall | null>(null)
  const [recognizedHall, setRecognizedHall] = useState<WeddingHall | null>(null)
  const [uploadedFile, setUploadedFile] = useState<{ name: string; isPdf: boolean } | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''

    setUploadedFile({ name: file.name, isPdf: file.type === 'application/pdf' })
    setView('analyzing')

    try {
      const form = new FormData()
      form.append('file', file)

      const res = await fetch('/api/recognize-hall', { method: 'POST', body: form })
      const data = (await res.json()) as { hallName?: string | null; error?: string }

      if (!res.ok || data.error) {
        throw new Error(data.error ?? 'Recognition failed')
      }

      const hall = matchHall(data.hallName ?? null)
      setRecognizedHall(hall)
      setView('recognized')
    } catch (err) {
      // API 키 미설정 시 랜덤 배정으로 폴백 (개발용 임시)
      console.warn('[recognize-hall] fallback to mock:', err)
      await new Promise(r => setTimeout(r, 800))
      const hall = WEDDING_HALLS[Math.floor(Math.random() * WEDDING_HALLS.length)]
      setRecognizedHall(hall)
      setView('recognized')
    }
  }

  const enterChat = (hall: WeddingHall) => {
    setAssignedHall(hall)
    if (hall.district) saveHallDistrict(hall.district)
    setView('chat')
  }

  if (view === 'chat' && assignedHall) {
    return (
      <ChatRoom
        hall={assignedHall}
        onBack={() => setView('entry')}
      />
    )
  }

  if (view === 'browse') {
    return (
      <div className="flex flex-col h-full">
        {/* Browse header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 flex-shrink-0">
          <button
            onClick={() => setView('entry')}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-700" />
          </button>
          <p className="text-sm font-bold text-gray-900">웨딩홀 채팅방 목록</p>
        </div>

        {/* Hall list */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {assignedHall && (
            <p className="text-xs text-gray-400 mb-3">
              * 입장한 채팅방({assignedHall.name})으로만 메시지 전송이 가능합니다
            </p>
          )}
          {WEDDING_HALLS.map(hall => (
            <button
              key={hall.id}
              onClick={() => {
                if (assignedHall?.id === hall.id) {
                  setView('chat')
                } else if (!assignedHall) {
                  setRecognizedHall(hall)
                  setView('recognized')
                }
              }}
              className="w-full flex items-center gap-3 p-3.5 bg-white rounded-2xl border border-gray-100 hover:border-gray-200 active:scale-[0.99] transition-all text-left"
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                style={{ background: hall.accent + '18' }}
              >
                {hall.emoji}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <p className="text-sm font-bold text-gray-900 truncate">{hall.name}</p>
                  {assignedHall?.id === hall.id && (
                    <span
                      className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0"
                      style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
                    >
                      참여 중
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 mb-1">
                  <Users className="w-3 h-3 text-gray-400" />
                  <span className="text-[11px] text-gray-400">{hall.members.toLocaleString()}명</span>
                </div>
                <p className="text-xs text-gray-500 truncate">{hall.preview}</p>
              </div>
              <div className="flex flex-col items-end gap-1 flex-shrink-0">
                <span className="text-[10px] text-gray-400">{hall.previewTime}</span>
                <ChevronRight className="w-4 h-4 text-gray-300" />
              </div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (view === 'analyzing') {
    return (
      <div className="flex flex-col items-center justify-center h-full px-8 text-center">
        {/* Uploaded file badge */}
        {uploadedFile && (
          <div className="flex items-center gap-2 bg-white border border-gray-100 rounded-xl px-3.5 py-2.5 mb-6 shadow-sm">
            {uploadedFile.isPdf ? (
              <FileText className="w-4 h-4 flex-shrink-0" style={{ color: '#E8557A' }} />
            ) : (
              <Image className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--tiffany)' }} />
            )}
            <span className="text-xs font-medium text-gray-700 truncate max-w-[180px]">
              {uploadedFile.name}
            </span>
            <span
              className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0"
              style={
                uploadedFile.isPdf
                  ? { background: '#FDEEF3', color: '#E8557A' }
                  : { background: 'var(--tiffany-light)', color: 'var(--tiffany)' }
              }
            >
              {uploadedFile.isPdf ? 'PDF' : '이미지'}
            </span>
          </div>
        )}

        {/* Shimmer card */}
        <div className="w-full max-w-xs mb-8">
          <div className="bg-white rounded-2xl p-5 shadow-sm overflow-hidden relative">
            <div className="h-4 bg-gray-200 rounded-full w-3/4 mb-3 animate-pulse" />
            <div className="h-3 bg-gray-100 rounded-full w-full mb-2 animate-pulse" />
            <div className="h-3 bg-gray-100 rounded-full w-4/5 mb-4 animate-pulse" />
            <div className="h-px bg-gray-100 mb-4" />
            <div className="flex justify-between">
              <div className="h-3 bg-gray-100 rounded-full w-1/3 animate-pulse" />
              <div className="h-3 bg-gray-100 rounded-full w-1/4 animate-pulse" />
            </div>
            {/* Shimmer sweep */}
            <div
              className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite]"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)',
              }}
            />
          </div>
        </div>

        {/* Spinner */}
        <div
          className="w-14 h-14 rounded-full border-4 border-t-transparent animate-spin mb-5"
          style={{ borderColor: 'var(--tiffany-mid)', borderTopColor: 'var(--tiffany)' }}
        />
        <p className="text-base font-bold text-gray-900 mb-1.5">AI가 계약서를 분석하고 있어요</p>
        <p className="text-sm text-gray-400">웨딩홀 정보를 인식하는 중입니다...</p>
      </div>
    )
  }

  if (view === 'error') {
    return (
      <div className="flex flex-col items-center justify-center h-full px-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center text-3xl mb-5">
          ⚠️
        </div>
        <p className="text-base font-bold text-gray-900 mb-1.5">인식에 실패했어요</p>
        <p className="text-sm text-gray-400 mb-2">
          {errorMsg === 'Recognition failed'
            ? 'AI가 계약서를 인식하지 못했어요'
            : errorMsg}
        </p>
        <p className="text-xs text-gray-300 mb-8">
          계약서 이미지가 선명한지 확인하고 다시 시도해보세요
        </p>
        <button
          onClick={() => setView('entry')}
          className="w-full max-w-xs py-3.5 rounded-2xl font-semibold text-white text-sm transition-opacity hover:opacity-90"
          style={{ background: 'var(--tiffany)' }}
        >
          다시 업로드하기
        </button>
      </div>
    )
  }

  if (view === 'recognized' && recognizedHall) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-6 text-center">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mb-5"
          style={{ background: recognizedHall.accent + '20' }}
        >
          {recognizedHall.emoji}
        </div>

        <div className="flex items-center gap-2 mb-2">
          <CheckCircle2 className="w-5 h-5" style={{ color: 'var(--tiffany)' }} />
          <p className="text-base font-bold text-gray-900">웨딩홀 확인 완료!</p>
        </div>

        <p className="text-sm text-gray-500 mb-6">계약서에서 아래 웨딩홀을 인식했어요</p>

        <div className="w-full max-w-xs bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6 text-left">
          <p className="text-base font-bold text-gray-900 mb-1">{recognizedHall.name}</p>
          <p className="text-xs text-gray-400 mb-3">{recognizedHall.location}</p>
          <div className="flex items-center gap-1.5 pt-3 border-t border-gray-50">
            <Users className="w-3.5 h-3.5 text-gray-400" />
            <span className="text-xs text-gray-500">현재 {recognizedHall.members.toLocaleString()}명 참여 중</span>
          </div>
        </div>

        <p className="text-xs text-gray-400 mb-5">
          입장 후 다른 채팅방으로 이동할 수 없어요
          <br />
          <span className="font-medium" style={{ color: 'var(--tiffany)' }}>1인 1채팅방</span>만 참여 가능합니다
        </p>

        <button
          onClick={() => enterChat(recognizedHall)}
          className="w-full max-w-xs py-3.5 rounded-2xl font-semibold text-white text-sm mb-3 transition-opacity hover:opacity-90 active:opacity-80"
          style={{ background: 'var(--tiffany)' }}
        >
          이 채팅방 입장하기
        </button>
        <button
          onClick={() => setView('entry')}
          className="w-full max-w-xs py-3.5 rounded-2xl font-semibold text-gray-500 text-sm bg-gray-100 transition-opacity hover:opacity-90"
        >
          취소
        </button>
      </div>
    )
  }

  /* Default: entry view */
  return (
    <div className="flex flex-col h-full">
      {assignedHall ? (
        /* Already assigned — go to chat directly */
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center text-4xl mb-5"
            style={{ background: assignedHall.accent + '20' }}
          >
            {assignedHall.emoji}
          </div>
          <p className="text-base font-bold text-gray-900 mb-1">{assignedHall.name}</p>
          <p className="text-xs text-gray-400 mb-6">참여 중인 웨딩홀 채팅방</p>

          <button
            onClick={() => setView('chat')}
            className="w-full max-w-xs py-3.5 rounded-2xl font-semibold text-white text-sm mb-3 transition-opacity hover:opacity-90"
            style={{ background: 'var(--tiffany)' }}
          >
            채팅방 입장하기
          </button>
          <button
            onClick={() => setView('browse')}
            className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
          >
            다른 채팅방 둘러보기
          </button>
        </div>
      ) : (
        /* Upload CTA */
        <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
          {/* Illustration */}
          <div className="relative mb-8">
            <div
              className="w-24 h-24 rounded-3xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, var(--tiffany-light), var(--tiffany-mid))' }}
            >
              <Upload className="w-10 h-10" style={{ color: 'var(--tiffany)' }} />
            </div>
            <div
              className="absolute -top-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center text-base shadow"
              style={{ background: 'var(--gold-light)', border: '2px solid white' }}
            >
              ✨
            </div>
          </div>

          <h3 className="text-lg font-bold text-gray-900 mb-2">웨딩홀 채팅방</h3>
          <p className="text-sm text-gray-500 leading-relaxed mb-1">
            계약서를 업로드하면
          </p>
          <p className="text-sm text-gray-500 leading-relaxed mb-6">
            <span className="font-semibold" style={{ color: 'var(--tiffany)' }}>AI가 웨딩홀을 자동 인식</span>하여
            <br />전용 채팅방에 배정해드려요
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap gap-2 justify-center mb-6">
            {['AI 자동 배정', '실시간 채팅', '1인 1채팅방', '예비부부 전용'].map(f => (
              <span
                key={f}
                className="text-xs font-medium px-3 py-1.5 rounded-full"
                style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
              >
                {f}
              </span>
            ))}
          </div>

          {/* Format hint */}
          <div className="flex items-center gap-3 mb-6">
            <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-100 rounded-xl px-3 py-2">
              <FileText className="w-3.5 h-3.5" style={{ color: '#E8557A' }} />
              <span className="text-xs font-medium text-gray-600">PDF</span>
            </div>
            <span className="text-gray-300 text-sm">또는</span>
            <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-100 rounded-xl px-3 py-2">
              <Image className="w-3.5 h-3.5" style={{ color: 'var(--tiffany)' }} />
              <span className="text-xs font-medium text-gray-600">JPG · PNG</span>
            </div>
          </div>

          <button
            onClick={handleFileSelect}
            className="w-full max-w-xs py-4 rounded-2xl font-semibold text-white text-sm mb-4 transition-opacity hover:opacity-90 active:opacity-80 flex items-center justify-center gap-2"
            style={{ background: 'linear-gradient(135deg, var(--tiffany), #08A09C)' }}
          >
            <Upload className="w-4 h-4" />
            계약서 업로드하기
          </button>

          <button
            onClick={() => setView('browse')}
            className="text-sm font-medium flex items-center gap-1"
            style={{ color: 'var(--tiffany)' }}
          >
            채팅방 미리 둘러보기
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Reset button (dev helper visible as small link) */}
      {assignedHall && (
        <div className="pb-4 flex justify-center">
          <button
            onClick={() => { setAssignedHall(null); setView('entry') }}
            className="text-xs text-gray-300 flex items-center gap-1 hover:text-gray-400"
          >
            <RotateCcw className="w-3 h-3" /> 채팅방 초기화
          </button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  )
}
