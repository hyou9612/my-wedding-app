import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import VendorOnboardingClient from './VendorOnboardingClient'

export default async function VendorOnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth')

  const { data: profile } = await supabase
    .from('profiles')
    .select('name, avatar_url, user_type')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.user_type) redirect('/mypage')

  return (
    <VendorOnboardingClient
      initialName={profile?.name ?? ''}
      initialAvatar={profile?.avatar_url ?? ''}
    />
  )
}
