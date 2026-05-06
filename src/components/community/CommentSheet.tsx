'use client'

import { useEffect, useRef, useState } from 'react'
import { X, Heart, Send, MapPin, MoreHorizontal } from 'lucide-react'
import { CATEGORY_META, formatDistrict } from '@/lib/community-data'
import { CommunityPost, CommunityComment, getComments, createComment, deleteComment, toggleLike } from '@/app/community/actions'
import ReportModal from './ReportModal'

interface Props {
  post: CommunityPost | null
  onClose: () => void
  onLikeToggled: (postId: string, liked: boolean) => void
  onCommentAdded: (postId: string) => void
  onCommentDeleted: (postId: string) => void
}

export default function CommentSheet({ post, onClose, onLikeToggled, onCommentAdded, onCommentDeleted }: Props) {
  const [mounted, setMounted] = useState(false)
  const [comments, setComments] = useState<CommunityComment[]>([])
  const [localLiked, setLocalLiked] = useState(false)
  const [localLikes, setLocalLikes] = useState(0)
  const [input, setInput] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [menuCommentId, setMenuCommentId] = useState<string | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (post) {
      setLocalLiked(post.isLiked)
      setLocalLikes(post.likes)
      setComments([])
      getComments(post.id).then(setComments)
      setTimeout(() => setMounted(true), 10)
    } else {
      setMounted(false)
      setInput('')
    }
  }, [post])

  if (!post) return null

  const meta = CATEGORY_META[post.category]

  const handleLike = async () => {
    const wasLiked = localLiked
    setLocalLiked(!wasLiked)
    setLocalLikes(n => wasLiked ? n - 1 : n + 1)
    const result = await toggleLike(post.id)
    if (result.error) {
      setLocalLiked(wasLiked)
      setLocalLikes(n => wasLiked ? n + 1 : n - 1)
    } else {
      onLikeToggled(post.id, !wasLiked)
    }
  }

  const submitComment = async () => {
    const text = input.trim()
    if (!text || submitting) return
    setSubmitting(true)
    setInput('')
    const result = await createComment(post.id, text)
    if (result.comment) {
      setComments(prev => [...prev, result.comment!])
      onCommentAdded(post.id)
    } else {
      setInput(text)
    }
    setSubmitting(false)
  }

  const handleDeleteComment = async (commentId: string) => {
    setComments(prev => prev.filter(c => c.id !== commentId))
    await deleteComment(commentId)
    onCommentDeleted(post.id)
  }

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/40 transition-opacity duration-300"
        style={{ opacity: mounted ? 1 : 0 }}
        onClick={onClose}
      />
      <div
        className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl max-w-lg mx-auto transition-transform duration-300 ease-out flex flex-col"
        style={{ transform: mounted ? 'translateY(0)' : 'translateY(100%)', maxHeight: '88vh' }}
      >
        {/* Handle + header */}
        <div className="flex-shrink-0">
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 rounded-full bg-gray-200" />
          </div>
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
            <p className="text-sm font-bold text-gray-900">게시글</p>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100">
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">
          {/* Post content */}
          <div className="px-5 pt-4 pb-3">
            {/* Author */}
            <div className="flex items-center gap-2 mb-3">
              <img src={post.author.avatar} alt={post.author.name} className="w-9 h-9 rounded-full bg-gray-100 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-gray-800">{post.author.name}</span>
                  {post.author.badge && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0" style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}>
                      {post.author.badge}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  {post.district && (
                    <>
                      <MapPin className="w-2.5 h-2.5 text-gray-400" />
                      <span className="text-[10px] text-gray-400">{formatDistrict(post.district)}</span>
                      <span className="text-[10px] text-gray-300">·</span>
                    </>
                  )}
                  <span className="text-[10px] text-gray-400">{post.timeAgo}</span>
                </div>
              </div>
              <span className="text-[10px] font-semibold px-2 py-1 rounded-full flex-shrink-0" style={{ background: meta.color + '18', color: meta.color }}>
                {meta.emoji} {post.category}
              </span>
            </div>

            <p className="text-sm font-bold text-gray-900 mb-2 leading-snug">{post.title}</p>
            <p className="text-sm text-gray-600 leading-relaxed mb-3">{post.content}</p>

            {/* Photos */}
            {post.photos.length > 0 && (
              <div className={`mb-3 grid gap-1.5 ${post.photos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {post.photos.map((url, i) => (
                  <img key={i} src={url} alt="" className="w-full rounded-xl object-cover" style={{ height: post.photos.length === 1 ? '200px' : '130px' }} />
                ))}
              </div>
            )}

            {/* Like row */}
            <div className="flex items-center gap-4 pt-2.5 border-t border-gray-50">
              <button
                onClick={handleLike}
                className="flex items-center gap-1.5 transition-all active:scale-110"
              >
                <Heart className="w-4 h-4" style={{ color: localLiked ? '#FF6B9D' : '#d1d5db' }} fill={localLiked ? '#FF6B9D' : 'none'} />
                <span className="text-xs font-medium" style={{ color: localLiked ? '#FF6B9D' : '#9ca3af' }}>{localLikes}</span>
              </button>
              <span className="text-xs text-gray-400">댓글 {comments.length}개</span>
            </div>
          </div>

          {/* Comments */}
          <div className="border-t border-gray-100 px-5 pt-3 pb-4 space-y-4">
            {comments.length === 0 ? (
              <p className="text-xs text-center text-gray-400 py-6">첫 댓글을 남겨보세요!</p>
            ) : (
              comments.map(c => (
                <div key={c.id} className="flex items-start gap-2.5">
                  <img src={c.author.avatar} alt={c.author.name} className="w-8 h-8 rounded-full bg-gray-100 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-gray-800">{c.author.name}</span>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-gray-400">{c.timeAgo}</span>
                        <div className="relative">
                          <button
                            onClick={() => setMenuCommentId(menuCommentId === c.id ? null : c.id)}
                            className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-gray-100"
                          >
                            <MoreHorizontal className="w-3.5 h-3.5 text-gray-400" />
                          </button>
                          {menuCommentId === c.id && (
                            <div className="absolute right-0 top-7 z-10 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
                              {c.isOwner ? (
                                <button
                                  onClick={() => { setMenuCommentId(null); handleDeleteComment(c.id) }}
                                  className="flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-red-500 hover:bg-red-50 whitespace-nowrap w-full text-left"
                                >
                                  🗑️ 삭제하기
                                </button>
                              ) : (
                                <button
                                  onClick={() => { setMenuCommentId(null); setReportTarget(c.author.name); setReportOpen(true) }}
                                  className="flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-red-500 hover:bg-red-50 whitespace-nowrap w-full text-left"
                                >
                                  🚩 신고하기
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-gray-700 leading-relaxed">{c.content}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Comment input */}
        <div className="flex-shrink-0 border-t border-gray-100 px-4 py-3 flex items-center gap-2 bg-white">
          <div className="flex-1 bg-gray-100 rounded-full px-4 py-2.5">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); submitComment() } }}
              placeholder="댓글을 입력하세요"
              className="w-full bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none"
            />
          </div>
          <button
            onClick={submitComment}
            disabled={!input.trim() || submitting}
            className="w-9 h-9 flex items-center justify-center rounded-full transition-colors flex-shrink-0 disabled:opacity-50"
            style={{ background: input.trim() ? 'var(--tiffany)' : '#e5e7eb' }}
          >
            <Send className="w-4 h-4" style={{ color: input.trim() ? 'white' : '#9ca3af' }} />
          </button>
        </div>
      </div>

      <ReportModal
        open={reportOpen}
        title={`'${reportTarget}'님의 댓글을 신고하시겠어요?`}
        onClose={() => setReportOpen(false)}
      />
    </>
  )
}
