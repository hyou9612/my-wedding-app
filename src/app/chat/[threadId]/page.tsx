import { getThreadDetail, getThreadMessages } from '@/app/chat/actions'
import DirectChatRoom from '@/components/chat/DirectChatRoom'
import { redirect } from 'next/navigation'

interface Props {
  params: Promise<{ threadId: string }>
}

export default async function ThreadChatPage({ params }: Props) {
  const { threadId } = await params
  const [detail, initialMessages] = await Promise.all([
    getThreadDetail(threadId),
    getThreadMessages(threadId),
  ])

  if (!detail) redirect('/chat')

  return <DirectChatRoom detail={detail} initialMessages={initialMessages} />
}
