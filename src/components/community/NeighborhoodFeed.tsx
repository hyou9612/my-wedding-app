'use client'

import { useState, useEffect, useCallback } from 'react'
import { MapPin, Heart, MessageCircle, Plus, Settings2, Bookmark, MoreHorizontal, Flame } from 'lucide-react'
import { POST_CATEGORIES, CATEGORY_META, PostCategory, formatDistrict } from '@/lib/community-data'
import { getPosts, createPost, deletePost, toggleLike, CommunityPost } from '@/app/community/actions'
import { useLocationSettings } from '@/hooks/useLocationSettings'
import LocationSetupSheet from './LocationSetupSheet'
import WritePostSheet from './WritePostSheet'
import CommentSheet from './CommentSheet'
import AuthorProfileSheet from './AuthorProfileSheet'
import ReportModal from './ReportModal'

const POPULAR_THRESHOLD = 30

export default function NeighborhoodFeed() {
  const loc = useLocationSettings()
  const myDistricts = new Set(
    [loc.hallDistrict, ...loc.interestDistricts].filter(Boolean) as string[]
  )

  const [activeDistrict, setActiveDistrict] = useState<string | null>(null)
  const [activeCategory, setActiveCategory] = useState<PostCategory | null>(null)
  const [posts, setPosts] = useState<CommunityPost[]>([])
  const [loading, setLoading] = useState(true)
  const [savedPosts, setSavedPosts] = useState<Set<string>>(new Set())
  const [locationSheetOpen, setLocationSheetOpen] = useState(false)
  const [writeSheetOpen, setWriteSheetOpen] = useState(false)
  const [commentPost, setCommentPost] = useState<CommunityPost | null>(null)
  const [profileAuthor, setProfileAuthor] = useState<{ id: string; name: string; avatar: string; badge?: string | null; district?: string } | null>(null)
  const [reportPostId, setReportPostId] = useState<string | null>(null)

  const loadPosts = useCallback(async () => {
    setLoading(true)
    const data = await getPosts(
      activeDistrict || activeCategory
        ? { district: activeDistrict ?? undefined, category: activeCategory ?? undefined }
        : undefined
    )
    setPosts(data)
    setLoading(false)
  }, [activeDistrict, activeCategory])

  useEffect(() => { loadPosts() }, [loadPosts])

  // When district filter is active, exclude posts with no district tag
  const filtered = activeDistrict
    ? posts.filter(p => p.district === activeDistrict)
    : posts

  const sorted = [
    ...filtered.filter(p => p.likes >= POPULAR_THRESHOLD).sort((a, b) => b.likes - a.likes),
    ...filtered.filter(p => p.likes < POPULAR_THRESHOLD),
  ]
  const popularCount = filtered.filter(p => p.likes >= POPULAR_THRESHOLD).length

  const handleToggleLike = async (id: string) => {
    const post = posts.find(p => p.id === id)
    if (!post) return
    const wasLiked = post.isLiked
    setPosts(ps => ps.map(p => p.id === id
      ? { ...p, isLiked: !wasLiked, likes: wasLiked ? p.likes - 1 : p.likes + 1 }
      : p
    ))
    const result = await toggleLike(id)
    if (result.error) {
      setPosts(ps => ps.map(p => p.id === id
        ? { ...p, isLiked: wasLiked, likes: wasLiked ? p.likes + 1 : p.likes - 1 }
        : p
      ))
    }
  }

  const handleNewPost = async (data: { title: string; content: string; category: PostCategory; district: string | null; photos: string[] }) => {
    const result = await createPost(data)
    if (result.post) {
      setPosts(prev => [result.post!, ...prev])
      setActiveDistrict(null)
      setActiveCategory(null)
    }
  }

  const handleDeletePost = async (id: string) => {
    setPosts(prev => prev.filter(p => p.id !== id))
    await deletePost(id)
  }

  const toggleSave = (id: string) => {
    setSavedPosts(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  return (
    <div className="flex flex-col h-full">
      {/* ── 지역 바 ─────────────────────────────────────────────── */}
      <div className="px-4 pt-3 pb-2 flex-shrink-0">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-0.5">
          <button
            onClick={() => setActiveDistrict(null)}
            className="flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all"
            style={
              activeDistrict === null
                ? { background: 'var(--tiffany)', color: 'white' }
                : { background: '#f3f4f6', color: '#6b7280' }
            }
          >
            전체
          </button>

          {loc.hallDistrict && (
            <button
              onClick={() => setActiveDistrict(loc.hallDistrict)}
              className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-all border"
              style={
                activeDistrict === loc.hallDistrict
                  ? { background: 'var(--tiffany)', color: 'white', borderColor: 'var(--tiffany)' }
                  : { background: 'var(--tiffany-light)', color: 'var(--tiffany)', borderColor: 'var(--tiffany)' }
              }
            >
              🏛️ {loc.hallDistrict}
            </button>
          )}

          {loc.interestDistricts.map(d => (
            <button
              key={d}
              onClick={() => setActiveDistrict(d)}
              className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
              style={
                activeDistrict === d
                  ? { background: 'var(--tiffany)', color: 'white' }
                  : { background: '#f3f4f6', color: '#374151' }
              }
            >
              <MapPin className="w-2.5 h-2.5" />
              {d}
            </button>
          ))}

          <button
            onClick={() => setLocationSheetOpen(true)}
            className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border border-dashed border-gray-300 text-gray-400 hover:border-gray-400 transition-colors"
          >
            <Settings2 className="w-3 h-3" />
            {loc.hasAnyLocation ? '지역 관리' : '지역 추가'}
          </button>
        </div>
      </div>

      {/* ── 카테고리 탭 ──────────────────────────────────────────── */}
      <div className="px-4 pb-2 flex-shrink-0">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5">
          <button
            onClick={() => setActiveCategory(null)}
            className="flex-shrink-0 text-xs font-semibold px-3.5 py-1.5 rounded-full transition-all"
            style={activeCategory === null ? { background: '#1f2937', color: 'white' } : { background: '#f3f4f6', color: '#6b7280' }}
          >
            전체
          </button>
          {POST_CATEGORIES.map(cat => {
            const m = CATEGORY_META[cat]
            const active = activeCategory === cat
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className="flex-shrink-0 text-xs font-semibold px-3.5 py-1.5 rounded-full transition-all"
                style={active ? { background: m.color, color: 'white' } : { background: m.color + '15', color: m.color }}
              >
                {m.emoji} {cat}
              </button>
            )
          })}
        </div>
      </div>

      {/* ── 결과 수 ──────────────────────────────────────────────── */}
      <div className="px-4 pb-2 flex-shrink-0 flex items-center gap-2">
        <p className="text-[11px] text-gray-400">
          {activeDistrict ? formatDistrict(activeDistrict) : '전체'}
          {activeCategory ? ` · ${activeCategory}` : ''}
          {' · '}
          <span className="font-semibold" style={{ color: 'var(--tiffany)' }}>{filtered.length}개</span>
        </p>
        {popularCount > 0 && (
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: '#FFF3E0' }}>
            <Flame className="w-2.5 h-2.5 text-orange-400" />
            <span className="text-[10px] font-semibold text-orange-400">인기 {popularCount}</span>
          </div>
        )}
      </div>

      {/* ── 게시글 목록 ──────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-4 space-y-3 pb-24">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-6 h-6 rounded-full border-2 border-gray-200 animate-spin" style={{ borderTopColor: 'var(--tiffany)' }} />
          </div>
        ) : sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <span className="text-4xl mb-3">📭</span>
            <p className="text-sm font-medium text-gray-600">아직 게시글이 없어요</p>
            <p className="text-xs text-gray-400 mt-1">첫 번째 글을 작성해보세요!</p>
          </div>
        ) : (
          sorted.map(post => (
            <PostCard
              key={post.id}
              post={post}
              isSaved={savedPosts.has(post.id)}
              isPopular={post.likes >= POPULAR_THRESHOLD}
              isMyDistrict={post.district ? myDistricts.has(post.district) : false}
              onLike={() => handleToggleLike(post.id)}
              onSave={() => toggleSave(post.id)}
              onCommentClick={() => setCommentPost(post)}
              onAuthorClick={() =>
                setProfileAuthor({
                  id: post.author.id,
                  name: post.author.name,
                  avatar: post.author.avatar,
                  badge: post.author.badge,
                  district: post.district ?? undefined,
                })
              }
              onReport={() => setReportPostId(post.id)}
              onDelete={() => handleDeletePost(post.id)}
            />
          ))
        )}
      </div>

      {/* ── FAB ─────────────────────────────────────────────────── */}
      <button
        onClick={() => setWriteSheetOpen(true)}
        className="fixed bottom-20 right-5 w-12 h-12 rounded-full shadow-lg flex items-center justify-center z-20 transition-transform hover:scale-105 active:scale-95"
        style={{ background: 'var(--tiffany)' }}
      >
        <Plus className="w-6 h-6 text-white" />
      </button>

      <LocationSetupSheet open={locationSheetOpen} onClose={() => setLocationSheetOpen(false)} />
      <WritePostSheet open={writeSheetOpen} onClose={() => setWriteSheetOpen(false)} onSubmit={handleNewPost} />
      <CommentSheet
        post={commentPost}
        onClose={() => setCommentPost(null)}
        onLikeToggled={(postId, liked) =>
          setPosts(ps => ps.map(p => p.id === postId
            ? { ...p, isLiked: liked, likes: liked ? p.likes + 1 : p.likes - 1 }
            : p
          ))
        }
        onCommentAdded={(postId) =>
          setPosts(ps => ps.map(p => p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p))
        }
        onCommentDeleted={(postId) =>
          setPosts(ps => ps.map(p => p.id === postId ? { ...p, commentCount: Math.max(0, p.commentCount - 1) } : p))
        }
      />
      <AuthorProfileSheet
        author={profileAuthor}
        posts={posts}
        onClose={() => setProfileAuthor(null)}
      />
      <ReportModal
        open={reportPostId !== null}
        title="게시글을 신고하시겠어요?"
        onClose={() => setReportPostId(null)}
      />
    </div>
  )
}

