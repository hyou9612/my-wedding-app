'use client'

import { useEffect, useState } from 'react'
import { X, MapPin, Heart, MessageCircle } from 'lucide-react'
import { CATEGORY_META, formatDistrict } from '@/lib/community-data'
import { CommunityPost } from '@/app/community/actions'

interface AuthorInfo {
  id: string
  name: string
  avatar: string
  badge?: string | null
  district?: string
}

interface Props {
  author: AuthorInfo | null
  posts: CommunityPost[]
  onClose: () => void
}

export default function AuthorProfileSheet({ author, posts, onClose }: Props) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    if (author) setTimeout(() => setMounted(true), 10)
    else setMounted(false)
  }, [author])

  if (!author) return null

  const authorPosts = posts.filter(p => p.author.id === author.id).slice(0, 3)
  const totalLikes = posts
    .filter(p => p.author.id === author.id)
    .reduce((sum, p) => sum + p.likes, 0)
  const totalPostCount = posts.filter(p => p.author.id === author.id).length

  return (
    <>
      <div
        className="fixed inset-0 z-[60] bg-black/40 transition-opacity duration-300"
        style={{ opacity: mounted ? 1 : 0 }}
        onClick={onClose}
      />
      <div
        className="fixed bottom-0 left-0 right-0 z-[70] bg-white rounded-t-3xl max-w-lg mx-auto transition-transform duration-300 ease-out flex flex-col"
        style={{ transform: mounted ? 'translateY(0)' : 'translateY(100%)', maxHeight: '75vh' }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>

        {/* Close button */}
        <div className="flex justify-end px-4 pb-1 flex-shrink-0">
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-8">
          {/* Profile header */}
          <div className="flex flex-col items-center pb-5 border-b border-gray-100">
            <img
              src={author.avatar}
              alt={author.name}
              className="w-16 h-16 rounded-full bg-gray-100 mb-3"
            />
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-gray-900">{author.name}</span>
              {author.badge && (
                <span
                  className="text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
                >
                  {author.badge}
                </span>
              )}
            </div>
            {author.district && (
              <div className="flex items-center gap-1 mt-1.5">
                <MapPin className="w-3 h-3 text-gray-400" />
                <span className="text-xs text-gray-400">{formatDistrict(author.district)}</span>
              </div>
            )}

            {/* Stats */}
            <div className="flex items-center gap-6 mt-4">
              <div className="flex flex-col items-center">
                <span className="text-base font-bold text-gray-900">{totalPostCount}</span>
                <span className="text-[11px] text-gray-400 mt-0.5">게시글</span>
              </div>
              <div className="w-px h-8 bg-gray-100" />
              <div className="flex flex-col items-center">
                <span className="text-base font-bold text-gray-900">{totalLikes}</span>
                <span className="text-[11px] text-gray-400 mt-0.5">받은 좋아요</span>
              </div>
            </div>
          </div>

          {/* Recent posts */}
          {authorPosts.length > 0 ? (
            <div className="pt-4">
              <p className="text-xs font-bold text-gray-500 mb-3">최근 게시글</p>
              <div className="space-y-3">
                {authorPosts.map(post => {
                  const meta = CATEGORY_META[post.category]
                  return (
                    <div key={post.id} className="bg-gray-50 rounded-xl p-3">
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span
                          className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                          style={{ background: meta.color + '18', color: meta.color }}
                        >
                          {meta.emoji} {post.category}
                        </span>
                        <span className="text-[10px] text-gray-400">{post.timeAgo}</span>
                      </div>
                      <p className="text-xs font-semibold text-gray-800 line-clamp-1">{post.title}</p>
                      <div className="flex items-center gap-3 mt-1.5">
                        <div className="flex items-center gap-1">
                          <Heart className="w-3 h-3 text-gray-300" />
                          <span className="text-[10px] text-gray-400">{post.likes}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MessageCircle className="w-3 h-3 text-gray-300" />
                          <span className="text-[10px] text-gray-400">{post.commentCount}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <span className="text-3xl mb-2">📝</span>
              <p className="text-sm text-gray-400">아직 작성한 게시글이 없어요</p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
