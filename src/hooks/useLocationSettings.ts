'use client'

import { useState, useEffect, useCallback } from 'react'

const HALL_KEY = 'wedding-app:hall-district'
const INTEREST_KEY = 'wedding-app:interest-districts'
const EVENT = 'weddingapp:location-changed'

/** WeddingHallChat에서 홀 배정 시 호출 */
export function saveHallDistrict(district: string) {
  if (typeof window === 'undefined') return
  localStorage.setItem(HALL_KEY, district)
  window.dispatchEvent(new Event(EVENT))
}

export interface LocationSettings {
  hallDistrict: string | null
  interestDistricts: string[]
  /** hallDistrict + interestDistricts 합집합 (순서 유지) */
  allDistricts: string[]
  addInterestDistrict: (d: string) => void
  removeInterestDistrict: (d: string) => void
  canAddMore: boolean
  hasAnyLocation: boolean
}

export function useLocationSettings(): LocationSettings {
  const [hallDistrict, setHallDistrict] = useState<string | null>(null)
  const [interestDistricts, setInterestDistricts] = useState<string[]>([])

  const read = useCallback(() => {
    const hall = localStorage.getItem(HALL_KEY)
    const interests = JSON.parse(localStorage.getItem(INTEREST_KEY) ?? '[]') as string[]
    setHallDistrict(hall)
    setInterestDistricts(interests)
  }, [])

  useEffect(() => {
    read()
    window.addEventListener(EVENT, read)
    window.addEventListener('storage', read)
    return () => {
      window.removeEventListener(EVENT, read)
      window.removeEventListener('storage', read)
    }
  }, [read])

  const addInterestDistrict = useCallback((district: string) => {
    const current = JSON.parse(localStorage.getItem(INTEREST_KEY) ?? '[]') as string[]
    const hall = localStorage.getItem(HALL_KEY)
    if (current.length >= 3 || current.includes(district) || district === hall) return
    const next = [...current, district]
    localStorage.setItem(INTEREST_KEY, JSON.stringify(next))
    setInterestDistricts(next)
    window.dispatchEvent(new Event(EVENT))
  }, [])

  const removeInterestDistrict = useCallback((district: string) => {
    const current = JSON.parse(localStorage.getItem(INTEREST_KEY) ?? '[]') as string[]
    const next = current.filter(d => d !== district)
    localStorage.setItem(INTEREST_KEY, JSON.stringify(next))
    setInterestDistricts(next)
    window.dispatchEvent(new Event(EVENT))
  }, [])

  const allDistricts = [
    ...(hallDistrict ? [hallDistrict] : []),
    ...interestDistricts.filter(d => d !== hallDistrict),
  ]

  return {
    hallDistrict,
    interestDistricts,
    allDistricts,
    addInterestDistrict,
    removeInterestDistrict,
    canAddMore: interestDistricts.length < 3,
    hasAnyLocation: !!(hallDistrict || interestDistricts.length > 0),
  }
}
