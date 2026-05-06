import { getMyThreads } from './actions'
import ChatClient from '@/components/chat/ChatClient'

export const dynamic = 'force-dynamic'

export default async function ChatPage() {
  const threads = await getMyThreads()
  return <ChatClient threads={threads} />
}
