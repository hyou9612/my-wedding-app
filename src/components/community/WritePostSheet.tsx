'use client'

import { useEffect, useRef, useState } from 'react'
import { X, ImagePlus, XCircle } from 'lucide-react'
import { POST_CATEGORIES, SEOUL_DISTRICTS, OTHER_REGIONS, PostCategory, CATEGORY_META } from '@/lib/community-data'

interface NewPost {
  title: string
  content: string
  category: PostCategory
  district: string | null
  photos: string[]
}

interface Props {
  open: boolean
  onClose: () => void
  onSubmit: (post: NewPost) => void
}

type RegionTab = 'seoul' | 'other'

export default function WritePostSheet({ open, onClose, onSubmit }: Props) {
  const [category, setCategory] = useState<PostCategory>('자유수다')
  const [district, setDistrict] = useState<string | null>(null)
  const [regionTab, setRegionTab] = useState<RegionTab>('seoul')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [previews, setPreviews] = useState<string[]>([])
  const [mounted, setMounted] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) setTimeout(() => setMounted(true), 10)
    else {
      setMounted(false)
      setTitle('')
      setContent('')
      setPreviews([])
      setCategory('자유수다')
      setDistrict(null)
      setRegionTab('seoul')
    }
  }, [open])

  const handlePhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    const remaining = 5 - previews.length
    const urls = files.slice(0, remaining).map(f => URL.createObjectURL(f))
    setPreviews(prev => [...prev, ...urls])
  }

  const removePhoto = (i: number) => {
    setPreviews(prev => prev.filter((_, idx) => idx !== i))
  }

  const selectDistrict = (d: string) => {
    setDistrict(prev => (prev === d ? null : d))
  }

  const submit = () => {
    if (!title.trim() || !content.trim()) return
    onSubmit({ title: title.trim(), content: content.trim(), category, district, photos: previews })
    onClose()
  }

  const canSubmit = title.trim().length > 0 && content.trim().length > 0

  if (!open) return null

  const currentList = regionTab === 'seoul' ? SEOUL_DISTRICTS : OTHER_REGIONS

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/40 transition-opacity duration-300"
        style={{ opacity: mounted ? 1 : 0 }}
        onClick={onClose}
      />
      <div
        className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl max-w-lg mx-auto transition-transform duration-300 ease-out"
        style={{ transform: mounted ? 'translateY(0)' : 'translateY(100%)', maxHeight: '92vh' }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 flex-shrink-0">
          <p className="text-base font-bold text-gray-900">글 작성</p>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 space-y-4" style={{ maxHeight: 'calc(92vh - 130px)' }}>

          {/* Category */}
          <div>
            <label className="text-xs font-semibold text-gray-500 block mb-2">카테고리 *</label>
            <div className="flex flex-wrap gap-2">
              {POST_CATEGORIES.map(cat => {
                const m = CATEGORY_META[cat]
                const active = category === cat
                return (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                    style={active ? { background: m.color, color: 'white' } : { background: m.color + '15', color: m.color }}
                  >
                    {m.emoji} {cat}
                  </button>
                )
              })}
            </div>
          </div>

          {/* District tag */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <label className="text-xs font-semibold text-gray-500">지역 태그</label>
              <span className="text-[10px] text-gray-400">선택사항 · 선택하지 않으면 전체 공개</span>
            </div>

            {/* Selected display + clear */}
            <div className="flex items-center gap-2 mb-2.5">
              {district ? (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold" style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)', borderColor: 'var(--tiffany)' }}>
                  {district}
                  <button onClick={() => setDistrict(null)} className="ml-0.5 opacity-70 hover:opacity-100">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-gray-400 px-1">선택 없음 (전체 공개)</span>
              )}
            </div>

            {/* 서울 / 그 외 tab */}
            <div className="flex gap-0 mb-3 bg-gray-100 rounded-xl p-0.5">
              <button
                onClick={() => setRegionTab('seoul')}
                className="flex-1 py-2 rounded-[10px] text-xs font-semibold transition-all"
                style={regionTab === 'seoul' ? { background: 'white', color: '#1f2937', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' } : { color: '#6b7280' }}
              >
                서울 (구 단위)
              </button>
              <button
                onClick={() => setRegionTab('other')}
                className="flex-1 py-2 rounded-[10px] text-xs font-semibold transition-all"
                style={regionTab === 'other' ? { background: 'white', color: '#1f2937', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' } : { color: '#6b7280' }}
              >
                그 외 지역
              </button>
            </div>

            {/* Region buttons */}
            <div className="flex flex-wrap gap-1.5">
              {currentList.map(d => {
                const active = district === d
                return (
                  <button
                    key={d}
                    onClick={() => selectDistrict(d)}
                    className="px-3 py-1.5 rounded-full text-xs font-medium transition-all border"
                    style={
                      active
                        ? { background: 'var(--tiffany)', color: 'white', borderColor: 'var(--tiffany)' }
                        : { background: '#f9fafb', color: '#374151', borderColor: '#e5e7eb' }
                    }
                  >
                    {d}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="text-xs font-semibold text-gray-500 block mb-1.5">제목 *</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="제목을 입력하세요"
              maxLength={60}
              className="w-full bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-300 outline-none border border-gray-100 focus:border-gray-300 transition-colors"
            />
          </div>

          {/* Content */}
          <div>
            <label className="text-xs font-semibold text-gray-500 block mb-1.5">내용 *</label>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="내용을 입력하세요"
              rows={4}
              maxLength={1000}
              className="w-full bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-300 outline-none border border-gray-100 focus:border-gray-300 transition-colors resize-none"
            />
            <p className="text-right text-[11px] text-gray-300 mt-1">{content.length}/1000</p>
          </div>

          {/* Photos */}
          <div>
            <label className="text-xs font-semibold text-gray-500 block mb-1.5">
              사진 첨부 <span className="font-normal text-gray-400">({previews.length}/5)</span>
            </label>
            <div className="flex gap-2 flex-wrap">
              {previews.map((url, i) => (
                <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => removePhoto(i)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/50 flex items-center justify-center"
                  >
                    <XCircle className="w-4 h-4 text-white" />
                  </button>
                </div>
              ))}
              {previews.length < 5 && (
                <button
                  onClick={() => fileRef.current?.click()}
                  className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-1 text-gray-400 hover:border-gray-300 transition-colors flex-shrink-0"
                >
                  <ImagePlus className="w-5 h-5" />
                  <span className="text-[10px]">추가</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="px-5 pb-6 pt-3 border-t border-gray-50">
          <button
            onClick={submit}
            disabled={!canSubmit}
            className="w-full py-4 rounded-2xl font-semibold text-sm transition-all"
            style={{ background: canSubmit ? 'var(--tiffany)' : '#e5e7eb', color: canSubmit ? 'white' : '#9ca3af' }}
          >
            게시하기
          </button>
        </div>

        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handlePhotos} />
      </div>
    </>
  )
}
