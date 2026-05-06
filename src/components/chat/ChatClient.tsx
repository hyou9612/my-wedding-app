'use client'

import { useState } from 'react'
import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { ThreadListItem } from '@/app/chat/actions'
import { STATUS_META } from '@/lib/mypage-data'
import { BookingStatus } from '@/types/database'
import WeddingHallChat from '@/components/community/WeddingHallChat'
import BottomNav from '@/components/shared/BottomNav'

interface Props {
  threads: ThreadListItem[]
}

function formatTime(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffDays = Math.floor(diffMs / 86400000)
  if (diffDays === 0) return d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
  if (diffDays === 1) return '어제'
  if (diffDays < 7) return `${diffDays}일 전`
  return d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })
}

export default function ChatClient({ threads }: Props) {
  const [tab, setTab] = useState<'direct' | 'hall'>('direct')

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 py-3 flex-shrink-0">
        <h1 className="text-base font-bold text-gray-900">채팅</h1>
      </div>

      {/* Tab pills */}
      <div className="bg-white border-b border-gray-100 px-4 py-2.5 flex-shrink-0">
        <div className="flex gap-2">
          {(['direct', 'hall'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-4 py-1.5 rounded-full text-xs font-semibold transition-colors"
              style={
                tab === t
                  ? { background: 'var(--tiffany)', color: 'white' }
                  : { background: '#f3f4f6', color: '#6b7280' }
              }
            >
              {t === 'direct' ? '1:1 채팅' : '웨딩홀 채팅방'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-20">
        {tab === 'direct' && <DirectThreadList threads={threads} />}
        {tab === 'hall' && (
          <div className="h-[calc(100vh-160px)]">
            <WeddingHallChat />
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  )
}

function DirectThreadList({ threads }: { threads: ThreadListItem[] }) {
  if (threads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center px-8">
        <MessageCircle className="w-12 h-12 text-gray-200 mb-4" />
        <p className="text-sm font-semibold text-gray-500 mb-1">아직 채팅이 없어요</p>
        <p className="text-xs text-gray-400">프리랜서 상품 페이지에서 문의를 시작해보세요</p>
      </div>
    )
  }

  return (
    <div className="divide-y divide-gray-100 bg-white">
      {threads.map(t => {
        const statusMeta = t.bookingStatus ? STATUS_META[t.bookingStatus as BookingStatus] : null
        const timeStr = formatTime(t.lastMessageAt ?? t.createdAt)

        return (
          <Link
            key={t.threadId}
            href={`/chat/${t.threadId}`}
            className="flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 active:bg-gray-100 transition-colors"
          >
            <img
              src={t.otherUserAvatar}
              alt={t.otherUserName}
              className="w-12 h-12 rounded-full bg-gray-100 flex-shrink-0 object-cover"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm font-bold text-gray-900 truncate">{t.otherUserName}</span>
                  {statusMeta && (
                    <span
                      className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0"
                      style={{ background: statusMeta.bg, color: statusMeta.color }}
                    >
                      {statusMeta.label}
                    </span>
                  )}
                  {!t.bookingId && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0 bg-gray-100 text-gray-400">
                      문의
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-gray-400 flex-shrink-0 ml-2">{timeStr}</span>
              </div>
              {t.productName && (
                <p className="text-[11px] font-medium mb-0.5 truncate" style={{ color: 'var(--tiffany)' }}>
                  {t.productName}
                </p>
              )}
              <p className="text-xs text-gray-400 truncate">
                {t.lastMessage ?? '대화를 시작해보세요'}
              </p>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
