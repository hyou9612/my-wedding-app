'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ServiceCategory } from '@/types/database'

export interface UserProfile {
  id: string
  name: string
  email: string
  role: 'couple' | 'freelancer'
  avatar: string
  phone: string
  badge: string
  dDay: number
  bio: string
  userType: 'couple' | 'vendor' | null
}

export interface FreelancerProfile {
  categories: ServiceCategory[]
  bio: string
  location: string
  priceMin: number
  priceMax: number
  portfolio: string[]
  isAvailable: boolean
  isRegistered: boolean
}

const DEFAULT_USER: UserProfile = {
  id: '',
  name: '',
  email: '',
  role: 'couple',
  avatar: '',
  phone: '',
  badge: '',
  dDay: 0,
  bio: '',
  userType: null,
}

function dicebear(seed: string) {
  return `https://api.dicebear.com/7.x/thumbs/svg?seed=${seed}`
}

export function useUser() {
  const [user, setUser] = useState<UserProfile>(DEFAULT_USER)
  const [freelancerProfile, setFreelancerProfileState] = useState<FreelancerProfile | null>(null)
  const [mounted, setMounted] = useState(false)

  const loadProfile = useCallback(async () => {
    const supabase = createClient()

    // ① 인증 유저 확인
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
    console.log('[useUser] loadProfile — authUser:', authUser?.id ?? 'none', authError?.message ?? '')

    if (authError || !authUser) {
      setMounted(true)
      return
    }

    // ② profiles 테이블 조회 (.maybeSingle: row 없으면 null 반환, 406 없음)
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle()

    console.log('[useUser] loadProfile — profile row:', profile, 'error:', profileError?.message ?? 'none')

    if (profileError) {
      console.error('[useUser] loadProfile — query error:', profileError.message)
      setMounted(true)
      return
    }

    // ③ row가 없으면 자동 생성 (트리거 누락 또는 기존 유저 대응)
    if (!profile) {
      console.warn('[useUser] loadProfile — profile row 없음. upsert로 생성합니다.')
      const { data: upserted, error: upsertError } = await supabase
        .from('profiles')
        .upsert({
          id: authUser.id,
          email: authUser.email ?? '',
          name: authUser.user_metadata?.name ?? authUser.email?.split('@')[0] ?? '사용자',
          role: authUser.user_metadata?.role ?? 'couple',
        })
        .select('*')
        .maybeSingle()

      console.log('[useUser] loadProfile — upsert result:', upserted, 'error:', upsertError?.message ?? 'none')

      if (upsertError || !upserted) {
        setMounted(true)
        return
      }

      setUser({
        id: upserted.id,
        name: upserted.name,
        email: upserted.email,
        role: upserted.role,
        avatar: upserted.avatar_url ?? dicebear(upserted.id),
        phone: upserted.phone ?? '',
        badge: '',
        dDay: 0,
        bio: '',
        userType: null,
      })
      setMounted(true)
      return
    }

    if (profile) {
      const p = profile as Record<string, unknown>
      const loaded: UserProfile = {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role,
        avatar: profile.avatar_url ?? dicebear(profile.id),
        phone: profile.phone ?? '',
        badge: p.badge as string ?? '',
        dDay: p.d_day as number ?? 0,
        bio: p.bio as string ?? '',
        userType: (p.user_type as 'couple' | 'vendor') ?? null,
      }
      console.log('[useUser] loadProfile — setUser:', loaded)
      setUser(loaded)
    }

    if (profile?.role === 'freelancer') {
      const { data: freelancer } = await supabase
        .from('freelancers')
        .select('id, category, categories, bio, location, price_range_min, price_range_max, is_available')
        .eq('profile_id', authUser.id)
        .maybeSingle()

      if (freelancer) {
        const { data: items } = await supabase
          .from('portfolio_items')
          .select('image_url, order_index')
          .eq('freelancer_id', freelancer.id)
          .order('order_index')

        const rawCategories = freelancer.categories as string[] | null
        const categories: ServiceCategory[] =
          rawCategories && rawCategories.length > 0
            ? (rawCategories as ServiceCategory[])
            : freelancer.category
            ? [freelancer.category as ServiceCategory]
            : []

        setFreelancerProfileState({
          categories,
          bio: freelancer.bio ?? '',
          location: freelancer.location ?? '',
          priceMin: freelancer.price_range_min ?? 0,
          priceMax: freelancer.price_range_max ?? 0,
          portfolio: (items ?? []).map(p => p.image_url),
          isAvailable: freelancer.is_available,
          isRegistered: true,
        })
      }
    }

    setMounted(true)
  }, [])

  useEffect(() => {
    loadProfile()

    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      console.log('[useUser] onAuthStateChange event:', event)
      if (event === 'SIGNED_OUT') {
        setUser(DEFAULT_USER)
        setFreelancerProfileState(null)
        setMounted(true)
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        loadProfile()
      }
    })

    return () => subscription.unsubscribe()
  }, [loadProfile])

  const updateUser = useCallback(async (updates: Partial<UserProfile>) => {
    console.log('[useUser] updateUser called with:', updates)

    // 낙관적 업데이트
    setUser(prev => ({ ...prev, ...updates }))

    const supabase = createClient()
    const { data: { user: authUser } } = await supabase.auth.getUser()

    console.log('[useUser] updateUser — authUser:', authUser?.id ?? 'none (not logged in!)')
    if (!authUser) return

    // avatar: Storage URL만 저장 (blob:/data: URL 제외)
    const avatarUrl = updates.avatar?.startsWith('http') ? updates.avatar : undefined
    console.log('[useUser] updateUser — avatarUrl to save:', avatarUrl ?? '(skip — not http URL)')

    // ── 핵심 필드 UPDATE ─────────────────────────────────────
    const corePayload: { name?: string; phone?: string | null; avatar_url?: string; bio?: string | null } = {}
    if (updates.name  !== undefined) corePayload.name       = updates.name
    if (updates.phone !== undefined) corePayload.phone      = updates.phone || null
    if (avatarUrl     !== undefined) corePayload.avatar_url = avatarUrl
    if (updates.bio   !== undefined) corePayload.bio        = updates.bio || null

    console.log('[useUser] updateUser — core UPDATE payload:', corePayload)

    if (Object.keys(corePayload).length > 0) {
      const { data: updatedRows, error } = await supabase
        .from('profiles')
        .update(corePayload)
        .eq('id', authUser.id)
        .select('id, name, phone, avatar_url, bio')

      console.log('[useUser] updateUser — UPDATE result:', updatedRows, 'error:', error?.message ?? 'none')

      if (error) {
        console.error('[useUser] updateUser — FAILED. Rolling back.', error)
        loadProfile()
        return
      }

      if (!updatedRows || updatedRows.length === 0) {
        console.warn('[useUser] updateUser — UPDATE returned 0 rows. RLS 정책 확인 필요!')
      }
    }

    // ── 선택 필드 (badge, d_day) ──────────────────────────────
    const hasOptional = updates.badge !== undefined || updates.dDay !== undefined
    if (hasOptional) {
      const optPayload: { badge?: string; d_day?: number } = {}
      if (updates.badge !== undefined) optPayload.badge  = updates.badge
      if (updates.dDay  !== undefined) optPayload.d_day  = updates.dDay

      console.log('[useUser] updateUser — optional UPDATE payload:', optPayload)

      const { data: optRows, error: optError } = await supabase
        .from('profiles')
        .update(optPayload)
        .eq('id', authUser.id)
        .select('id')

      if (optError) {
        console.warn('[useUser] updateUser — optional fields error (마이그레이션 필요할 수 있음):', optError.message)
      } else {
        console.log('[useUser] updateUser — optional UPDATE result rows:', optRows?.length)
      }
    }

    console.log('[useUser] updateUser — done.')
  }, [loadProfile])

  const saveFreelancerProfile = useCallback((profile: FreelancerProfile) => {
    setFreelancerProfileState(profile)
    setUser(prev => ({ ...prev, role: 'freelancer' }))
  }, [])

  const switchRole = useCallback((role: 'couple' | 'freelancer') => {
    setUser(prev => ({ ...prev, role }))
    if (role === 'couple') setFreelancerProfileState(null)
  }, [])

  return {
    user,
    freelancerProfile,
    mounted,
    updateUser,
    saveFreelancerProfile,
    switchRole,
    reloadProfile: loadProfile,
    isFreelancerRegistered: freelancerProfile?.isRegistered ?? false,
  }
}
