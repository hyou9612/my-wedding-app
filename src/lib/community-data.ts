// ─── Districts ────────────────────────────────────────────────────────────────

export const SEOUL_DISTRICTS = [
  '강남구', '강동구', '강북구', '강서구', '관악구',
  '광진구', '구로구', '금천구', '노원구', '도봉구',
  '동대문구', '동작구', '마포구', '서대문구', '서초구',
  '성동구', '성북구', '송파구', '양천구', '영등포구',
  '용산구', '은평구', '종로구', '중구', '중랑구',
]

export const SEOUL_DISTRICTS_SET = new Set(SEOUL_DISTRICTS)

export const OTHER_REGIONS = [
  '경기도', '인천', '부산', '대구', '대전', '광주',
  '울산', '세종', '강원도', '충북', '충남', '전북',
  '전남', '경북', '경남', '제주',
]

export function formatDistrict(district: string | null | undefined): string {
  if (!district) return ''
  return SEOUL_DISTRICTS_SET.has(district) ? `서울 ${district}` : district
}

// ─── Post categories ──────────────────────────────────────────────────────────

export type PostCategory = '웨딩홀 후기' | '뷰티' | '스냅/DVD' | '부케/플라워' | '한복/드레스' | '자유수다'

export const POST_CATEGORIES: PostCategory[] = [
  '웨딩홀 후기', '뷰티', '스냅/DVD', '부케/플라워', '한복/드레스', '자유수다',
]

export const CATEGORY_META: Record<PostCategory, { color: string; emoji: string }> = {
  '웨딩홀 후기': { color: '#0ABAB5', emoji: '🏛️' },
  '뷰티':        { color: '#FF6B9D', emoji: '💄' },
  '스냅/DVD':    { color: '#7C5CBF', emoji: '📸' },
  '부케/플라워': { color: '#F59E0B', emoji: '💐' },
  '한복/드레스': { color: '#E8557A', emoji: '👗' },
  '자유수다':    { color: '#6B7280', emoji: '💬' },
}

// ─── Post / Comment ───────────────────────────────────────────────────────────

const av = (seed: string) => `https://api.dicebear.com/7.x/thumbs/svg?seed=${seed}`

export interface Comment {
  id: string
  author: { name: string; avatar: string }
  content: string
  timeAgo: string
  likes: number
}

export interface Post {
  id: string
  author: { name: string; avatar: string; badge?: string }
  district: string
  timeAgo: string
  title: string
  content: string
  category: PostCategory
  photos: string[]
  likes: number
  comments: Comment[]
}

