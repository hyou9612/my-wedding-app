'use client'

import { useState } from 'react'
import { Bell } from 'lucide-react'
import BottomNav from '@/components/shared/BottomNav'
import NeighborhoodFeed from './NeighborhoodFeed'
import WeddingHallChat from './WeddingHallChat'

type Tab = 'neighborhood' | 'weddingchat'

export default function CommunityClient() {
  const [tab, setTab] = useState<Tab>('neighborhood')

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100 flex-shrink-0">
        <div className="max-w-lg mx-auto px-5 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight" style={{ color: 'var(--tiffany)' }}>
              커뮤니티
            </h1>
            <p className="text-[11px] text-gray-400 mt-0.5 tracking-tight">예비부부들과 정보를 나눠보세요</p>
          </div>
          <button
            className="relative w-9 h-9 rounded-full flex items-center justify-center transition-colors"
            style={{ background: 'var(--tiffany-light)' }}
          >
            <Bell className="w-4 h-4" style={{ color: 'var(--tiffany)' }} />
            <span
              className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
              style={{ background: 'var(--gold)' }}
            />
          </button>
        </div>

        {/* Tab pills */}
        <div className="max-w-lg mx-auto px-5 pb-3">
          <div className="flex gap-2 bg-gray-100 p-1 rounded-2xl">
            <TabButton
              active={tab === 'neighborhood'}
              onClick={() => setTab('neighborhood')}
              label="🏘️ 동네 커뮤니티"
            />
            <TabButton
              active={tab === 'weddingchat'}
              onClick={() => setTab('weddingchat')}
              label="💬 웨딩홀 채팅방"
            />
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-hidden max-w-lg w-full mx-auto pb-16">
        {tab === 'neighborhood' ? (
          <NeighborhoodFeed />
        ) : (
          <WeddingHallChat />
        )}
      </main>

      <BottomNav />
    </div>
  )
}

function TabButton({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      onClick={onClick}
      className="flex-1 py-2 rounded-xl text-xs font-semibold transition-all duration-200"
      style={
        active
          ? {
              background: 'white',
              color: 'var(--tiffany)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
            }
          : { color: '#9ca3af' }
      }
    >
      {label}
    </button>
  )
}
