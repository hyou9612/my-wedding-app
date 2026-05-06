'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { ArrowLeft, Send, Image, Users, Pin, X, MoreHorizontal } from 'lucide-react'
import { WeddingHall, ChatMessage, ChatMember, MOCK_MESSAGES, MOCK_MEMBERS } from '@/lib/community-data'
import { createClient } from '@/lib/supabase/client'
import MemberListSheet from './MemberListSheet'
import ReportModal from './ReportModal'

interface ChatRoomProps {
  hall: WeddingHall
  onBack: () => void
}

interface CurrentUser {
  id: string
  name: string
  avatar: string
}

type MsgRow = {
  id: string
  user_id: string
  text: string | null
  image_url: string | null
  created_at: string
}

function toTime(iso: string) {
  return new Date(iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
}

export default function ChatRoom({ hall, onBack }: ChatRoomProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [input, setInput] = useState('')
  const [noticeDismissed, setNoticeDismissed] = useState(false)
  const [memberSheetOpen, setMemberSheetOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState('')
  const [menuMsgId, setMenuMsgId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const members: ChatMember[] = MOCK_MEMBERS[hall.id] ?? []

  // DB 메시지 로드
  const loadMessages = useCallback(async (userId: string) => {
    const supabase = createClient()

    const { data: rows, error } = await supabase
      .from('chat_messages')
      .select('id, user_id, text, image_url, created_at')
      .eq('hall_id', hall.id)
      .order('created_at', { ascending: true })
      .limit(100)

    if (error || !rows || rows.length === 0) {
      // DB에 메시지 없으면 mock 데이터로 초기 시드
      setMessages((MOCK_MESSAGES[hall.id] ?? []).map(m => ({ ...m })))
      setLoading(false)
      return
    }

    const userIds = [...new Set(rows.map(r => r.user_id))]
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, name, avatar_url')
      .in('id', userIds)

    const profileMap = new Map<string, { name: string; avatar_url: string | null }>()
    for (const p of profiles ?? []) profileMap.set(p.id, p)

    setMessages(
      rows.map(r => {
        const p = profileMap.get(r.user_id)
        return {
          id: r.id,
          userId: r.user_id,
          name: p?.name ?? '익명',
          avatar: p?.avatar_url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${r.user_id}`,
          text: r.text ?? '',
          time: toTime(r.created_at),
          isMe: r.user_id === userId,
          imageUrl: r.image_url ?? undefined,
        }
      })
    )
    setLoading(false)
  }, [hall.id])

  useEffect(() => {
    const supabase = createClient()

    async function init() {
      // 현재 유저 정보
      const { data: { user } } = await supabase.auth.getUser()
      const uid = user?.id ?? ''
      if (uid) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('name, avatar_url')
          .eq('id', uid)
          .single()
        setCurrentUser({
          id: uid,
          name: profile?.name ?? '나',
          avatar: profile?.avatar_url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${uid}`,
        })
      }
      await loadMessages(uid)
    }

    init()

    // 실시간 구독
    const channel = supabase
      .channel(`hall:${hall.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `hall_id=eq.${hall.id}` },
        async (payload) => {
          const row = payload.new as MsgRow
          // 내가 보낸 메시지는 이미 optimistic으로 추가됨
          const meId = (await supabase.auth.getUser()).data.user?.id
          if (row.user_id === meId) return

          const { data: profile } = await supabase
            .from('profiles')
            .select('name, avatar_url')
            .eq('id', row.user_id)
            .single()

          setMessages(prev => [
            ...prev,
            {
              id: row.id,
              userId: row.user_id,
              name: profile?.name ?? '익명',
              avatar: profile?.avatar_url ?? `https://api.dicebear.com/7.x/thumbs/svg?seed=${row.user_id}`,
              text: row.text ?? '',
              time: toTime(row.created_at),
              isMe: false,
              imageUrl: row.image_url ?? undefined,
            },
          ])
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [hall.id, loadMessages])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'instant' })
  }, [loading])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!menuMsgId) return
    const handler = () => setMenuMsgId(null)
    window.addEventListener('click', handler)
    return () => window.removeEventListener('click', handler)
  }, [menuMsgId])

  const send = async () => {
    const text = input.trim()
    if (!text || !currentUser) return

    const now = new Date().toISOString()
    const tempId = `temp-${Date.now()}`

    // 낙관적 업데이트
    setMessages(prev => [
      ...prev,
      { id: tempId, userId: currentUser.id, name: currentUser.name, avatar: currentUser.avatar, text, time: toTime(now), isMe: true },
    ])
    setInput('')
    inputRef.current?.focus()

    const supabase = createClient()
    const { data, error } = await supabase
      .from('chat_messages')
      .insert({ hall_id: hall.id, user_id: currentUser.id, text })
      .select('id, created_at')
      .single()

    if (!error && data) {
      // temp ID를 실제 ID로 교체
      setMessages(prev => prev.map(m => m.id === tempId ? { ...m, id: data.id, time: toTime(data.created_at) } : m))
    }
  }

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !currentUser) return
    e.target.value = ''

    const previewUrl = URL.createObjectURL(file)
    const now = new Date().toISOString()
    const tempId = `img-${Date.now()}`

    // 낙관적 업데이트 (blob URL로 미리보기)
    setMessages(prev => [
      ...prev,
      { id: tempId, userId: currentUser.id, name: currentUser.name, avatar: currentUser.avatar, text: '', time: toTime(now), isMe: true, imageUrl: previewUrl },
    ])

    const supabase = createClient()

    // Storage에 업로드
    const bytes = await file.arrayBuffer()
    const ext = file.type === 'image/png' ? 'png' : 'jpg'
    const fileName = `${currentUser.id}/${Date.now()}.${ext}`

    const { data: storageData, error: storageError } = await supabase.storage
      .from('chat-images')
      .upload(fileName, bytes, { contentType: file.type })

    if (storageError) {
      setMessages(prev => prev.filter(m => m.id !== tempId))
      return
    }

    const { data: { publicUrl } } = supabase.storage.from('chat-images').getPublicUrl(storageData.path)

    const { data, error } = await supabase
      .from('chat_messages')
      .insert({ hall_id: hall.id, user_id: currentUser.id, image_url: publicUrl })
      .select('id, created_at')
      .single()

    if (!error && data) {
      setMessages(prev => prev.map(m => m.id === tempId ? { ...m, id: data.id, imageUrl: publicUrl, time: toTime(data.created_at) } : m))
    }
  }

  const openReport = (name: string) => {
    setReportTarget(name)
    setMenuMsgId(null)
    setReportOpen(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: '#EBE5D5' }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 flex items-center gap-3 px-4 py-3 flex-shrink-0">
        <button
          onClick={onBack}
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 active:bg-gray-200 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-700" />
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-900 truncate">{hall.name}</p>
          <div className="flex items-center gap-1 mt-0.5">
            <Users className="w-3 h-3 text-gray-400" />
            <span className="text-[11px] text-gray-400">
              {hall.members.toLocaleString()}명 참여 중
            </span>
          </div>
        </div>
        <button
          onClick={() => setMemberSheetOpen(true)}
          className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-100 active:bg-gray-200 transition-colors flex-shrink-0"
        >
          <Users className="w-5 h-5 text-gray-500" />
        </button>
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-lg flex-shrink-0"
          style={{ background: hall.accent + '22' }}
        >
          {hall.emoji}
        </div>
      </div>

      {/* Pinned notice */}
      {hall.pinnedNotice && !noticeDismissed && (
        <div
          className="flex items-start gap-2 px-4 py-2.5 border-b flex-shrink-0"
          style={{ background: 'var(--tiffany-light)', borderColor: 'var(--tiffany-mid)' }}
        >
          <Pin className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" style={{ color: 'var(--tiffany)' }} />
          <p className="flex-1 text-[12px] leading-snug" style={{ color: '#0a7a77' }}>
            {hall.pinnedNotice}
          </p>
          <button onClick={() => setNoticeDismissed(true)} className="flex-shrink-0 mt-0.5">
            <X className="w-3.5 h-3.5 text-gray-400" />
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-2">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--tiffany-mid)', borderTopColor: 'var(--tiffany)' }} />
          </div>
        ) : (
          messages.map(msg => {
            if (msg.type === 'system') {
              return (
                <div key={msg.id} className="flex justify-center py-1">
                  <span className="text-[11px] text-gray-500 bg-black/10 px-3 py-1 rounded-full">
                    {msg.text}
                  </span>
                </div>
              )
            }

            if (msg.isMe) {
              return (
                <div key={msg.id} className="flex justify-end items-end gap-1.5">
                  <span className="text-[10px] text-gray-400 self-end leading-none mb-0.5">{msg.time}</span>
                  <div className="max-w-[72%]">
                    {msg.imageUrl ? (
                      <img src={msg.imageUrl} alt="사진" className="rounded-2xl rounded-br-sm shadow-sm object-cover" style={{ maxWidth: '220px', maxHeight: '260px' }} />
                    ) : (
                      <div className="px-3.5 py-2.5 rounded-2xl rounded-br-sm text-sm text-white leading-relaxed shadow-sm" style={{ background: 'var(--tiffany)' }}>
                        {msg.text}
                      </div>
                    )}
                  </div>
                </div>
              )
            }

            return (
              <div key={msg.id} className="flex items-start gap-2 relative">
                <img src={msg.avatar || undefined} alt={msg.name} className="w-9 h-9 rounded-full flex-shrink-0 bg-gray-200 border border-white" />
                <div className="max-w-[72%]">
                  <p className="text-[11px] text-gray-600 font-medium mb-1 ml-0.5">{msg.name}</p>
                  <div className="flex items-end gap-1.5">
                    <div className="relative">
                      {msg.imageUrl ? (
                        <img src={msg.imageUrl} alt="사진" className="rounded-2xl rounded-tl-sm shadow-sm object-cover" style={{ maxWidth: '220px', maxHeight: '260px' }} />
                      ) : (
                        <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-white text-sm text-gray-800 leading-relaxed shadow-sm">
                          {msg.text}
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] text-gray-400 self-end leading-none mb-0.5 flex-shrink-0">{msg.time}</span>
                  </div>
                </div>
                <div className="relative ml-auto self-center">
                  <button
                    onClick={e => { e.stopPropagation(); setMenuMsgId(menuMsgId === msg.id ? null : msg.id) }}
                    className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-black/10 transition-colors"
                  >
                    <MoreHorizontal className="w-3.5 h-3.5 text-gray-400" />
                  </button>
                  {menuMsgId === msg.id && (
                    <div className="absolute right-0 top-7 z-10 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden" onClick={e => e.stopPropagation()}>
                      <button onClick={() => openReport(msg.name)} className="flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-red-500 hover:bg-red-50 whitespace-nowrap w-full text-left">
                        🚩 신고하기
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Input bar */}
      <div className="bg-white border-t border-gray-100 px-3 py-2.5 flex items-center gap-2 flex-shrink-0">
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-100 active:bg-gray-200 transition-colors flex-shrink-0"
        >
          <Image className="w-5 h-5 text-gray-400" />
        </button>
        <div className="flex-1 bg-gray-100 rounded-full px-4 py-2.5 min-h-[40px] flex items-center">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                send()
              }
            }}
            placeholder="메시지를 입력하세요"
            className="w-full bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none"
          />
        </div>
        <button
          onClick={send}
          className="w-9 h-9 flex items-center justify-center rounded-full transition-colors flex-shrink-0"
          style={{ background: input.trim() ? 'var(--tiffany)' : '#e5e7eb' }}
        >
          <Send className="w-4 h-4" style={{ color: input.trim() ? 'white' : '#9ca3af' }} />
        </button>
      </div>

      <MemberListSheet open={memberSheetOpen} members={members} hallName={hall.name} onClose={() => setMemberSheetOpen(false)} />
      <ReportModal open={reportOpen} title={`'${reportTarget}'님을 신고하시겠어요?`} onClose={() => setReportOpen(false)} />
    </div>
  )
}
