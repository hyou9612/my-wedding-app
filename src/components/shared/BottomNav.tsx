'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_ITEMS = [
  { href: '/', emoji: '🏠', label: '홈' },
  { href: '/search', emoji: '🔍', label: '검색' },
  { href: '/community', emoji: '💬', label: '커뮤니티' },
  { href: '/chat', emoji: '💬', label: '채팅' },
  { href: '/mypage', emoji: '👤', label: '마이페이지' },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-30">
      <div className="max-w-lg mx-auto flex items-center justify-around py-2.5 px-2">
        {NAV_ITEMS.map(({ href, emoji, label }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center gap-1 min-w-[56px] py-0.5"
            >
              <span className={`text-xl ${active ? '' : 'grayscale opacity-30'}`}>{emoji}</span>
              <span
                className="text-[10px] font-medium"
                style={{ color: active ? 'var(--tiffany)' : '#9ca3af' }}
              >
                {label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
