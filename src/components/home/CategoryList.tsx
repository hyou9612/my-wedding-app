'use client'

import { CATEGORIES } from '@/lib/mock-data'
import { ServiceCategory } from '@/types/database'

interface CategoryListProps {
  selected: ServiceCategory | null
  onSelect: (category: ServiceCategory | null) => void
}

export default function CategoryList({ selected, onSelect }: CategoryListProps) {
  return (
    <div className="overflow-x-auto scrollbar-hide -mx-5 px-5">
      <div className="flex gap-2 w-max pb-1">
        <button
          onClick={() => onSelect(null)}
          className="flex flex-col items-center gap-1 px-3 py-2.5 rounded-xl border transition-all whitespace-nowrap min-w-[60px]"
          style={
            selected === null
              ? { background: 'var(--tiffany)', borderColor: 'var(--tiffany)', color: 'white' }
              : { background: 'white', borderColor: '#e5e7eb', color: '#6b7280' }
          }
        >
          <span className="text-base">✦</span>
          <span className="text-[10px] font-medium">전체</span>
        </button>

        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => onSelect(cat.id)}
            className="flex flex-col items-center gap-1 px-3 py-2.5 rounded-xl border transition-all whitespace-nowrap min-w-[60px]"
            style={
              selected === cat.id
                ? { background: 'var(--tiffany)', borderColor: 'var(--tiffany)', color: 'white' }
                : { background: 'white', borderColor: '#e5e7eb', color: '#6b7280' }
            }
          >
            <span className="text-base">{cat.emoji}</span>
            <span className="text-[10px] font-medium leading-tight text-center">
              {cat.label.length > 5 ? cat.label.slice(0, 5) + '…' : cat.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
