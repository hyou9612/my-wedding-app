'use client'

import { useState, useEffect, useCallback } from 'react'
import { Settings, Star, Heart, CheckCircle2, Clock, XCircle, Check, X, RefreshCw, Plus, Pencil, Trash2, Bell, MessageCircle } from 'lucide-react'
import Link from 'next/link'
import { useUser } from '@/hooks/useUser'
import { toggleAvailability, getMyProducts, deleteProductById, MyProduct, getMyCoupleBookings, CoupleBooking, writeReview, getMyWrittenReviews, getMyReceivedReviews, MyWrittenReview, ReceivedReview, getFavorites, toggleFavorite, FavoritedFreelancer } from '@/app/mypage/actions'
import { getMyBookingRequests, acceptBooking, rejectBooking, BookingRequest } from '@/app/freelancer/actions'
import { getMyNotifications, markAllNotificationsRead, AppNotification } from '@/app/chat/actions'
import { CATEGORY_LABEL, STATUS_META } from '@/lib/mypage-data'
import { CATEGORIES } from '@/lib/mock-data'
import BottomNav from '@/components/shared/BottomNav'
import EditProfileSheet from './EditProfileSheet'
import EditVendorProfileSheet from './EditVendorProfileSheet'
import FreelancerRegisterFlow from './FreelancerRegisterFlow'
import FreelancerEditSheet from './FreelancerEditSheet'

