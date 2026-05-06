'use client'

import { useEffect, useState } from 'react'
import { X, Crown, Users } from 'lucide-react'
import { ChatMember } from '@/lib/community-data'

interface Props {
  open: boolean
  members: ChatMember[]
  hallName: string
  onClose: () => void
}

export default function MemberListSheet({ open, members, hallName, onClose }: Props) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    if (open) setTimeout(() => setMounted(true), 10)
    else setMounted(false)
  }, [open])

  if (!open) return null

  const admins = members.filter(m => m.role === 'admin')
  const regularMembers = members.filter(m => m.role === 'member')

  return (
    <>
      <div
        className="fixed inset-0 z-[60] bg-black/40 transition-opacity duration-300"
        style={{ opacity: mounted ? 1 : 0 }}
        onClick={onClose}
      />
      <div
        className="fixed bottom-0 left-0 right-0 z-[70] bg-white rounded-t-3xl max-w-lg mx-auto transition-transform duration-300 ease-out flex flex-col"
        style={{ transform: mounted ? 'translateY(0)' : 'translateY(100%)', maxHeight: '75vh' }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4" style={{ color: 'var(--tiffany)' }} />
            <p className="text-sm font-bold text-gray-900">채팅방 멤버</p>
            <span
              className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
              style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
            >
              {members.length}명
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Member list */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-4">
          {admins.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">관리자</p>
              <div className="space-y-3">
                {admins.map(member => (
                  <MemberRow key={member.id} member={member} />
                ))}
              </div>
            </div>
          )}

          {regularMembers.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                멤버 ({regularMembers.length})
              </p>
              <div className="space-y-3">
                {regularMembers.map(member => (
                  <MemberRow key={member.id} member={member} />
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-center text-gray-300 pb-2">
            {hallName} 채팅방에 참여한 커플들이에요
          </p>
        </div>
      </div>
    </>
  )
}

function MemberRow({ member }: { member: ChatMember }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex-shrink-0">
        <img
          src={member.avatar}
          alt={member.name}
          className="w-10 h-10 rounded-full bg-gray-100"
        />
        {member.role === 'admin' && (
          <div
            className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center"
            style={{ background: 'var(--gold)' }}
          >
            <Crown className="w-2.5 h-2.5 text-white" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-semibold text-gray-800 truncate">{member.name}</span>
          {member.badge && (
            <span
              className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0"
              style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
            >
              {member.badge}
            </span>
          )}
          {member.role === 'admin' && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0" style={{ background: '#FBF5E6', color: 'var(--gold)' }}>
              관리자
            </span>
          )}
        </div>
        <p className="text-[11px] text-gray-400 mt-0.5">{member.joinedAt} 참여</p>
      </div>
    </div>
  )
}
