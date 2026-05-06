'use server'

import { createClient } from '@/lib/supabase/server'
import { PostCategory } from '@/lib/community-data'

export interface CommunityPost {
  id: string
  author: { id: string; name: string; avatar: string; badge?: string | null }
  district: string | null
  timeAgo: string
  title: string
  content: string
  category: PostCategory
  photos: string[]
  likes: number
  commentCount: number
  isLiked: boolean
  isOwner: boolean
}

export interface CommunityComment {
  id: string
  author: { id: string; name: string; avatar: string }
  content: string
  timeAgo: string
  isOwner: boolean
}

type PostRow = {
  id: string
  user_id: string
  title: string
  content: string
  category: string
  district: string | null
  photos: string[]
  created_at: string
  profiles: { id: string; name: string; avatar_url: string | null; badge: string | null } | null
}

type LikeRow = { post_id: string; user_id: string }
type CommentCountRow = { post_id: string }

type CommentRow = {
  id: string
  user_id: string
  content: string
  created_at: string
  profiles: { id: string; name: string; avatar_url: string | null } | null
}

function toTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return '방금'
  if (min < 60) return `${min}분 전`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}시간 전`
  const day = Math.floor(hr / 24)
  if (day === 1) return '어제'
  if (day < 7) return `${day}일 전`
  return new Date(dateStr).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })
}

function avatarUrl(id: string, url: string | null) {
  return url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${id}`
}

// ── Posts ─────────────────────────────────────────────────────────────────────

export async function getPosts(opts?: { district?: string; category?: string }): Promise<CommunityPost[]> {
  try {
    const supabase = await createClient()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query: any = supabase
      .from('posts')
      .select('id, user_id, title, content, category, district, photos, created_at, profiles!user_id(id, name, avatar_url, badge)')
      .order('created_at', { ascending: false })

    if (opts?.district) query = query.eq('district', opts.district)
    if (opts?.category) query = query.eq('category', opts.category)

    const { data: rows, error } = await query
    if (error || !rows || rows.length === 0) return []

    const typedRows = rows as PostRow[]
    const postIds = typedRows.map(r => r.id)

    const [{ data: likeRows }, { data: commentRows }, { data: authData }] = await Promise.all([
      supabase.from('post_likes').select('post_id, user_id').in('post_id', postIds),
      supabase.from('comments').select('post_id').in('post_id', postIds),
      supabase.auth.getUser(),
    ])

    const user = authData?.user ?? null
    const likesMap = new Map<string, number>()
    const myLikes = new Set<string>()
    for (const l of (likeRows ?? []) as LikeRow[]) {
      likesMap.set(l.post_id, (likesMap.get(l.post_id) ?? 0) + 1)
      if (user && l.user_id === user.id) myLikes.add(l.post_id)
    }
    const commentsMap = new Map<string, number>()
    for (const c of (commentRows ?? []) as CommentCountRow[]) {
      commentsMap.set(c.post_id, (commentsMap.get(c.post_id) ?? 0) + 1)
    }

    return typedRows.map(r => ({
      id: r.id,
      author: {
        id: r.user_id,
        name: r.profiles?.name ?? '익명',
        avatar: avatarUrl(r.user_id, r.profiles?.avatar_url ?? null),
        badge: r.profiles?.badge ?? null,
      },
      district: r.district,
      timeAgo: toTimeAgo(r.created_at),
      title: r.title,
      content: r.content,
      category: r.category as PostCategory,
      photos: r.photos ?? [],
      likes: likesMap.get(r.id) ?? 0,
      commentCount: commentsMap.get(r.id) ?? 0,
      isLiked: myLikes.has(r.id),
      isOwner: user ? r.user_id === user.id : false,
    }))
  } catch {
    return []
  }
}

