import { ServiceCategory, BookingStatus } from '@/types/database'

const av = (seed: string) => `https://api.dicebear.com/7.x/thumbs/svg?seed=${seed}`
const persona = (seed: string) => `https://api.dicebear.com/7.x/personas/svg?seed=${seed}`

export interface MockBooking {
  id: string
  freelancerId: string
  freelancerName: string
  freelancerAvatar: string
  category: ServiceCategory
  serviceDate: string
  status: BookingStatus
  message: string
  price: number
  createdAt: string
}

export interface MockReview {
  id: string
  freelancerId: string
  freelancerName: string
  freelancerAvatar: string
  category: ServiceCategory
  rating: number
  comment: string
  serviceDate: string
  createdAt: string
}

export interface MockBookingRequest {
  id: string
  coupleId: string
  coupleName: string
  coupleAvatar: string
  category: ServiceCategory
  serviceDate: string
  message: string
  status: BookingStatus
  createdAt: string
}

export interface MockReceivedReview {
  id: string
  coupleName: string
  coupleAvatar: string
  rating: number
  comment: string
  serviceDate: string
  createdAt: string
}

// ─── Couple's bookings ────────────────────────────────────────────────────────

export const MOCK_BOOKINGS: MockBooking[] = [
  {
    id: 'b1',
    freelancerId: '5',
    freelancerName: '정다은',
    freelancerAvatar: persona('daeun'),
    category: 'wedding_snap',
    serviceDate: '2026.06.14',
    status: 'confirmed',
    message: '6월 14일 오전 11시 인터컨티넨탈 코엑스 예식입니다. 식장 입장 30분 전 준비해주세요.',
    price: 700000,
    createdAt: '2주 전',
  },
  {
    id: 'b2',
    freelancerId: '1',
    freelancerName: '김지현',
    freelancerAvatar: persona('jihyun'),
    category: 'hair_styling',
    serviceDate: '2026.06.14',
    status: 'confirmed',
    message: '본식 당일 오전 8시 신부 헤어 스타일링 요청드립니다.',
    price: 200000,
    createdAt: '3주 전',
  },
  {
    id: 'b3',
    freelancerId: '3',
    freelancerName: '이수민',
    freelancerAvatar: persona('sumin'),
    category: 'bouquet',
    serviceDate: '2026.06.14',
    status: 'pending',
    message: '봄 느낌의 라운드 부케로 부탁드려요. 핑크&화이트 톤 원합니다.',
    price: 150000,
    createdAt: '5일 전',
  },
]

// ─── Couple's written reviews ─────────────────────────────────────────────────

export const MOCK_MY_REVIEWS: MockReview[] = [
  {
    id: 'r1',
    freelancerId: '5',
    freelancerName: '정다은',
    freelancerAvatar: persona('daeun'),
    category: 'wedding_snap',
    rating: 5,
    comment: '정말 최고였어요! 예식 내내 자연스럽게 담아주셨고, 보정도 너무 예쁘게 해주셨어요. 강력 추천합니다 💕',
    serviceDate: '2025.12.10',
    createdAt: '4개월 전',
  },
  {
    id: 'r2',
    freelancerId: '1',
    freelancerName: '김지현',
    freelancerAvatar: persona('jihyun'),
    category: 'hair_styling',
    rating: 5,
    comment: '사전 미팅부터 당일까지 꼼꼼하게 챙겨주셨어요. 헤어가 끝까지 흐트러지지 않았어요!',
    serviceDate: '2025.12.10',
    createdAt: '4개월 전',
  },
]

// ─── Freelancer's received booking requests ───────────────────────────────────