export default function MyPageClient() {
  const { user, freelancerProfile, mounted, updateUser, saveFreelancerProfile, switchRole, isFreelancerRegistered, reloadProfile } = useUser()
  const [editOpen, setEditOpen] = useState(false)
  const [editVendorOpen, setEditVendorOpen] = useState(false)
  const [registerOpen, setRegisterOpen] = useState(false)
  const [editFreelancerOpen, setEditFreelancerOpen] = useState(false)
  const [editingProductId, setEditingProductId] = useState<string | null>(null)
  const [isAddingProduct, setIsAddingProduct] = useState(false)
  const [activeTab, setActiveTab] = useState(0)
  const [bookingRequests, setBookingRequests] = useState<BookingRequest[]>([])
  const [coupleBookings, setCoupleBookings] = useState<CoupleBooking[]>([])
  const [myReviews, setMyReviews] = useState<MyWrittenReview[]>([])
  const [receivedReviews, setReceivedReviews] = useState<{ reviews: ReceivedReview[]; avgRating: number; total: number }>({ reviews: [], avgRating: 0, total: 0 })
  const [reviewTarget, setReviewTarget] = useState<CoupleBooking | null>(null)
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [notifOpen, setNotifOpen] = useState(false)
  const [demoMenuOpen, setDemoMenuOpen] = useState(false)
  const [products, setProducts] = useState<MyProduct[]>([])
  const [favorites, setFavorites] = useState<FavoritedFreelancer[]>([])

  const loadFavorites = useCallback(async () => {
    const data = await getFavorites()
    setFavorites(data)
  }, [])

  const loadProducts = useCallback(async () => {
    const data = await getMyProducts()
    setProducts(data)
  }, [])

  const loadBookingRequests = useCallback(async () => {
    const data = await getMyBookingRequests()
    setBookingRequests(data)
  }, [])

  const loadCoupleBookings = useCallback(async () => {
    const data = await getMyCoupleBookings()
    setCoupleBookings(data)
  }, [])

  const loadMyReviews = useCallback(async () => {
    const data = await getMyWrittenReviews()
    setMyReviews(data)
  }, [])

  const loadReceivedReviews = useCallback(async () => {
    const data = await getMyReceivedReviews()
    setReceivedReviews(data)
  }, [])

  const loadNotifications = useCallback(async () => {
    const data = await getMyNotifications()
    setNotifications(data)
  }, [])

  useEffect(() => {
    if (isFreelancerRegistered) {
      loadProducts()
      loadBookingRequests()
      loadReceivedReviews()
    } else {
      loadFavorites()
    }
    loadCoupleBookings()
    loadMyReviews()
    loadNotifications()
  }, [isFreelancerRegistered, loadProducts, loadBookingRequests, loadCoupleBookings, loadMyReviews, loadReceivedReviews, loadNotifications, loadFavorites])

  const handleOpenNotif = async () => {
    setNotifOpen(true)
    if (notifications.some(n => !n.isRead)) {
      await markAllNotificationsRead()
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
    }
  }

  const handleDeleteProduct = async (id: string) => {
    const result = await deleteProductById(id)
    if (result.error) {
      alert(`삭제 실패: ${result.error}`)
      return
    }
    setProducts(prev => prev.filter(p => p.id !== id))
  }

  const openAddProduct = () => {
    setEditingProductId(null)
    setIsAddingProduct(true)
    setEditFreelancerOpen(true)
  }

  const openEditProduct = (id: string) => {
    setEditingProductId(id)
    setIsAddingProduct(false)
    setEditFreelancerOpen(true)
  }

  const handleToggleAvailability = async () => {
    if (!freelancerProfile) return
    const newVal = !freelancerProfile.isAvailable
    saveFreelancerProfile({ ...freelancerProfile, isAvailable: newVal })
    await toggleAvailability(newVal)
  }

  if (!mounted) {
    return (
      <div className="flex flex-col min-h-screen bg-gray-50">
        <div className="h-16 bg-white border-b border-gray-100" />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-gray-200 border-t-transparent animate-spin" style={{ borderTopColor: 'var(--tiffany)' }} />
        </div>
      </div>
    )
  }

  const isFreelancer = user.role === 'freelancer'

  const coupleTabs = ['예약현황', '작성리뷰', '관심상품']
  const freelancerTabs = ['예약요청', '상품관리', '포트폴리오', '받은리뷰']
  const tabs = isFreelancer ? freelancerTabs : coupleTabs

  const avgRating = receivedReviews.avgRating
  const pendingCount = bookingRequests.filter(r => r.status === 'pending').length
  const confirmedCount = bookingRequests.filter(r => r.status === 'confirmed').length
  const completedCount = bookingRequests.filter(r => r.status === 'completed').length

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between flex-shrink-0">
        <h1 className="text-base font-bold text-gray-900">마이페이지</h1>
        <div className="flex items-center gap-1">
          <button
            onClick={handleOpenNotif}
            className="relative w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
          >
            <Bell className="w-5 h-5 text-gray-500" />
            {notifications.some(n => !n.isRead) && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
            )}
          </button>
          <button
            onClick={() => user.userType === 'vendor' ? setEditVendorOpen(true) : setEditOpen(true)}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
          >
            <Settings className="w-5 h-5 text-gray-500" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-24">
        {/* ── Profile card ────────────────────────────────────── */}
        <div
          className="px-5 pt-6 pb-5"
          style={{ background: 'linear-gradient(135deg, var(--tiffany) 0%, #0891B2 100%)' }}
        >
          <div className="flex items-start gap-4">
            <div className="relative">
              <img
                src={user.avatar || `https://api.dicebear.com/7.x/thumbs/svg?seed=${user.id || 'default'}`}
                alt={user.name}
                className="w-16 h-16 rounded-full bg-white/20 border-3 border-white shadow-lg object-cover"
                style={{ borderWidth: '3px' }}
              />
              {isFreelancer && isFreelancerRegistered && freelancerProfile?.isAvailable && (
                <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-400 rounded-full border-2 border-white" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-base font-bold text-white">{user.name}</span>
                {user.badge && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/20 text-white">
                    {user.badge}
                  </span>
                )}
                {isFreelancer && isFreelancerRegistered && freelancerProfile && freelancerProfile.categories.length > 0 && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/20 text-white">
                    {CATEGORIES.find(c => c.id === freelancerProfile.categories[0])?.emoji}{' '}
                    {CATEGORIES.find(c => c.id === freelancerProfile.categories[0])?.label}
                    {freelancerProfile.categories.length > 1 && ` 외 ${freelancerProfile.categories.length - 1}`}
                  </span>
                )}
              </div>
              <p className="text-sm text-white/70">{user.email}</p>
              {isFreelancer && isFreelancerRegistered && freelancerProfile && (
                <p className="text-xs text-white/60 mt-0.5">{freelancerProfile.location}</p>
              )}
            </div>
          </div>

          {/* Bio preview — 모든 유저 */}
          {user.bio && (
            <p className="mt-3 text-sm text-white/80 leading-relaxed line-clamp-2">
              {user.bio}
            </p>
          )}

          {/* Edit profile button */}
          <button
            onClick={() => user.userType === 'vendor' ? setEditVendorOpen(true) : setEditOpen(true)}
            className="mt-3 px-4 py-1.5 rounded-full text-xs font-semibold bg-white/20 text-white border border-white/30 hover:bg-white/30 transition-colors"
          >
            프로필 수정
          </button>
        </div>

        {/* ── Stats row ───────────────────────────────────────── */}
        <div className="bg-white border-b border-gray-100">
          {isFreelancer && isFreelancerRegistered ? (
            <div className="flex divide-x divide-gray-100">
              <StatCell label="수락대기" value={String(pendingCount)} highlight={pendingCount > 0} />
              <StatCell label="확정예약" value={String(confirmedCount)} />
              <StatCell label="평점" value={avgRating > 0 ? avgRating.toFixed(1) : '-'} icon={<Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />} />
              <StatCell label="완료건수" value={String(completedCount)} />
            </div>
          ) : isFreelancer ? (
            <div className="flex divide-x divide-gray-100">
              <StatCell label="프로필" value="미완성" />
              <StatCell label="예약" value="0" />
              <StatCell label="리뷰" value="0" />
            </div>
          ) : (
            <div className="flex divide-x divide-gray-100">
              <StatCell label="예약" value={String(coupleBookings.length)} />
              <StatCell label={`D-${user.dDay}`} value="예식" />
              <StatCell label="작성리뷰" value={String(myReviews.length)} />
            </div>
          )}
        </div>

        {/* ── Freelancer register banner ───────────────────────── */}
        {isFreelancer && !isFreelancerRegistered && (
          <div className="mx-4 mt-4 rounded-2xl overflow-hidden">
            <div
              className="px-5 py-5 text-center"
              style={{ background: 'linear-gradient(135deg, var(--tiffany-light), #E0F4FF)' }}
            >
              <span className="text-3xl block mb-2">✨</span>
              <p className="text-sm font-bold text-gray-900 mb-1">프리랜서 프로필을 등록해주세요</p>
              <p className="text-xs text-gray-500 mb-4 leading-relaxed">
                프로필을 등록하면 웨딩 커플들이 나를 발견할 수 있어요.<br />지금 바로 시작해보세요!
              </p>
              <button
                onClick={() => setRegisterOpen(true)}
                className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white"
                style={{ background: 'var(--tiffany)' }}
              >
                지금 등록하기
              </button>
            </div>
          </div>
        )}

        {/* ── Tab bar ─────────────────────────────────────────── */}
        {(!isFreelancer || isFreelancerRegistered) && (
          <>
            <div className="bg-white border-b border-gray-100 mt-4 px-4">
              <div className="flex">
                {tabs.map((tab, i) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(i)}
                    className="flex-1 py-3.5 text-xs font-semibold transition-colors relative"
                    style={{ color: activeTab === i ? 'var(--tiffany)' : '#9ca3af' }}
                  >
                    <span className="relative inline-flex items-center justify-center">
                      {tab}
                      {isFreelancer && i === 0 && pendingCount > 0 && (
                        <span className="ml-1 w-1.5 h-1.5 rounded-full bg-red-500 inline-block flex-shrink-0" />
                      )}
                    </span>
                    {activeTab === i && (
                      <div
                        className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t-full"
                        style={{ background: 'var(--tiffany)' }}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Tab content ─────────────────────────────────── */}
            <div className="px-4 py-4">
              {!isFreelancer && activeTab === 0 && <BookingsTab bookings={coupleBookings} onWriteReview={setReviewTarget} />}
              {!isFreelancer && activeTab === 1 && <MyReviewsTab reviews={myReviews} />}
              {!isFreelancer && activeTab === 2 && (
                <SavedTab
                  favorites={favorites}
                  onUnfavorite={async (freelancerId) => {
                    setFavorites(prev => prev.filter(f => f.freelancerId !== freelancerId))
                    await toggleFavorite(freelancerId)
                  }}
                />
              )}
              {isFreelancer && activeTab === 0 && (
                <BookingRequestsTab
                  requests={bookingRequests}
                  onAccept={async id => {
                    await acceptBooking(id)
                    setBookingRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'confirmed' } : r))
                  }}
                  onReject={async (id, reason) => {
                    await rejectBooking(id, reason)
                    setBookingRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'rejected' } : r))
                  }}
                />
              )}
              {isFreelancer && activeTab === 1 && freelancerProfile && (
                <ProductManagementTab
                  products={products}
                  isAvailable={freelancerProfile.isAvailable}
                  onToggleAvailability={handleToggleAvailability}
                  onAddProduct={openAddProduct}
                  onEditProduct={openEditProduct}
                  onDeleteProduct={handleDeleteProduct}
                />
              )}
              {isFreelancer && activeTab === 2 && (
                <PortfolioTab
                  portfolio={freelancerProfile?.portfolio ?? []}
                  onRegister={() => setRegisterOpen(true)}
                />
              )}
              {isFreelancer && activeTab === 3 && <ReceivedReviewsTab data={receivedReviews} />}
            </div>
          </>
        )}

        {/* ── Demo role switcher (예비부부·레거시 유저만) ─────── */}
        {user.userType !== 'vendor' && <div className="mx-4 mt-4 mb-4">
          <button
            onClick={() => setDemoMenuOpen(v => !v)}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-gray-200 text-xs text-gray-400 hover:border-gray-300 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            역할 전환 체험 (데모)
          </button>
          {demoMenuOpen && (
            <div className="mt-2 bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm">
              <button
                onClick={() => { switchRole('couple'); setActiveTab(0); setDemoMenuOpen(false) }}
                className="w-full px-4 py-3 text-left text-sm flex items-center gap-3 hover:bg-gray-50 transition-colors"
              >
                <span className="text-xl">💑</span>
                <div>
                  <p className="font-semibold text-gray-800">커플 뷰</p>
                  <p className="text-[11px] text-gray-400">예약현황 · 리뷰 · 저장목록</p>
                </div>
                {user.role === 'couple' && <Check className="w-4 h-4 ml-auto" style={{ color: 'var(--tiffany)' }} />}
              </button>
              <div className="h-px bg-gray-100" />
              <button
                onClick={() => { switchRole('freelancer'); setActiveTab(0); setDemoMenuOpen(false) }}
                className="w-full px-4 py-3 text-left text-sm flex items-center gap-3 hover:bg-gray-50 transition-colors"
              >
                <span className="text-xl">🎨</span>
                <div>
                  <p className="font-semibold text-gray-800">프리랜서 뷰</p>
                  <p className="text-[11px] text-gray-400">포트폴리오 · 예약요청 · 받은리뷰</p>
                </div>
                {user.role === 'freelancer' && <Check className="w-4 h-4 ml-auto" style={{ color: 'var(--tiffany)' }} />}
              </button>
            </div>
          )}
        </div>}
      </div>

      <BottomNav />

      {/* Review write sheet */}
      {reviewTarget && (
        <ReviewWriteSheet
          booking={reviewTarget}
          onClose={() => setReviewTarget(null)}
          onSubmitted={() => {
            setReviewTarget(null)
            loadCoupleBookings()
            loadMyReviews()
          }}
        />
      )}

      {/* Notification sheet */}
      {notifOpen && (
        <>
          <div
            className="fixed inset-0 z-[60] bg-black/40"
            onClick={() => setNotifOpen(false)}
          />
          <div className="fixed bottom-0 left-0 right-0 z-[70] bg-white rounded-t-3xl max-w-lg mx-auto max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <p className="text-sm font-bold text-gray-900">알림</p>
              <button onClick={() => setNotifOpen(false)}>
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center py-12 text-center">
                  <Bell className="w-10 h-10 text-gray-200 mb-3" />
                  <p className="text-sm text-gray-400">알림이 없어요</p>
                </div>
              ) : (
                notifications.map(n => (
                  <div
                    key={n.id}
                    className="px-5 py-4 border-b border-gray-50"
                    style={{ background: n.isRead ? 'white' : 'var(--tiffany-light)' }}
                  >
                    <p className="text-sm text-gray-800 leading-relaxed">{n.content}</p>
                    <p className="text-[10px] text-gray-400 mt-1">
                      {new Date(n.createdAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      <EditProfileSheet
        open={editOpen}
        user={user}
        onSave={updateUser}
        onClose={() => setEditOpen(false)}
      />

      <EditVendorProfileSheet
        open={editVendorOpen}
        user={user}
        freelancerProfile={freelancerProfile}
        onClose={() => setEditVendorOpen(false)}
        onSaved={reloadProfile}
      />

      {registerOpen && (
        <FreelancerRegisterFlow
          onComplete={profile => {
            saveFreelancerProfile(profile)
            setRegisterOpen(false)
            setActiveTab(0)
          }}
          onClose={() => setRegisterOpen(false)}
        />
      )}

      {editFreelancerOpen && freelancerProfile && (
        <FreelancerEditSheet
          open={editFreelancerOpen}
          profile={freelancerProfile}
          initialEditProductId={editingProductId ?? undefined}
          initialAddMode={isAddingProduct}
          onClose={() => { setEditFreelancerOpen(false); setEditingProductId(null); setIsAddingProduct(false) }}
          onSaved={() => {
            reloadProfile()
            loadProducts()
            setEditFreelancerOpen(false)
            setEditingProductId(null)
            setIsAddingProduct(false)
          }}
        />
      )}
    </div>
  )
}

// ── ProductMiniCard ───────────────────────────────────────────────────────────

function ProductMiniCard({
  product: p,
  onEdit,
  onDelete,
}: {
  product: MyProduct
  onEdit: () => void
  onDelete: () => Promise<void>
}) {
  const [deleting, setDeleting] = useState(false)
  const catMeta = CATEGORIES.find(c => c.id === p.category)

  const handleDelete = async () => {
    if (!confirm(`"${p.name}" 상품을 삭제할까요?`)) return
    setDeleting(true)
    await onDelete()
    setDeleting(false)
  }

  return (
    <div className="px-4 py-3 border-t border-gray-50 flex items-center gap-3">
      <div className="flex-1 min-w-0">
        {catMeta && (
          <span className="inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500 mb-1">
            {catMeta.emoji} {catMeta.label}
          </span>
        )}
        <p className="text-sm font-semibold text-gray-800 truncate">{p.name}</p>
        <p className="text-xs font-bold mt-0.5" style={{ color: 'var(--tiffany)' }}>
          {(p.price / 10000).toFixed(0)}만원
        </p>
      </div>
      <div className="flex gap-1 flex-shrink-0">
        <button
          onClick={onEdit}
          disabled={deleting}
          className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-40"
        >
          <Pencil className="w-3.5 h-3.5 text-gray-400" />
        </button>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-red-50 transition-colors disabled:opacity-40"
        >
          {deleting
            ? <div className="w-3.5 h-3.5 rounded-full border-2 border-red-300 border-t-transparent animate-spin" />
            : <Trash2 className="w-3.5 h-3.5 text-red-400" />
          }
        </button>
      </div>
    </div>
  )
}

// ── StatCell ─────────────────────────────────────────────────────────────────

function StatCell({ label, value, icon, highlight }: { label: string; value: string; icon?: React.ReactNode; highlight?: boolean }) {
  return (
    <div className="flex-1 flex flex-col items-center py-4 gap-1">
      <div className="flex items-center gap-1">
        {icon}
        <span className={`text-lg font-bold ${highlight ? 'text-red-500' : 'text-gray-900'}`}>{value}</span>
      </div>
      <span className={`text-[11px] ${highlight ? 'text-red-400 font-semibold' : 'text-gray-400'}`}>{label}</span>
    </div>
  )
}

// ── Couple tabs ───────────────────────────────────────────────────────────────

function isServiceDatePast(serviceDate: string): boolean {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const date = new Date(serviceDate)
  date.setHours(0, 0, 0, 0)
  return date < today
}

function BookingsTab({ bookings, onWriteReview }: { bookings: CoupleBooking[]; onWriteReview: (b: CoupleBooking) => void }) {
  if (bookings.length === 0) {
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <span className="text-4xl mb-3">📋</span>
        <p className="text-sm font-medium text-gray-600 mb-1">예약 내역이 없어요</p>
        <p className="text-xs text-gray-400">프리랜서를 찾아 예약을 신청해보세요</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {bookings.map(b => {
        const statusMeta = STATUS_META[b.status]
        const StatusIcon = {
          confirmed: CheckCircle2,
          pending: Clock,
          cancelled: XCircle,
          completed: CheckCircle2,
          rejected: XCircle,
        }[b.status]

        return (
          <div key={b.id} className="bg-white rounded-2xl border border-gray-100 p-4">
            <div className="flex items-start gap-3">
              <img src={b.freelancerAvatar || undefined} alt={b.freelancerName} className="w-11 h-11 rounded-full bg-gray-100 flex-shrink-0 object-cover" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-sm font-bold text-gray-900">{b.freelancerName}</span>
                  <span
                    className="flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: statusMeta.bg, color: statusMeta.color }}
                  >
                    <StatusIcon className="w-3 h-3" />
                    {statusMeta.label}
                  </span>
                </div>
                {b.productName && (
                  <p className="text-xs font-semibold mb-0.5" style={{ color: 'var(--tiffany)' }}>{b.productName}</p>
                )}
                <p className="text-xs text-gray-400 mb-1">
                  📅 {b.serviceDate}{b.timeNote && ` · ${b.timeNote}`}
                </p>
                {b.rejectReason && (
                  <p className="text-xs text-red-400 mb-1">거절 사유: {b.rejectReason}</p>
                )}
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-50">
                  <span className="text-xs font-bold" style={{ color: 'var(--tiffany)' }}>
                    {b.price != null
                      ? (b.price >= 10000 ? `${Math.floor(b.price / 10000)}만원` : `${b.price.toLocaleString()}원`)
                      : '금액 미정'}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-gray-400">{b.createdAt} 신청</span>
                    {(b.status === 'confirmed' || b.status === 'pending') && (
                      <Link
                        href={`/chat/booking/${b.id}`}
                        className="flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full"
                        style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
                      >
                        <MessageCircle className="w-3 h-3" />
                        채팅
                      </Link>
                    )}
                    {(b.status === 'confirmed' || b.status === 'completed') && isServiceDatePast(b.serviceDate) && !b.hasReview && (
                      <button
                        onClick={() => onWriteReview(b)}
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
                        style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
                      >
                        리뷰 작성
                      </button>
                    )}
                    {(b.status === 'confirmed' || b.status === 'completed') && b.hasReview && (
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-400">
                        리뷰 완료
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function MyReviewsTab({ reviews }: { reviews: MyWrittenReview[] }) {
  if (reviews.length === 0) {
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <span className="text-4xl mb-3">✍️</span>
        <p className="text-sm font-medium text-gray-600 mb-1">작성한 리뷰가 없어요</p>
        <p className="text-xs text-gray-400">완료된 예약에 리뷰를 남겨보세요</p>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      {reviews.map(r => {
        const catMeta = r.category ? CATEGORY_LABEL[r.category as keyof typeof CATEGORY_LABEL] : null
        return (
          <div key={r.id} className="bg-white rounded-2xl border border-gray-100 p-4">
            <div className="flex items-center gap-3 mb-3">
              <img src={r.freelancerAvatar} alt={r.freelancerName} className="w-10 h-10 rounded-full bg-gray-100 flex-shrink-0 object-cover" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-gray-900">{r.freelancerName}</span>
                  {catMeta && <span className="text-xs text-gray-400">{catMeta.emoji} {catMeta.label}</span>}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <StarRating rating={r.rating} />
                  <span className="text-[10px] text-gray-400">{r.serviceDate}</span>
                </div>
              </div>
            </div>
            {r.comment && <p className="text-sm text-gray-600 leading-relaxed">{r.comment}</p>}
          </div>
        )
      })}
    </div>
  )
}

function SavedTab({
  favorites,
  onUnfavorite,
}: {
  favorites: FavoritedFreelancer[]
  onUnfavorite: (freelancerId: string) => Promise<void>
}) {
  const [removing, setRemoving] = useState<string | null>(null)

  if (favorites.length === 0) {
    return (
      <div className="flex flex-col items-center py-12 text-center">
        <Heart className="w-10 h-10 text-gray-200 mb-3" />
        <p className="text-sm font-medium text-gray-600 mb-1">관심상품이 없어요</p>
        <p className="text-xs text-gray-400">마음에 드는 프리랜서 페이지에서 ♥를 눌러보세요</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {favorites.map(f => {
        const catMeta = CATEGORY_LABEL[f.category as keyof typeof CATEGORY_LABEL]
        const thumb = f.portfolioUrl || f.avatarUrl
        return (
          <Link
            key={f.favoriteId}
            href={`/freelancer/${f.freelancerId}`}
            className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-3 block"
          >
            <img
              src={thumb}
              alt=""
              className="w-14 h-14 rounded-xl object-cover bg-gray-100 flex-shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="text-sm font-bold text-gray-900">{f.name}</span>
                {catMeta && <span className="text-xs text-gray-400">{catMeta.emoji} {catMeta.label}</span>}
              </div>
              <p className="text-xs text-gray-400">{f.location}</p>
              <div className="flex items-center gap-2 mt-1">
                <StarRating rating={f.rating} />
                <span className="text-[10px] text-gray-400">리뷰 {f.reviewCount}</span>
                <span className="text-xs font-semibold ml-auto" style={{ color: 'var(--tiffany)' }}>
                  {f.priceMin > 0 ? `${(f.priceMin / 10000).toFixed(0)}만~` : '가격 미정'}
                </span>
              </div>
            </div>
            <button
              onClick={async e => {
                e.preventDefault()
                e.stopPropagation()
                setRemoving(f.freelancerId)
                await onUnfavorite(f.freelancerId)
                setRemoving(null)
              }}
              disabled={removing === f.freelancerId}
              className="flex-shrink-0 p-1 rounded-full hover:bg-red-50 transition-colors disabled:opacity-40"
            >
              {removing === f.freelancerId
                ? <div className="w-4 h-4 rounded-full border-2 border-red-300 border-t-transparent animate-spin" />
                : <Heart className="w-4 h-4 text-red-400 fill-red-400" />
              }
            </button>
          </Link>
        )
      })}
    </div>
  )
}

// ── Freelancer tabs ────────────────────────────────────────────────────────────

function PortfolioTab({ portfolio, onRegister }: { portfolio: string[]; onRegister: () => void }) {
  if (portfolio.length === 0) {
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <span className="text-4xl mb-3">🖼️</span>
        <p className="text-sm font-medium text-gray-600 mb-1">포트폴리오가 없어요</p>
        <p className="text-xs text-gray-400 mb-4">사진을 추가해서 나를 알려보세요</p>
        <button
          onClick={onRegister}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
          style={{ background: 'var(--tiffany)' }}
        >
          <Plus className="w-4 h-4" />
          사진 추가하기
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-1.5">
        {portfolio.map((url, i) => (
          <div key={i} className="relative rounded-xl overflow-hidden bg-gray-100" style={{ aspectRatio: '1' }}>
            <img src={url} alt="" className="w-full h-full object-cover" />
          </div>
        ))}
        <button
          className="rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-1 hover:border-gray-300 transition-colors"
          style={{ aspectRatio: '1' }}
          onClick={onRegister}
        >
          <Plus className="w-5 h-5 text-gray-300" />
          <span className="text-[10px] text-gray-300">추가</span>
        </button>
      </div>
      <p className="text-center text-[11px] text-gray-400 mt-3">{portfolio.length}/6 장</p>
    </div>
  )
}

// ── BookingRequestsTab (freelancer) ──────────────────────────────────────────

function BookingRequestsTab({
  requests,
  onAccept,
  onReject,
}: {
  requests: BookingRequest[]
  onAccept: (id: string) => Promise<void>
  onReject: (id: string, reason?: string) => Promise<void>
}) {
  const pending = requests.filter(r => r.status === 'pending')
  const confirmed = requests.filter(r => r.status === 'confirmed')
  const others = requests.filter(r => r.status !== 'pending' && r.status !== 'confirmed')

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <span className="text-4xl mb-3">📭</span>
        <p className="text-sm font-medium text-gray-600">아직 예약 요청이 없어요</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {pending.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <p className="text-xs font-bold text-gray-800">수락 대기 중</p>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white bg-red-500">
              {pending.length}건
            </span>
          </div>
          <div className="space-y-3">
            {pending.map(r => <RequestCard key={r.id} request={r} onAccept={onAccept} onReject={onReject} />)}
          </div>
        </div>
      )}
      {confirmed.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <p className="text-xs font-bold text-gray-800">확정된 예약</p>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}>
              {confirmed.length}건
            </span>
          </div>
          <div className="space-y-3">
            {confirmed.map(r => <RequestCard key={r.id} request={r} onAccept={onAccept} onReject={onReject} />)}
          </div>
        </div>
      )}
      {others.length > 0 && (
        <div>
          <p className="text-xs font-bold text-gray-500 mb-3">처리 완료</p>
          <div className="space-y-3">
            {others.map(r => <RequestCard key={r.id} request={r} onAccept={onAccept} onReject={onReject} />)}
          </div>
        </div>
      )}
    </div>
  )
}

// ── ProductManagementTab (freelancer) ─────────────────────────────────────────

function ProductManagementTab({
  products,
  isAvailable,
  onToggleAvailability,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
}: {
  products: MyProduct[]
  isAvailable: boolean
  onToggleAvailability: () => void
  onAddProduct: () => void
  onEditProduct: (id: string) => void
  onDeleteProduct: (id: string) => Promise<void>
}) {
  return (
    <div>
      {/* Availability toggle */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-bold text-gray-700">예약 상태</p>
        <button
          onClick={onToggleAvailability}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-semibold transition-colors"
          style={
            isAvailable
              ? { borderColor: 'var(--tiffany)', color: 'var(--tiffany)', background: 'var(--tiffany-light)' }
              : { borderColor: '#e5e7eb', color: '#9ca3af', background: '#f9fafb' }
          }
        >
          {isAvailable ? '● 예약가능' : '○ 예약불가'}
        </button>
      </div>

      {/* Product list */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="px-4 py-3 flex items-center justify-between border-b border-gray-50">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-gray-900">등록 상품</p>
            {products.length > 0 && (
              <span className="text-xs font-semibold px-1.5 py-0.5 rounded-full" style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}>
                {products.length}개
              </span>
            )}
          </div>
          <button
            onClick={onAddProduct}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold text-white"
            style={{ background: 'var(--tiffany)' }}
          >
            <Plus className="w-3 h-3" />
            상품 추가
          </button>
        </div>
        {products.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-xs text-gray-400 mb-2">등록된 상품이 없습니다</p>
            <button
              onClick={onAddProduct}
              className="text-xs font-semibold"
              style={{ color: 'var(--tiffany)' }}
            >
              + 첫 상품 등록하기
            </button>
          </div>
        ) : (
          products.map(p => (
            <ProductMiniCard
              key={p.id}
              product={p}
              onEdit={() => onEditProduct(p.id)}
              onDelete={() => onDeleteProduct(p.id)}
            />
          ))
        )}
      </div>
    </div>
  )
}

// ── RequestsTab (legacy, kept for reference) ──────────────────────────────────

function RequestsTab({
  requests,
  onAccept,
  onReject,
}: {
  requests: BookingRequest[]
  onAccept: (id: string) => Promise<void>
  onReject: (id: string, reason?: string) => Promise<void>
}) {
  const pending = requests.filter(r => r.status === 'pending')
  const others = requests.filter(r => r.status !== 'pending')

  return (
    <div className="space-y-4">
      {pending.length > 0 && (
        <div>
          <p className="text-xs font-bold text-gray-500 mb-2">
            새 요청{' '}
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-white text-[10px]" style={{ background: 'var(--tiffany)' }}>
              {pending.length}
            </span>
          </p>
          <div className="space-y-3">
            {pending.map(r => (
              <RequestCard key={r.id} request={r} onAccept={onAccept} onReject={onReject} />
            ))}
          </div>
        </div>
      )}
      {others.length > 0 && (
        <div>
          <p className="text-xs font-bold text-gray-500 mb-2">처리 완료</p>
          <div className="space-y-3">
            {others.map(r => (
              <RequestCard key={r.id} request={r} onAccept={onAccept} onReject={onReject} />
            ))}
          </div>
        </div>
      )}
      {requests.length === 0 && (
        <div className="flex flex-col items-center py-10 text-center">
          <span className="text-4xl mb-3">📭</span>
          <p className="text-sm font-medium text-gray-600">아직 예약 요청이 없어요</p>
        </div>
      )}
    </div>
  )
}

function RequestCard({
  request: r,
  onAccept,
  onReject,
}: {
  request: BookingRequest
  onAccept: (id: string) => Promise<void>
  onReject: (id: string, reason?: string) => Promise<void>
}) {
  const [acting, setActing] = useState(false)
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const statusMeta = STATUS_META[r.status]

  const handleAccept = async () => {
    setActing(true)
    await onAccept(r.id)
    setActing(false)
  }

  const handleRejectConfirm = async () => {
    setActing(true)
    await onReject(r.id, rejectReason.trim() || undefined)
    setActing(false)
    setRejectModalOpen(false)
    setRejectReason('')
  }

  return (
    <>
      <div className="bg-white rounded-2xl border border-gray-100 p-4">
        <div className="flex items-start gap-3">
          <img src={r.coupleAvatar} alt={r.coupleName} className="w-10 h-10 rounded-full bg-gray-100 flex-shrink-0 object-cover" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-bold text-gray-900">{r.coupleName}</span>
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                style={{ background: statusMeta.bg, color: statusMeta.color }}
              >
                {statusMeta.label}
              </span>
            </div>
            {r.productName && (
              <p className="text-xs font-semibold" style={{ color: 'var(--tiffany)' }}>{r.productName}</p>
            )}
            <p className="text-xs text-gray-400 mb-1">
              📅 {r.serviceDate}
              {r.timeNote && ` · ${r.timeNote}`}
              {' · '}{r.createdAt}
            </p>
            {r.message && (
              <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">{r.message}</p>
            )}
            {r.price && (
              <p className="text-xs font-bold mt-1" style={{ color: 'var(--tiffany)' }}>
                {r.price >= 10000 ? `${Math.floor(r.price / 10000)}만원` : `${r.price.toLocaleString()}원`}
              </p>
            )}
            {r.status === 'pending' && (
              <div className="flex gap-2 mt-3">
                <button
                  onClick={handleAccept}
                  disabled={acting}
                  className="flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 text-white transition-opacity disabled:opacity-50"
                  style={{ background: 'var(--tiffany)' }}
                >
                  <Check className="w-3.5 h-3.5" />
                  수락
                </button>
                <button
                  onClick={() => setRejectModalOpen(true)}
                  disabled={acting}
                  className="flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-gray-200 text-gray-500 transition-colors hover:bg-gray-50 disabled:opacity-50"
                >
                  <X className="w-3.5 h-3.5" />
                  거절
                </button>
              </div>
            )}
            {r.status === 'confirmed' && (
              <div className="mt-3">
                <Link
                  href={`/chat/booking/${r.id}`}
                  className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold"
                  style={{ background: 'var(--tiffany-light)', color: 'var(--tiffany)' }}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  채팅하기
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reject modal */}
      {rejectModalOpen && (
        <>
          <div className="fixed inset-0 z-[80] bg-black/40" onClick={() => setRejectModalOpen(false)} />
          <div className="fixed bottom-0 left-0 right-0 z-[90] bg-white rounded-t-3xl max-w-lg mx-auto px-5 py-5">
            <p className="text-sm font-bold text-gray-900 mb-1">예약 거절</p>
            <p className="text-xs text-gray-400 mb-3">{r.coupleName}님의 예약을 거절할까요?</p>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              거절 사유 <span className="font-normal text-gray-400">(선택사항)</span>
            </label>
            <textarea
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value.slice(0, 200))}
              rows={3}
              placeholder="거절 사유를 입력하면 커플에게 전달돼요"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none resize-none mb-1"
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
              onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.background = '#f9fafb' }}
            />
            <p className="text-right text-[10px] text-gray-400 mb-4">{rejectReason.length}/200</p>
            <div className="flex gap-2">
              <button
                onClick={() => { setRejectModalOpen(false); setRejectReason('') }}
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                취소
              </button>
              <button
                onClick={handleRejectConfirm}
                disabled={acting}
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-white bg-red-400 hover:bg-red-500 transition-colors disabled:opacity-50"
              >
                {acting ? '처리 중...' : '거절하기'}
              </button>
            </div>
          </div>
        </>
      )}
    </>
  )
}

function ReceivedReviewsTab({ data }: { data: { reviews: ReceivedReview[]; avgRating: number; total: number } }) {
  if (data.total === 0) {
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <span className="text-4xl mb-3">⭐</span>
        <p className="text-sm font-medium text-gray-600 mb-1">아직 받은 리뷰가 없어요</p>
        <p className="text-xs text-gray-400">예약을 완료하면 리뷰를 받을 수 있어요</p>
      </div>
    )
  }
  return (
    <div>
      <div
        className="rounded-2xl p-5 mb-4 text-center"
        style={{ background: 'linear-gradient(135deg, var(--tiffany-light), #E0F4FF)' }}
      >
        <p className="text-4xl font-bold text-gray-900 mb-1">{data.avgRating.toFixed(1)}</p>
        <StarRating rating={data.avgRating} size="lg" />
        <p className="text-xs text-gray-400 mt-2">총 {data.total}개 리뷰</p>
      </div>
      <div className="space-y-3">
        {data.reviews.map(r => (
          <div key={r.id} className="bg-white rounded-2xl border border-gray-100 p-4">
            <div className="flex items-center gap-3 mb-2">
              <img src={r.coupleAvatar} alt={r.coupleName} className="w-9 h-9 rounded-full bg-gray-100 flex-shrink-0 object-cover" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-900">{r.coupleName}</span>
                  <span className="text-[10px] text-gray-400">{r.createdAt}</span>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <StarRating rating={r.rating} />
                  {r.serviceDate && <span className="text-[10px] text-gray-400">{r.serviceDate}</span>}
                </div>
              </div>
            </div>
            {r.comment && <p className="text-sm text-gray-600 leading-relaxed">{r.comment}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}

// ── StarRating ─────────────────────────────────────────────────────────────────

function StarRating({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'lg' }) {
  const sz = size === 'lg' ? 'w-5 h-5' : 'w-3 h-3'
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(s => (
        <Star
          key={s}
          className={sz}
          style={{ color: s <= Math.round(rating) ? '#F59E0B' : '#e5e7eb' }}
          fill={s <= Math.round(rating) ? '#F59E0B' : '#e5e7eb'}
        />
      ))}
    </div>
  )
}

// ── ReviewWriteSheet ──────────────────────────────────────────────────────────

function ReviewWriteSheet({
  booking,
  onClose,
  onSubmitted,
}: {
  booking: CoupleBooking
  onClose: () => void
  onSubmitted: () => void
}) {
  const [rating, setRating] = useState(5)
  const [hovered, setHovered] = useState(0)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async () => {
    if (submitting) return
    setSubmitting(true)
    setError(null)
    const result = await writeReview(booking.id, rating, comment.trim())
    setSubmitting(false)
    if (result.error) {
      setError(result.error)
    } else {
      onSubmitted()
    }
  }

  const displayRating = hovered || rating

  return (
    <>
      <div className="fixed inset-0 z-[60] bg-black/40" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 z-[70] bg-white rounded-t-3xl max-w-lg mx-auto px-5 py-5">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-bold text-gray-900">리뷰 작성</p>
          <button onClick={onClose}>
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Freelancer info */}
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100">
          <img
            src={booking.freelancerAvatar || undefined}
            alt={booking.freelancerName}
            className="w-10 h-10 rounded-full bg-gray-100 object-cover flex-shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900">{booking.freelancerName}</p>
            {booking.productName && (
              <p className="text-xs font-semibold" style={{ color: 'var(--tiffany)' }}>{booking.productName}</p>
            )}
          </div>
        </div>

        {/* Star selector */}
        <p className="text-xs font-semibold text-gray-700 mb-2">별점</p>
        <div className="flex items-center gap-1 mb-5">
          {[1, 2, 3, 4, 5].map(s => (
            <button
              key={s}
              type="button"
              onClick={() => setRating(s)}
              onMouseEnter={() => setHovered(s)}
              onMouseLeave={() => setHovered(0)}
              className="p-1 transition-transform active:scale-110"
            >
              <Star
                className="w-8 h-8"
                style={{ color: s <= displayRating ? '#F59E0B' : '#e5e7eb' }}
                fill={s <= displayRating ? '#F59E0B' : '#e5e7eb'}
              />
            </button>
          ))}
          <span className="ml-2 text-sm font-bold text-gray-700">{displayRating}.0</span>
        </div>

        {/* Comment */}
        <p className="text-xs font-semibold text-gray-700 mb-1.5">후기 <span className="font-normal text-gray-400">(선택사항)</span></p>
        <textarea
          value={comment}
          onChange={e => setComment(e.target.value.slice(0, 500))}
          rows={4}
          placeholder="서비스는 어떠셨나요? 솔직한 후기를 남겨주세요 😊"
          className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 outline-none resize-none mb-1"
          onFocus={e => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.background = 'white' }}
          onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.background = '#f9fafb' }}
        />
        <p className="text-right text-[10px] text-gray-400 mb-4">{comment.length}/500</p>

        {error && (
          <p className="text-xs text-red-500 mb-3">{error}</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full py-3.5 rounded-xl text-sm font-bold text-white transition-opacity disabled:opacity-50"
          style={{ background: 'var(--tiffany)' }}
        >
          {submitting ? '제출 중...' : '리뷰 등록하기'}
        </button>
      </div>
    </>
  )
}
