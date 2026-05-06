import { Star, MapPin } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { MockFreelancer } from '@/lib/mock-data'
import { CATEGORIES } from '@/lib/mock-data'

interface FreelancerCardProps {
  freelancer: MockFreelancer
}

function formatPrice(min: number, max: number) {
  const fmt = (n: number) =>
    n >= 10000 ? `${Math.floor(n / 10000)}만` : `${n.toLocaleString()}`
  return `${fmt(min)}~${fmt(max)}원`
}

export default function FreelancerCard({ freelancer }: FreelancerCardProps) {
  const category = CATEGORIES.find((c) => c.id === freelancer.category)
  const baseId = freelancer.id.split('::')[0]

  return (
    <Link href={`/freelancer/${baseId}?category=${freelancer.category}`} className="block bg-white rounded-xl overflow-hidden active:scale-[0.98] transition-transform cursor-pointer border border-gray-100 shadow-sm">
      {/* 포트폴리오 썸네일 */}
      <div className="relative aspect-[4/3] overflow-hidden" style={{ background: 'var(--tiffany-light)' }}>
        <Image
          src={freelancer.portfolio_preview[0]}
          alt={`${freelancer.name} 포트폴리오`}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 50vw, 33vw"
        />
        {/* 카테고리 뱃지 */}
        <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm px-2 py-0.5 rounded-full flex items-center gap-1">
          <span className="text-[10px]">{category?.emoji}</span>
          <span className="text-[9px] font-semibold text-gray-600">{category?.label}</span>
        </div>
        {/* 예약마감 오버레이 */}
        {!freelancer.is_available && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="bg-white/90 text-gray-700 text-[10px] font-bold px-2.5 py-1 rounded-full">
              예약 마감
            </span>
          </div>
        )}
      </div>

      {/* 정보 */}
      <div className="p-2.5">
        <div className="flex items-start justify-between gap-1 mb-0.5">
          <span className="font-bold text-gray-900 text-xs leading-tight">{category?.label}</span>
          <div className="flex items-center gap-0.5 flex-shrink-0">
            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
            <span className="text-[10px] font-semibold text-gray-700">{freelancer.rating.toFixed(1)}</span>
          </div>
        </div>

        <p className="text-[10px] text-gray-400 mb-1">{freelancer.name}</p>

        <div className="flex items-center gap-0.5 mb-1.5">
          <MapPin className="w-2.5 h-2.5 shrink-0" style={{ color: 'var(--tiffany)' }} />
          <span className="text-[10px] text-gray-400 truncate">{freelancer.location}</span>
        </div>

        <div className="text-[10px] font-semibold" style={{ color: 'var(--tiffany)' }}>
          {formatPrice(freelancer.price_range_min, freelancer.price_range_max)}
        </div>
      </div>
    </Link>
  )
}