export const MOCK_BOOKING_REQUESTS: MockBookingRequest[] = [
  {
    id: 'req1',
    coupleId: 'c1',
    coupleName: '하늘빛커플',
    coupleAvatar: av('sky'),
    category: 'wedding_snap',
    serviceDate: '2026.05.03',
    message: '5월 3일 롯데호텔 예식입니다. 스냅 200컷 + 영상 30분 패키지로 문의드립니다.',
    status: 'pending',
    createdAt: '2시간 전',
  },
  {
    id: 'req2',
    coupleId: 'c2',
    coupleName: '로즈골드웨딩',
    coupleAvatar: av('rosegold'),
    category: 'wedding_snap',
    serviceDate: '2026.06.07',
    message: '6월 7일 신라호텔 예식입니다. 야외 촬영 포함 풀패키지로 부탁드립니다.',
    status: 'confirmed',
    createdAt: '3일 전',
  },
  {
    id: 'req3',
    coupleId: 'c3',
    coupleName: '노을빛커플',
    coupleAvatar: av('sunset'),
    category: 'wedding_snap',
    serviceDate: '2026.04.19',
    message: '4월 19일 더파크뷰 예식입니다. 스냅만 200컷 견적 문의드려요.',
    status: 'cancelled',
    createdAt: '1주 전',
  },
]

// ─── Freelancer's received reviews ───────────────────────────────────────────

export const MOCK_RECEIVED_REVIEWS: MockReceivedReview[] = [
  {
    id: 'rr1',
    coupleName: '봄빛커플',
    coupleAvatar: av('spring'),
    rating: 5,
    comment: '스냅 작가님이 정말 감성적으로 잘 찍어주셨어요. 보정본 받고 눈물이 날 정도로 감동이었어요.',
    serviceDate: '2026.03.15',
    createdAt: '한 달 전',
  },
  {
    id: 'rr2',
    coupleName: '준혁&민지',
    coupleAvatar: av('couple2'),
    rating: 5,
    comment: '결혼식 당일 바쁜 와중에도 신경 써주셔서 너무 좋았어요. 사진도 퀄리티 최고!',
    serviceDate: '2026.02.22',
    createdAt: '2개월 전',
  },
  {
    id: 'rr3',
    coupleName: '하늘빛커플',
    coupleAvatar: av('sky'),
    rating: 4,
    comment: '사진 잘 나왔고 납품도 빠르게 해주셨어요. 다음에 지인 추천해드릴게요.',
    serviceDate: '2026.01.18',
    createdAt: '3개월 전',
  },
  {
    id: 'rr4',
    coupleName: '은빛웨딩',
    coupleAvatar: av('silver'),
    rating: 5,
    comment: '콘셉트 미팅부터 당일까지 믿음이 가는 작가님이에요. 사진에 감성이 담겨있어요.',
    serviceDate: '2025.12.07',
    createdAt: '4개월 전',
  },
]

export const CATEGORY_LABEL: Record<ServiceCategory, { label: string; emoji: string }> = {
  hair_styling:       { label: '헤어변형',              emoji: '✂️' },
  mobile_hair_makeup: { label: '혼주 출장 헤어메이크업', emoji: '💄' },
  bouquet:            { label: '부케',                   emoji: '💐' },
  iphone_snap:        { label: '아이폰스냅',              emoji: '📱' },
  wedding_snap:       { label: '본식스냅',                emoji: '📷' },
  wedding_dvd:        { label: '본식DVD',                 emoji: '🎬' },
  video_production:   { label: '영상제작',                emoji: '🎥' },
  propose:            { label: '프로포즈',                emoji: '💍' },
}

export const STATUS_META: Record<BookingStatus, { label: string; bg: string; color: string }> = {
  pending:   { label: '대기중',  bg: '#FFF8E1', color: '#F59E0B' },
  confirmed: { label: '확정',   bg: '#E6F8F8', color: '#0ABAB5' },
  cancelled: { label: '취소',   bg: '#FEF2F2', color: '#EF4444' },
  completed: { label: '완료',   bg: '#F3F4F6', color: '#6B7280' },
  rejected:  { label: '거절됨', bg: '#FEF2F2', color: '#EF4444' },
}
