'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function saveOnboarding(data: {
  name: string
  phone: string
  badge: string
  avatarUrl: string
  weddingDate: string | null
}): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  let dDay: number | null = null
  if (data.weddingDate) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const wedding = new Date(data.weddingDate)
    wedding.setHours(0, 0, 0, 0)
    dDay = Math.ceil((wedding.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      name: data.name,
      phone: data.phone,
      badge: data.badge,
      avatar_url: data.avatarUrl || null,
      d_day: dDay,
    })
    .eq('id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/')
  return {}
}
