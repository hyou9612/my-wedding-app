'use client'

import { Search, SlidersHorizontal } from 'lucide-react'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  onFilterToggle: () => void
  filterCount: number
}

export default function SearchBar({ value, onChange, onFilterToggle, filterCount }: SearchBarProps) {
  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="이름, 지역으로 검색"
          className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:bg-white transition-colors"
          style={{ '--tw-ring-color': 'var(--tiffany)' } as React.CSSProperties}
          onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--tiffany)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--tiffany-mid)' }}
          onBlur={(e) => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.boxShadow = 'none' }}
        />
      </div>
      <button
        onClick={onFilterToggle}
        className="relative flex items-center justify-center w-11 h-11 rounded-xl border border-gray-100 bg-gray-50 transition-colors hover:bg-white"
        style={{ color: filterCount > 0 ? 'var(--tiffany)' : '#9ca3af' }}
      >
        <SlidersHorizontal className="w-4 h-4" />
        {filterCount > 0 && (
          <span
            className="absolute -top-1 -right-1 w-4 h-4 text-white text-[9px] font-bold rounded-full flex items-center justify-center"
            style={{ background: 'var(--tiffany)' }}
          >
            {filterCount}
          </span>
        )}
      </button>
    </div>
  )
}
