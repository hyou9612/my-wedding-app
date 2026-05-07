'use server'

import { createClient } from '@/lib/supabase/server'
import { UserRole } from '@/types/database'

export async function signIn(
  email: string,
  password: string
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { error: error.message }
  return {}
}

export async function signUp(data: {
  email: string
  password: string
  name: string
  role?: UserRole
}): Promise<{ error?: string; needsConfirmation?: boolean }> {
  const supabase = await createClient()

  const { data: authData, error: signUpError } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: { name: data.name, role: data.role ?? 'couple' },
    },
  })

  if (signUpError) return { error: signUpError.message }
  if (!authData.user) return { error: '회원가입에 실패했습니다.' }

  // 이메일 인증 필요한 경우 (세션 없음)
  if (!authData.session) {
    return { needsConfirmation: true }
  }

  return {}
}

export async function signOut(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
}