export const MOCK_POSTS: Post[] = [
  {
    id: '1',
    author: { name: '봄빛커플', avatar: av('spring'), badge: '새신부' },
    district: '강남구', timeAgo: '5분 전',
    title: '강남 그랜드볼룸 웨딩 다녀왔어요!',
    content: '지난 주말 드디어 예식 마쳤어요 🎉 강남 그랜드볼룸은 홀이 넓고 음식이 정말 맛있었어요. 하객분들 반응도 최고였고, 스텝 분들도 너무 친절하셨어요. 궁금하신 거 있으시면 댓글 달아주세요!',
    category: '웨딩홀 후기',
    photos: [
      'https://images.unsplash.com/photo-1519741497674-611481863552?w=600&q=80',
      'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&q=80',
    ],
    likes: 67, comments: [
      { id: 'c1', author: { name: '준혁&민지', avatar: av('couple2') }, content: '축하드려요! 식대는 어떻게 협의하셨어요?', timeAgo: '3분 전', likes: 2 },
      { id: 'c2', author: { name: '하늘빛커플', avatar: av('sky') }, content: '사진 너무 예뻐요 ㅠㅠ 저도 여기 고민 중인데 참고할게요!', timeAgo: '1분 전', likes: 1 },
    ],
  },
  {
    id: '2',
    author: { name: '준혁&민지', avatar: av('couple2') },
    district: '서초구', timeAgo: '23분 전',
    title: '웨딩 헤어 & 메이크업 업체 추천해요 (강남/서초)',
    content: '3곳 방문하고 결정했어요. 컨셉 미팅부터 당일 케어까지 꼼꼼하게 봐주셨어요. 사전 촬영 메이크업이랑 본식 메이크업 스타일 다르게 해주시는 게 포인트였어요. 가격대도 합리적이고 원장님이 직접 해주셔서 믿음이 갔어요.',
    category: '뷰티',
    photos: ['https://images.unsplash.com/photo-1560066984-138dadb4c035?w=600&q=80'],
    likes: 45, comments: [
      { id: 'c3', author: { name: '봄빛커플', avatar: av('spring') }, content: '업체명 DM 주실 수 있어요?', timeAgo: '10분 전', likes: 5 },
      { id: 'c4', author: { name: '로즈골드웨딩', avatar: av('rosegold') }, content: '저도 궁금해요! 가격대가 어느 정도 되나요?', timeAgo: '5분 전', likes: 3 },
    ],
  },
  {
    id: '3',
    author: { name: '은빛웨딩', avatar: av('silver'), badge: '예비신랑' },
    district: '마포구', timeAgo: '1시간 전',
    title: '스냅 작가 계약 전 꼭 확인해야 할 것들',
    content: '스냅 계약하면서 많이 배웠어요. 보정본 제공 개수, RAW 파일 제공 여부, 납품 기간, 재촬영 정책 꼭 확인하세요. 저희는 계약 전에 포트폴리오에서 비슷한 스타일 사진 찾아서 "이런 느낌으로 가능하냐"고 직접 물어봤어요.',
    category: '스냅/DVD',
    photos: ['https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=600&q=80'],
    likes: 38, comments: [
      { id: 'c5', author: { name: '노을빛커플', avatar: av('sunset') }, content: 'RAW 파일 제공이 중요한 이유가 있나요?', timeAgo: '45분 전', likes: 1 },
    ],
  },
  {
    id: '4',
    author: { name: '하늘빛커플', avatar: av('sky') },
    district: '송파구', timeAgo: '2시간 전',
    title: '웨딩 부케 스타일 고르는 팁 공유해요 🌸',
    content: '꽃 어렵죠... 저는 드레스 먼저 결정하고 거기에 맞춰서 부케 스타일 골랐어요. 볼 부케, 캐스케이드 부케, 라운드 부케 중에서 슬림한 드레스엔 라운드가 잘 어울린다고 하더라고요. 플로리스트 분이랑 충분히 상담하는 게 제일 중요한 것 같아요.',
    category: '부케/플라워',
    photos: ['https://images.unsplash.com/photo-1490818387583-1baba5e638af?w=600&q=80'],
    likes: 29, comments: [
      { id: 'c6', author: { name: '은빛웨딩', avatar: av('silver') }, content: '드레스랑 같이 결정하는 게 좋겠군요. 정보 감사해요!', timeAgo: '1시간 전', likes: 2 },
      { id: 'c7', author: { name: '블루밍커플', avatar: av('blooming') }, content: '캐스케이드 부케 진짜 예쁜데 관리가 힘들다고 하더라구요', timeAgo: '30분 전', likes: 1 },
    ],
  },
  {
    id: '5',
    author: { name: '로즈골드웨딩', avatar: av('rosegold'), badge: 'D-89' },
    district: '강남구', timeAgo: '3시간 전',
    title: '드레스샵 5곳 투어 솔직 후기',
    content: '강남 드레스샵 5곳 다 가봤어요. 예약은 무조건 필수고, 첫 방문엔 가장 궁금한 스타일 3가지 정도 리스트업해 가시면 좋아요. 보정 체형 사진이 있으면 더 좋고요. 가격 네고는 되는 곳도 있고 안 되는 곳도 있어요. 같은 날 여러 곳 방문하면 체력 소모 심하니 2곳씩 나눠서 가세요.',
    category: '한복/드레스',
    photos: ['https://images.unsplash.com/photo-1537633552985-df8429e8048b?w=600&q=80'],
    likes: 52, comments: [
      { id: 'c8', author: { name: '봄빛커플', avatar: av('spring') }, content: '어느 샵이 제일 좋으셨어요?', timeAgo: '2시간 전', likes: 4 },
      { id: 'c9', author: { name: '하늘빛커플', avatar: av('sky') }, content: '2곳씩 나눠가는 꿀팁 감사해요!!', timeAgo: '1시간 전', likes: 3 },
    ],
  },
  {
    id: '6',
    author: { name: '노을빛커플', avatar: av('sunset') },
    district: '용산구', timeAgo: '5시간 전',
    title: 'D-100 현재 준비 현황 공유 🙌',
    content: '웨딩홀 O / 스드메 O / 허니문 고민중 / 예물 협의중 / 신혼집 알아보는 중 ㅠ 다들 어디까지 하셨어요? 스드메 이후에 뭘 먼저 해야 할지 우선순위 조언 부탁드려요!',
    category: '자유수다',
    photos: [],
    likes: 89, comments: [
      { id: 'c10', author: { name: '준혁&민지', avatar: av('couple2') }, content: '허니문 먼저 잡으세요! 인기 날짜 금방 차요', timeAgo: '4시간 전', likes: 12 },
      { id: 'c11', author: { name: '은빛웨딩', avatar: av('silver') }, content: '예물은 여유 있게 6개월 전쯤 시작하시면 좋아요', timeAgo: '3시간 전', likes: 7 },
      { id: 'c12', author: { name: '블루밍커플', avatar: av('blooming') }, content: '저도 D-120인데 비슷하네요ㅋㅋ 같이 힘내봐요!', timeAgo: '1시간 전', likes: 5 },
    ],
  },
  {
    id: '7',
    author: { name: '블루밍커플', avatar: av('blooming') },
    district: '강동구', timeAgo: '어제',
    title: '신라호텔 웨딩 투어 후기',
    content: '어제 신라호텔 웨딩 투어 다녀왔어요. 홀이 정말 고급스럽고 뷰가 대박이에요. 식대가 좀 있는 편인데 퀄리티가 그만큼 된다는 느낌? 담당 매니저 분이 친절하게 설명해주셔서 좋았어요.',
    category: '웨딩홀 후기',
    photos: [],
    likes: 33, comments: [
      { id: 'c13', author: { name: '하늘빛커플', avatar: av('sky') }, content: '식대 어느 정도 나왔어요?', timeAgo: '20시간 전', likes: 2 },
    ],
  },
]