export async function createPost(data: {
  title: string
  content: string
  category: string
  district: string | null
  photos: string[]
}): Promise<{ error?: string; post?: CommunityPost }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: '로그인이 필요합니다.' }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: row, error } = await (supabase as any)
      .from('posts')
      .insert({ user_id: user.id, ...data })
      .select('id, user_id, title, content, category, district, photos, created_at, profiles!user_id(id, name, avatar_url, badge)')
      .single()

    if (error || !row) return { error: '게시글 작성에 실패했습니다.' }

    const r = row as PostRow
    return {
      post: {
        id: r.id,
        author: {
          id: r.user_id,
          name: r.profiles?.name ?? '나',
          avatar: avatarUrl(r.user_id, r.profiles?.avatar_url ?? null),
          badge: r.profiles?.badge ?? null,
        },
        district: r.district,
        timeAgo: '방금',
        title: r.title,
        content: r.content,
        category: r.category as PostCategory,
        photos: r.photos ?? [],
        likes: 0,
        commentCount: 0,
        isLiked: false,
        isOwner: true,
      },
    }
  } catch {
    return { error: '게시글 작성에 실패했습니다.' }
  }
}

export async function deletePost(postId: string): Promise<{ error?: string }> {
  try {
    const supabase = await createClient()
    const { error } = await supabase.from('posts').delete().eq('id', postId)
    if (error) return { error: '삭제에 실패했습니다.' }
    return {}
  } catch {
    return { error: '삭제에 실패했습니다.' }
  }
}

// ── Likes ─────────────────────────────────────────────────────────────────────

export async function toggleLike(postId: string): Promise<{ liked: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { liked: false, error: '로그인이 필요합니다.' }

    const { data: existing } = await supabase
      .from('post_likes')
      .select('id')
      .eq('post_id', postId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (existing) {
      await supabase.from('post_likes').delete().eq('id', existing.id)
      return { liked: false }
    } else {
      await supabase.from('post_likes').insert({ post_id: postId, user_id: user.id })
      return { liked: true }
    }
  } catch {
    return { liked: false, error: '오류가 발생했습니다.' }
  }
}

// ── Comments ──────────────────────────────────────────────────────────────────

export async function getComments(postId: string): Promise<CommunityComment[]> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('comments')
      .select('id, user_id, content, created_at, profiles!user_id(id, name, avatar_url)')
      .eq('post_id', postId)
      .order('created_at', { ascending: true })

    if (error || !data) return []

    return (data as CommentRow[]).map(c => ({
      id: c.id,
      author: { id: c.user_id, name: c.profiles?.name ?? '익명', avatar: avatarUrl(c.user_id, c.profiles?.avatar_url ?? null) },
      content: c.content,
      timeAgo: toTimeAgo(c.created_at),
      isOwner: user ? c.user_id === user.id : false,
    }))
  } catch {
    return []
  }
}

export async function createComment(postId: string, content: string): Promise<{ error?: string; comment?: CommunityComment }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: '로그인이 필요합니다.' }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: row, error } = await (supabase as any)
      .from('comments')
      .insert({ post_id: postId, user_id: user.id, content })
      .select('id, user_id, content, created_at, profiles!user_id(id, name, avatar_url)')
      .single()

    if (error || !row) return { error: '댓글 작성에 실패했습니다.' }

    const c = row as CommentRow
    return {
      comment: {
        id: c.id,
        author: { id: c.user_id, name: c.profiles?.name ?? '나', avatar: avatarUrl(c.user_id, c.profiles?.avatar_url ?? null) },
        content: c.content,
        timeAgo: '방금',
        isOwner: true,
      },
    }
  } catch {
    return { error: '댓글 작성에 실패했습니다.' }
  }
}

export async function deleteComment(commentId: string): Promise<{ error?: string }> {
  try {
    const supabase = await createClient()
    const { error } = await supabase.from('comments').delete().eq('id', commentId)
    if (error) return { error: '삭제에 실패했습니다.' }
    return {}
  } catch {
    return { error: '삭제에 실패했습니다.' }
  }
}

// ── Current user ──────────────────────────────────────────────────────────────

export async function getCurrentUserProfile(): Promise<{ id: string; name: string; avatar: string; badge?: string | null } | null> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const { data } = await supabase
      .from('profiles')
      .select('id, name, avatar_url, badge')
      .eq('id', user.id)
      .single()

    if (!data) return null
    return { id: data.id, name: data.name, avatar: avatarUrl(data.id, data.avatar_url), badge: data.badge }
  } catch {
    return null
  }
}
