import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import OnboardingClient from './OnboardingClient'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth')

  const { data: profile } = await supabase
    .from('profiles')
    .select('name, phone, badge, avatar_url')
    .eq('id', user.id)
    .maybeSingle()

  // 이미 온보딩 완료한 유저
  if (profile?.phone && profile?.badge) redirect('/')

  return (
    <OnboardingClient
      initialName={profile?.name ?? ''}
      initialAvatar={profile?.avatar_url ?? ''}
    />
  )
}
