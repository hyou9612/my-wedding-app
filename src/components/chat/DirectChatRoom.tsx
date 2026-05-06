'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Send, CalendarCheck, AlertTriangle } from 'lucide-react'
import { ThreadDetail, DirectMsg, sendThreadMessage, linkBookingToThread } from '@/app/chat/actions'
import { STATUS_META } from '@/lib/mypage-data'
import { BookingStatus } from '@/types/database'
import { createClient } from '@/lib/supabase/client'
import BookingSheet from '@/components/freelancer/BookingSheet'
import BottomNav from '@/components/shared/BottomNav'

interface Props {
  detail: ThreadDetail
  initialMessages: DirectMsg[]
}

// ── Content filter ────────────────────────────────────────────────────────────

const SENSITIVE = [
  { re: /01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/, label: '전화번호' },
  { re: /instagram\.com|instagr\.am/i, label: 'SNS 링크(Instagram)' },
]

function detectSensitive(text: string): string | null {
  for (const { re, label } of SENSITIVE) {
    if (re.test(text)) return label
  }
  return null
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
}

function formatPrice(n: number) {
  return n >= 10000 ? `${Math.floor(n / 10000)}만원` : `${n.toLocaleString()}원`
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function DirectChatRoom({ detail, initialMessages }: Props) {
  const router = useRouter()
  const [messages, setMessages] = useState<DirectMsg[]>(initialMessages)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [contentWarning, setContentWarning] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const booking = detail.booking
  const statusMeta = booking ? STATUS_META[booking.status] : null

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'instant' })
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Realtime subscription
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`thread:${detail.threadId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_messages',
          filter: `thread_id=eq.${detail.threadId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string; sender_id: string; text: string; is_system: boolean; created_at: string
          }
          setMessages(prev => {
            if (prev.find(m => m.id === row.id)) return prev
            const isMe = row.sender_id === detail.myProfileId
            return [...prev, {
              id: row.id,
              senderId: row.sender_id,
              senderName: isMe ? '나' : detail.otherUserName,
              senderAvatar: isMe
                ? `https://api.dicebear.com/7.x/thumbs/svg?seed=${row.sender_id}`
                : detail.otherUserAvatar,
              text: row.text,
              isSystem: row.is_system,
              createdAt: row.created_at,
            }]
          })
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [detail])

  const handleTextChange = (v: string) => {
    setText(v)
    setContentWarning(detectSensitive(v))
  }

  const [sendError, setSendError] = useState<string | null>(null)

  const handleSend = async () => {
    const trimmed = text.trim()
    if (!trimmed || sending || contentWarning) return
    setSending(true)
    setText('')
    setContentWarning(null)
    setSendError(null)
    try {
      console.log('[handleSend] calling sendThreadMessage', detail.threadId)
      const result = await sendThreadMessage(detail.threadId, trimmed)
      console.log('[handleSend] result', result)
      if (result?.error) {
        setSendError(result.error)
        setText(trimmed)
      } else if (result?.message) {
        setMessages(prev =>
          prev.find(m => m.id === result.message!.id) ? prev : [...prev, result.message!]
        )
      }
    } catch (e) {
      console.error('[handleSend] caught error', e)
      setSendError('메시지 전송에 실패했습니다.')
      setText(trimmed)
    } finally {
      setSending(false)
      console.log('[handleSend] done')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleBookingCreated = useCallback(async (data: {
    bookingId: string; productName: string; serviceDate: string; timeNote: string
  }) => {
    try {
      await linkBookingToThread(detail.threadId, data.bookingId)
      const parts = [`예약을 신청했습니다 📋`, `상품: ${data.productName}`]
      if (data.serviceDate) parts.push(`희망날짜: ${data.serviceDate}`)
      if (data.timeNote) parts.push(`희망시간: ${data.timeNote}`)
      await sendThreadMessage(detail.threadId, parts.join(' / '), true)
    } catch (e) {
      console.error('[handleBookingCreated]', e)
    }
  }, [detail.threadId])

  const canBook = detail.isCouple && detail.product && !booking

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Sticky header */}
      <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3 flex-shrink-0 sticky top-0 z-20">
        <button
          onClick={() => router.back()}
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors flex-shrink-0"
        >
          <ArrowLeft className="w-5 h-5 text-gray-700" />
        </button>
        <img
          src={detail.otherUserAvatar}
          alt={detail.otherUserName}
          className="w-8 h-8 rounded-full bg-gray-100 flex-shrink-0 object-cover"
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-900 truncate">{detail.otherUserName}</p>
          {detail.product && (
            <p className="text-[10px] text-gray-400 truncate">{detail.product.name}</p>
          )}
        </div>
        {statusMeta && (
          <span
            className="text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0"
            style={{ background: statusMeta.bg, color: statusMeta.color }}
          >
            {statusMeta.label}
          </span>
        )}
      </div>

      {/* Product / Booking info card */}
      {(detail.product || booking) && (
        <div className="mx-4 mt-3 mb-2 bg-white rounded-2xl border border-gray-100 overflow-hidden flex-shrink-0">
          {detail.product && (
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-gray-900 truncate">{detail.product.name}</p>
                <p className="text-sm font-bold mt-0.5" style={{ color: 'var(--tiffany)' }}>
                  {formatPrice(detail.product.price)}
                </p>
              </div>
              {canBook && (
                <button
                  onClick={() => setBookingOpen(true)}
                  className="flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white"
                  style={{ background: 'var(--tiffany)' }}
                >
                  <CalendarCheck className="w-3.5 h-3.5" />
                  예약 신청하기
                </button>
              )}
            </div>
          )}

          {booking && (
            <div
              className="px-4 py-3 border-t border-gray-50 flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs font-semibold text-gray-700">
                  📅 {booking.serviceDate}
                  {booking.timeNote && ` · ${booking.timeNote}`}
                </p>
                {booking.price != null && (
                  <p className="text-xs font-bold mt-0.5" style={{ color: 'var(--tiffany)' }}>
                    {formatPrice(booking.price)}
                  </p>
                )}
              </div>
              {statusMeta && (
                <span
                  className="text-[10px] font-semibold px-2.5 py-1 rounded-full flex-shrink-0"
                  style={{ background: statusMeta.bg, color: statusMeta.color }}
                >
                  {statusMeta.label}
                </span>
              )}
            </div>
          )}

          {booking?.rejectReason && (
            <div className="px-4 pb-3 pt-0">
              <p className="text-xs text-red-400">거절 사유: {booking.rejectReason}</p>
            </div>
          )}
        </div>
      )}

      {/* Message list */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <p className="text-center text-xs text-gray-400 py-8">첫 메시지를 보내보세요</p>
        )}
        {messages.map(m => {
          if (m.isSystem) {
            return (
              <div key={m.id} className="flex justify-center">
                <span className="text-[11px] text-gray-400 bg-gray-100 px-3 py-1.5 rounded-full text-center max-w-[90%]">
                  {m.text}
                </span>
              </div>
            )
          }

          const isMe = m.senderId === detail.myProfileId
          return (
            <div key={m.id} className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
              {!isMe && (
                <img
                  src={m.senderAvatar}
                  alt={m.senderName}
                  className="w-7 h-7 rounded-full bg-gray-100 flex-shrink-0 object-cover mb-0.5"
                />
              )}
              <div className={`flex flex-col gap-0.5 max-w-[72%] ${isMe ? 'items-end' : 'items-start'}`}>
                {!isMe && (
                  <span className="text-[10px] text-gray-400 px-1">{m.senderName}</span>
                )}
                <div
                  className="px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed break-words"
                  style={
                    isMe
                      ? { background: 'var(--tiffany)', color: 'white', borderBottomRightRadius: '4px' }
                      : { background: 'white', color: '#1f2937', borderBottomLeftRadius: '4px', border: '1px solid #f3f4f6' }
                  }
                >
                  {m.text}
                </div>
                <span className="text-[9px] text-gray-400 px-1">{formatTime(m.createdAt)}</span>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input bar — fixed above BottomNav */}
      <div
        className="fixed left-0 right-0 bg-white border-t border-gray-100 px-4 pt-2.5 pb-3 max-w-lg mx-auto"
        style={{ bottom: '60px' }}
      >
        {sendError && (
          <div className="flex items-center gap-1.5 mb-2 px-1">
            <AlertTriangle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
            <p className="text-[11px] text-red-600 font-medium">{sendError}</p>
          </div>
        )}
        {contentWarning && (
          <div className="flex items-center gap-1.5 mb-2 px-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
            <p className="text-[11px] text-amber-600 font-medium">
              {contentWarning} 공유는 정책상 제한됩니다
            </p>
          </div>
        )}
        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={e => handleTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="메시지를 입력하세요..."
            rows={1}
            className="flex-1 px-4 py-2.5 rounded-2xl border text-sm text-gray-800 placeholder-gray-400 outline-none resize-none leading-relaxed max-h-24 overflow-y-auto transition-colors"
            style={{
              minHeight: '40px',
              borderColor: contentWarning ? '#F59E0B' : '#e5e7eb',
              background: contentWarning ? '#FFFBEB' : '#f9fafb',
            }}
            onFocus={e => {
              if (!contentWarning) {
                e.currentTarget.style.borderColor = 'var(--tiffany)'
                e.currentTarget.style.background = 'white'
              }
            }}
            onBlur={e => {
              if (!contentWarning) {
                e.currentTarget.style.borderColor = '#e5e7eb'
                e.currentTarget.style.background = '#f9fafb'
              }
            }}
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={!text.trim() || sending || !!contentWarning}
            className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 disabled:opacity-40 transition-opacity"
            style={{ background: 'var(--tiffany)' }}
          >
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      {/* BottomNav spacer */}
      <div className="h-[60px] flex-shrink-0" />
      <BottomNav />

      {/* Booking sheet */}
      {bookingOpen && detail.product && (
        <BookingSheet
          open={bookingOpen}
          freelancerId={detail.freelancerId}
          freelancerName={detail.otherUserName}
          products={[detail.product]}
          initialProduct={detail.product}
          onClose={() => setBookingOpen(false)}
          onBookingCreated={handleBookingCreated}
        />
      )}
    </div>
  )
}
