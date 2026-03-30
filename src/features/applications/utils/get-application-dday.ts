import { differenceInCalendarDays, parseISO } from 'date-fns'

export function getApplicationDday(deadlineAt: string | null): {
  label: string | null
  cssClass: string | null
} {
  if (!deadlineAt) return { label: null, cssClass: null }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const deadline = parseISO(deadlineAt)
  deadline.setHours(0, 0, 0, 0)

  const diff = differenceInCalendarDays(deadline, today)

  if (diff < 0) return { label: `D+${Math.abs(diff)}`, cssClass: 'bg-[#F9FAFB] text-[#9CA3AF]' }
  if (diff === 0) return { label: 'D-Day', cssClass: 'bg-[#EEF2FF] text-[#4F46E5]' }
  if (diff <= 3) return { label: `D-${diff}`, cssClass: 'bg-[#FEF2F2] text-[#DC2626]' }
  if (diff <= 7) return { label: `D-${diff}`, cssClass: 'bg-[#FFFBEB] text-[#D97706]' }
  return { label: `D-${diff}`, cssClass: 'bg-[#F1F3F5] text-[#9DA3AE]' }
}

export function formatDeadlineDate(deadlineAt: string | null): string {
  if (!deadlineAt) return ''
  const date = parseISO(deadlineAt)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}.${month}.${day}`
}
