'use client'

import { useEffect, useState } from 'react'
import { X, Lock, MapPin, Check } from 'lucide-react'
import { SEOUL_DISTRICTS } from '@/lib/community-data'
import { useLocationSettings } from '@/hooks/useLocationSettings'

interface Props {
  open: boolean
  onClose: () => void
}

export default function LocationSetupSheet({ open, onClose }: Props) {
  const { hallDistrict, interestDistricts, addInterestDistrict, removeInterestDistrict, canAddMore } = useLocationSettings()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    if (open) setTimeout(() => setMounted(true), 10)
    else setMounted(false)
  }, [open])

  if (!open) return null

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/40 transition-opacity duration-300"
        style={{ opacity: mounted ? 1 : 0 }}
        onClick={onClose}
      />
      <div
        className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl max-w-lg mx-auto transition-transform duration-300 ease-out"
        style={{ transform: mounted ? 'translateY(0)' : 'translateY(100%)' }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
          <div>
            <p className="text-base font-bold text-gray-900">관심 지역 설정</p>
            <p className="text-xs text-gray-400 mt-0.5">최대 3개까지 추가 가능</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="px-5 py-4 max-h-[65vh] overflow-y-auto">
          {/* 현재 설정된 지역 */}
          {(hallDistrict || interestDistricts.length > 0) && (
            <div className="mb-5">
              <p className="text-xs font-semibold text-gray-500 mb-2.5">설정된 지역</p>
              <div className="flex flex-wrap gap-2">
                {hallDistrict && (
                  <div
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold"
                    style={{ borderColor: 'var(--tiffany)', color: 'var(--tiffany)', background: 'var(--tiffany-light)' }}
                  >
                    <Lock className="w-3 h-3" />
                    {hallDistrict}
                    <span className="text-[10px] opacity-70">웨딩홀</span>
                  </div>
                )}
                {interestDistricts.map(d => (
                  <button
                    key={d}
                    onClick={() => removeInterestDistrict(d)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 hover:bg-red-50 hover:border-red-200 hover:text-red-500 transition-colors"
                  >
                    <MapPin className="w-3 h-3" />
                    {d}
                    <X className="w-3 h-3" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 지역 추가 그리드 */}
          <div className="mb-2">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs font-semibold text-gray-500">서울 지역 선택</p>
              <span className="text-xs text-gray-400">
                <span style={{ color: 'var(--tiffany)' }} className="font-semibold">{interestDistricts.length}</span>/3
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {SEOUL_DISTRICTS.map(d => {
                const isHall = d === hallDistrict
                const isAdded = interestDistricts.includes(d)
                const disabled = !isAdded && !canAddMore && !isHall
                return (
                  <button
                    key={d}
                    onClick={() => { if (!isHall && !disabled) isAdded ? removeInterestDistrict(d) : addInterestDistrict(d) }}
                    disabled={disabled || isHall}
                    className="relative py-2.5 rounded-xl text-xs font-medium transition-all"
                    style={
                      isHall
                        ? { background: 'var(--tiffany-light)', color: 'var(--tiffany)', border: '1.5px solid var(--tiffany)' }
                        : isAdded
                        ? { background: 'var(--tiffany)', color: 'white' }
                        : disabled
                        ? { background: '#f9fafb', color: '#d1d5db' }
                        : { background: '#f3f4f6', color: '#374151' }
                    }
                  >
                    {isAdded && !isHall && (
                      <span className="absolute top-1 right-1">
                        <Check className="w-2.5 h-2.5 text-white" />
                      </span>
                    )}
                    {d}
                  </button>
                )
              })}
            </div>
          </div>

          {!canAddMore && (
            <p className="text-xs text-center mt-3" style={{ color: 'var(--tiffany)' }}>
              관심 지역 3개를 모두 설정했어요 🎉
            </p>
          )}
        </div>

        <div className="px-5 pb-6 pt-3">
          <button
            onClick={onClose}
            className="w-full py-3.5 rounded-2xl font-semibold text-white text-sm transition-opacity hover:opacity-90"
            style={{ background: 'var(--tiffany)' }}
          >
            완료
          </button>
        </div>
      </div>
    </>
  )
}
