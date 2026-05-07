import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import OnboardingTypeSelect from './OnboardingTypeSelect'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth')

  const { data: profile } = await supabase
    .from('profiles')
    .select('user_type, phone, badge')
    .eq('id', user.id)
    .maybeSingle()

  const isOnboardingComplete = profile?.user_type || (profile?.phone && profile?.badge)
  if (isOnboardingComplete) redirect('/')

  return <OnboardingTypeSelect />
}
