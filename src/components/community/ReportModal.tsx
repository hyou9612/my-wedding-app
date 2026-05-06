'use client'

import { useState } from 'react'
import { X, Flag, CheckCircle2 } from 'lucide-react'

const REASONS = ['스팸/광고', '욕설/비하', '음란물', '개인정보 침해', '허위 정보', '기타']

interface Props {
  open: boolean
  title?: string
  onClose: () => void
}

export default function ReportModal({ open, title = '신고 사유를 선택해주세요', onClose }: Props) {
  const [selected, setSelected] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const submit = () => {
    if (!selected) return
    setDone(true)
    setTimeout(() => {
      setDone(false)
      setSelected(null)
      onClose()
    }, 1800)
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center"
      style={{ background: 'rgba(0,0,0,0.5)' }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-t-3xl w-full max-w-lg pb-safe"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>

        {done ? (
          <div className="flex flex-col items-center py-10 px-5">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center mb-4"
              style={{ background: 'var(--tiffany-light)' }}
            >
              <CheckCircle2 className="w-7 h-7" style={{ color: 'var(--tiffany)' }} />
            </div>
            <p className="text-base font-bold text-gray-900 mb-1.5">신고가 접수되었어요</p>
            <p className="text-sm text-gray-400 text-center leading-relaxed">
              검토 후 적절한 조치를 취할게요.<br />소중한 신고 감사합니다.
            </p>
          </div>
        ) : (
          <div className="px-5 py-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Flag className="w-4 h-4 text-red-400" />
                <p className="text-sm font-bold text-gray-900">{title}</p>
              </div>
              <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-100">
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            <div className="space-y-2 mb-5">
              {REASONS.map(r => (
                <button
                  key={r}
                  onClick={() => setSelected(r)}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm text-left transition-colors"
                  style={
                    selected === r
                      ? { borderColor: '#EF4444', background: '#FFF5F5', color: '#EF4444' }
                      : { borderColor: '#f3f4f6', background: '#f9fafb', color: '#374151' }
                  }
                >
                  {r}
                  {selected === r && <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-red-400" />}
                </button>
              ))}
            </div>

            <button
              onClick={submit}
              disabled={!selected}
              className="w-full py-3.5 rounded-2xl font-semibold text-sm mb-2 transition-all"
              style={{ background: selected ? '#EF4444' : '#e5e7eb', color: selected ? 'white' : '#9ca3af' }}
            >
              신고하기
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
