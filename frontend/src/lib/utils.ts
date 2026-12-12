import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function cleanAdvocateName(name?: string | null): string {
  if (!name) return ''
  return name.replace(/^Adv\.?\s+/i, '').trim()
}

export function parseEnrollmentYear(enrollment?: string | null): {
  year: number | null
  experience: number | null
} {
  if (!enrollment) return { year: null, experience: null }
  const m = enrollment.trim().match(/\/(\d{4})$/)
  if (!m) return { year: null, experience: null }
  const year = Number(m[1])
  const currentYear = new Date().getFullYear()
  if (year >= 1940 && year <= currentYear) {
    return { year, experience: Math.max(0, currentYear - year) }
  }
  return { year: null, experience: null }
}