// ─── Wedding Halls ────────────────────────────────────────────────────────────

export interface WeddingHall {
  id: string
  name: string
  location: string
  district: string
  members: number
  preview: string
  previewTime: string
  accent: string
  emoji: string
  pinnedNotice?: string
}

// ─── Chat Members ─────────────────────────────────────────────────────────────

export interface ChatMember {
  id: string
  name: string
  avatar: string
  badge?: string
  role: 'admin' | 'member'
  joinedAt: string
}

export const WEDDING_HALLS: WeddingHall[] = [
  { id: 'grand',      name: '강남 그랜드볼룸',      location: '서울 강남구 테헤란로', district: '강남구', members: 1234, preview: '오늘 웨딩 후 지하 레스토랑 추천드려요!', previewTime: '방금',    accent: '#0ABAB5', emoji: '💎', pinnedNotice: '📌 채팅방 이용규칙: 웨딩홀 관련 정보만 공유해주세요. 광고·홍보 금지.' },
  { id: 'coex',       name: '인터컨티넨탈 코엑스',   location: '서울 강남구 봉은사로', district: '강남구', members: 892,  preview: '주차 자리 넉넉하게 있나요?',          previewTime: '2분 전',  accent: '#C9A853', emoji: '🏨', pinnedNotice: '📌 4월 예식 커플 모여요! 식전 웨이팅 공유 환영합니다 😊' },
  { id: 'lotte',      name: '롯데호텔 서울',         location: '서울 중구 을지로',     district: '중구',   members: 1101, preview: '토요일 예식 준비 완료! 설레요 ☺️',   previewTime: '5분 전',  accent: '#E8557A', emoji: '🌹' },
  { id: 'parkview',   name: '더파크뷰 웨딩',         location: '서울 용산구 이태원로', district: '용산구', members: 756,  preview: '플로리스트 분 아시는 분 계세요?',    previewTime: '12분 전', accent: '#7C5CBF', emoji: '🌿', pinnedNotice: '📌 야외 웨딩 우천 대비 플랜B 안내: 1층 홀로 자동 전환 됩니다.' },
  { id: 'shilla',     name: '신라호텔',              location: '서울 중구 동호로',     district: '중구',   members: 1456, preview: '드레스 반납 규정이 어떻게 되나요?', previewTime: '30분 전', accent: '#4F8EFE', emoji: '✨' },
  { id: 'walkerhill', name: '워커힐 호텔앤리조트',   location: '서울 광진구 워커힐로', district: '광진구', members: 634,  preview: '야외 가든 웨딩 정말 예뻤어요!',     previewTime: '1시간 전',accent: '#2ECC71', emoji: '🌺', pinnedNotice: '📌 5월 가든 웨딩 예약 오픈! 주말 잔여석 3팀 남았어요.' },
]