// ─── PostCard ─────────────────────────────────────────────────────────────────

function PostCard({
  post,
  isSaved,
  isPopular,
  isMyDistrict,
  onLike,
  onSave,
  onCommentClick,
  onAuthorClick,
  onReport,
  onDelete,
}: {
  post: CommunityPost
  isSaved: boolean
  isPopular: boolean
  isMyDistrict: boolean
  onLike: () => void
  onSave: () => void
  onCommentClick: () => void
  onAuthorClick: () => void
  onReport: () => void
  onDelete: () => void
}) {
  const meta = CATEGORY_META[post.category]
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div
      className="bg-white rounded-2xl border p-4 hover:border-gray-200 active:scale-[0.99] transition-all cursor-pointer relative"
      style={{ borderColor: isPopular ? '#FFCC80' : '#f3f4f6' }}
      onClick={onCommentClick}
    >
      {/* Popular badge */}
      {isPopular && (
        <div
          className="absolute top-3 right-3 flex items-center gap-1 px-2 py-0.5 rounded-full"
          style={{ background: '#FFF3E0' }}
        >
          <Flame className="w-2.5 h-2.5 text-orange-400" />
          <span className="text-[10px] font-bold text-orange-400">인기</span>
        </div>
      )}

      {/* Author row */}
      <div className="flex items-center gap-2 mb-3">
        <button
          onClick={e => { e.stopPropagation(); onAuthorClick() }}
          className="flex-shrink-0 active:opacity-70 transition-opacity"
        >
          <img src={post.author.avatar} alt={post.author.name} className="w-8 h-8 rounded-full bg-gray-100" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={e => { e.stopPropagation(); onAuthorClick() }}
              className="text-xs font-semibold text-gray-800 truncate hover:underline"
            >
              {post.author.name}
            </button>
            {post.author.badge && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0" style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}>
                {post.author.badge}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 mt-0.5">
            {post.district ? (
              <>
                <MapPin className="w-2.5 h-2.5 text-gray-400" />
                <span className="text-[10px] text-gray-400">{formatDistrict(post.district)}</span>
                {isMyDistrict && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-none" style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}>
                    내 지역
                  </span>
                )}
                <span className="text-[10px] text-gray-300">·</span>
              </>
            ) : null}
            <span className="text-[10px] text-gray-400">{post.timeAgo}</span>
          </div>
        </div>
        <span
          className="text-[10px] font-semibold px-2 py-1 rounded-full flex-shrink-0"
          style={{ background: meta.color + '18', color: meta.color }}
        >
          {meta.emoji} {post.category}
        </span>
      </div>

      {/* Title + content */}
      <p className="text-sm font-bold text-gray-900 mb-1.5 leading-snug">{post.title}</p>
      <p className="text-xs text-gray-500 leading-relaxed line-clamp-2 mb-3">{post.content}</p>

      {/* Photo thumbnails */}
      {post.photos.length > 0 && (
        <div className={`mb-3 grid gap-1 ${post.photos.length === 1 ? 'grid-cols-1' : post.photos.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {post.photos.slice(0, 3).map((url, i) => (
            <div key={i} className="relative rounded-xl overflow-hidden bg-gray-100" style={{ aspectRatio: '4/3' }}>
              <img src={url} alt="" className="w-full h-full object-cover" />
              {i === 2 && post.photos.length > 3 && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <span className="text-white text-sm font-bold">+{post.photos.length - 3}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center gap-4 pt-2.5 border-t border-gray-50">
        <button
          onClick={e => { e.stopPropagation(); onLike() }}
          className="flex items-center gap-1 transition-all active:scale-110"
        >
          <Heart className="w-3.5 h-3.5" style={{ color: post.isLiked ? '#FF6B9D' : '#d1d5db' }} fill={post.isLiked ? '#FF6B9D' : 'none'} />
          <span className="text-[11px] font-medium" style={{ color: post.isLiked ? '#FF6B9D' : '#9ca3af' }}>{post.likes}</span>
        </button>
        <button
          onClick={e => { e.stopPropagation(); onCommentClick() }}
          className="flex items-center gap-1"
        >
          <MessageCircle className="w-3.5 h-3.5 text-gray-300" />
          <span className="text-[11px] font-medium text-gray-400">{post.commentCount}</span>
        </button>

        <div className="flex-1" />

        <button
          onClick={e => { e.stopPropagation(); onSave() }}
          className="flex items-center justify-center w-7 h-7 rounded-full transition-all active:scale-110"
        >
          <Bookmark
            className="w-3.5 h-3.5"
            style={{ color: isSaved ? 'var(--tiffany)' : '#d1d5db' }}
            fill={isSaved ? 'var(--tiffany)' : 'none'}
          />
        </button>

        <div className="relative">
          <button
            onClick={e => { e.stopPropagation(); setMenuOpen(v => !v) }}
            className="flex items-center justify-center w-7 h-7 rounded-full transition-colors hover:bg-gray-100"
          >
            <MoreHorizontal className="w-3.5 h-3.5 text-gray-400" />
          </button>
          {menuOpen && (
            <div
              className="absolute right-0 bottom-8 z-10 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              {post.isOwner ? (
                <button
                  onClick={() => { setMenuOpen(false); onDelete() }}
                  className="flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-red-500 hover:bg-red-50 whitespace-nowrap w-full text-left"
                >
                  🗑️ 삭제하기
                </button>
              ) : (
                <button
                  onClick={() => { setMenuOpen(false); onReport() }}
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
  )
}
