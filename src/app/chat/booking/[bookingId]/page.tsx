import { getOrCreateThreadForBooking } from '@/app/chat/actions'
import { redirect } from 'next/navigation'

interface Props {
  params: Promise<{ bookingId: string }>
}

export default async function BookingChatRedirect({ params }: Props) {
  const { bookingId } = await params
  const threadId = await getOrCreateThreadForBooking(bookingId)
  if (!threadId) redirect('/chat')
  redirect(`/chat/${threadId}`)
}