export const MOCK_MEMBERS: Record<string, ChatMember[]> = {
  grand: [
    { id: 'admin', name: '채팅방 관리자', avatar: av('admin1'), role: 'admin', joinedAt: '2025.01' },
    { id: 'u2',  name: '봄빛커플',     avatar: av('spring'),   badge: '새신부',   role: 'member', joinedAt: '2025.03' },
    { id: 'u3',  name: '준혁&민지',    avatar: av('couple2'),                     role: 'member', joinedAt: '2025.03' },
    { id: 'u4',  name: '하늘빛커플',   avatar: av('sky'),      badge: 'D-45',     role: 'member', joinedAt: '2025.04' },
    { id: 'u5',  name: '로즈골드웨딩', avatar: av('rosegold'), badge: 'D-89',     role: 'member', joinedAt: '2025.02' },
    { id: 'u6',  name: '은빛웨딩',     avatar: av('silver'),   badge: '예비신랑', role: 'member', joinedAt: '2025.04' },
    { id: 'u7',  name: '노을빛커플',   avatar: av('sunset'),                      role: 'member', joinedAt: '2025.04' },
  ],
  coex: [
    { id: 'admin', name: '채팅방 관리자',   avatar: av('admin2'),    role: 'admin',  joinedAt: '2025.01' },
    { id: 'u7',  name: '샴페인커플',    avatar: av('champagne'),                   role: 'member', joinedAt: '2025.03' },
    { id: 'u8',  name: '레이스웨딩',    avatar: av('lace'),      badge: '새신부',  role: 'member', joinedAt: '2025.03' },
    { id: 'u9',  name: '다이아커플',    avatar: av('diamond'),   badge: 'D-120',   role: 'member', joinedAt: '2025.02' },
  ],
  lotte: [
    { id: 'admin', name: '채팅방 관리자', avatar: av('admin3'),  role: 'admin',  joinedAt: '2025.01' },
    { id: 'u10', name: '블루밍커플',   avatar: av('blooming'), badge: 'D-30',  role: 'member', joinedAt: '2025.04' },
    { id: 'u11', name: '스노우웨딩',   avatar: av('snow'),                     role: 'member', joinedAt: '2025.03' },
  ],
  parkview: [
    { id: 'admin', name: '채팅방 관리자', avatar: av('admin4'),   role: 'admin',  joinedAt: '2025.01' },
    { id: 'u12', name: '가든커플',     avatar: av('garden'),  badge: '새신부', role: 'member', joinedAt: '2025.03' },
    { id: 'u13', name: '미스티웨딩',   avatar: av('misty'),                    role: 'member', joinedAt: '2025.04' },
  ],
  shilla: [
    { id: 'admin', name: '채팅방 관리자',   avatar: av('admin5'),     role: 'admin',  joinedAt: '2025.01' },
    { id: 'u14', name: '클래식웨딩',    avatar: av('classic'),   badge: 'D-60',  role: 'member', joinedAt: '2025.02' },
    { id: 'u15', name: '엘레강트커플',  avatar: av('elegant'),                  role: 'member', joinedAt: '2025.03' },
  ],
  walkerhill: [
    { id: 'admin', name: '채팅방 관리자',    avatar: av('admin6'),    role: 'admin',  joinedAt: '2025.01' },
    { id: 'u16', name: '가든파티커플',   avatar: av('party'),    badge: 'D-14',  role: 'member', joinedAt: '2025.04' },
    { id: 'u17', name: '리버뷰커플',    avatar: av('river'),                    role: 'member', joinedAt: '2025.04' },
  ],
}

