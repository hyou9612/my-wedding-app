import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import CoupleOnboardingClient from './CoupleOnboardingClient'

export default async function CoupleOnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth')

  const { data: profile } = await supabase
    .from('profiles')
    .select('name, avatar_url, user_type, phone, badge')
    .eq('id', user.id)
    .maybeSingle()

  const isOnboardingComplete = profile?.user_type || (profile?.phone && profile?.badge)
  if (isOnboardingComplete) redirect('/')

  return (
    <CoupleOnboardingClient
      initialName={profile?.name ?? ''}
      initialAvatar={profile?.avatar_url ?? ''}
    />
  )
}