// ─── Chat ─────────────────────────────────────────────────────────────────────

export interface ChatMessage {
  id: string
  userId: string
  name: string
  avatar: string
  text: string
  time: string
  isMe: boolean
  type?: 'system'
  imageUrl?: string
}

export const MOCK_MESSAGES: Record<string, ChatMessage[]> = {
  grand: [
    { id: 's0', userId: 'sys', name: '', avatar: '', text: '2026년 4월 20일', time: '', isMe: false, type: 'system' },
    { id: '1', userId: 'u2', name: '봄빛커플', avatar: av('spring'), text: '안녕하세요! 내년 3월 예식 예정인데 이 채팅방 어떻게 이용하면 되나요?', time: '오전 10:23', isMe: false },
    { id: '2', userId: 'u3', name: '준혁&민지', avatar: av('couple2'), text: '저희도 3월이에요! 반가워요~ 주로 웨딩홀 관련 꿀팁 나눠요 😊', time: '오전 10:25', isMe: false },
    { id: '3', userId: 'u4', name: '하늘빛커플', avatar: av('sky'), text: '식순 진행 어떻게 하셨어요? 사회자 없이 하신 분 계세요?', time: '오전 10:31', isMe: false },
    { id: '4', userId: 'u5', name: '로즈골드웨딩', avatar: av('rosegold'), text: '사회자 없이 했는데 식 진행이 매끄럽지 않아서 추천드리진 않아요ㅠ', time: '오전 10:35', isMe: false },
    { id: 's1', userId: 'sys', name: '', avatar: '', text: '오늘', time: '', isMe: false, type: 'system' },
    { id: '5', userId: 'u6', name: '은빛웨딩', avatar: av('silver'), text: '오늘 예식장 투어 다녀왔어요! 사진보다 훨씬 예쁘더라고요 ✨', time: '오전 9:15', isMe: false },
    { id: '6', userId: 'u2', name: '봄빛커플', avatar: av('spring'), text: '저도 다음 주에 투어 예정인데 기대되네요~', time: '오전 9:20', isMe: false },
    { id: '7', userId: 'u7', name: '노을빛커플', avatar: av('sunset'), text: '식대가 얼마나 나오셨어요? 저희 견적이 너무 높게 나와서 협의 중이에요', time: '오전 10:05', isMe: false },
    { id: '8', userId: 'u3', name: '준혁&민지', avatar: av('couple2'), text: '저희는 80명 기준으로 인당 9만원 나왔어요. 약간 협의 가능하더라고요', time: '오전 10:08', isMe: false },
  ],
  coex: [
    { id: 's0', userId: 'sys', name: '', avatar: '', text: '오늘', time: '', isMe: false, type: 'system' },
    { id: '1', userId: 'u7', name: '샴페인커플', avatar: av('champagne'), text: '인터컨티넨탈 주차장이 엄청 넓더라고요 👍', time: '오전 8:30', isMe: false },
    { id: '2', userId: 'u8', name: '레이스웨딩', avatar: av('lace'), text: '주차는 200대 정도 된다고 들었어요', time: '오전 8:45', isMe: false },
    { id: '3', userId: 'u9', name: '다이아커플', avatar: av('diamond'), text: '저희 300명 예식인데 주차로 민원 없을지 걱정이에요ㅠ', time: '오전 9:00', isMe: false },
  ],
  lotte: [
    { id: 's0', userId: 'sys', name: '', avatar: '', text: '오늘', time: '', isMe: false, type: 'system' },
    { id: '1', userId: 'u10', name: '블루밍커플', avatar: av('blooming'), text: '롯데호텔 뷔페 퀄리티 어떤가요?', time: '오전 11:00', isMe: false },
    { id: '2', userId: 'u11', name: '스노우웨딩', avatar: av('snow'), text: '진짜 맛있어요! 하객들 반응이 최고였어요 😋', time: '오전 11:15', isMe: false },
  ],
  parkview: [
    { id: 's0', userId: 'sys', name: '', avatar: '', text: '오늘', time: '', isMe: false, type: 'system' },
    { id: '1', userId: 'u12', name: '가든커플', avatar: av('garden'), text: '더파크뷰 야외 공간 너무 예뻐요', time: '오전 10:00', isMe: false },
    { id: '2', userId: 'u13', name: '미스티웨딩', avatar: av('misty'), text: '비 올 때 대비 플랜 B도 있어서 안심이에요', time: '오전 10:20', isMe: false },
  ],
  shilla: [
    { id: 's0', userId: 'sys', name: '', avatar: '', text: '오늘', time: '', isMe: false, type: 'system' },
    { id: '1', userId: 'u14', name: '클래식웨딩', avatar: av('classic'), text: '신라호텔 명성 그대로네요 격이 달라요', time: '오전 9:30', isMe: false },
    { id: '2', userId: 'u15', name: '엘레강트커플', avatar: av('elegant'), text: '드레스 반납은 다음날까지 가능하다고 하더라고요', time: '오전 9:45', isMe: false },
  ],
  walkerhill: [
    { id: 's0', userId: 'sys', name: '', avatar: '', text: '오늘', time: '', isMe: false, type: 'system' },
    { id: '1', userId: 'u16', name: '가든파티커플', avatar: av('party'), text: '야외 가든 웨딩 정말 동화 같았어요 🌸', time: '오전 10:00', isMe: false },
    { id: '2', userId: 'u17', name: '리버뷰커플', avatar: av('river'), text: '한강 뷰가 정말 최고예요! 사진도 너무 잘 나왔어요', time: '오전 10:30', isMe: false },
  ],
}

// ─── Hall matching ────────────────────────────────────────────────────────────

export function matchHall(extractedName: string | null): WeddingHall {
  if (!extractedName) return WEDDING_HALLS[0]
  const lower = extractedName.toLowerCase().trim()
  const exact = WEDDING_HALLS.find(h => h.name.toLowerCase() === lower)
  if (exact) return exact
  const contains = WEDDING_HALLS.find(h => lower.includes(h.name.toLowerCase()) || h.name.toLowerCase().includes(lower))
  if (contains) return contains
  const keyword = WEDDING_HALLS.find(h =>
    h.name.toLowerCase().split(' ').some(w => w.length >= 2 && lower.includes(w)),
  )
  if (keyword) return keyword
  return { id: `custom-${lower.replace(/\s+/g, '-')}`, name: extractedName, location: '위치 정보 없음', district: '', members: 0, preview: '', previewTime: '', accent: '#0ABAB5', emoji: '💍' }
}
