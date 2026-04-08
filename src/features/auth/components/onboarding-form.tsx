'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

export function OnboardingForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (searchParams.get('signup') !== 'google') {
      return
    }

    const gtag = (window as Window & {
      gtag?: (...args: unknown[]) => void
    }).gtag

    gtag?.('event', 'sign_up', {
      method: 'google',
    })
  }, [searchParams])

  const saveAndRedirect = async () => {
    setIsSubmitting(true)
    router.push('/dashboard')
  }

  const handleSubmit = () => saveAndRedirect()

  return (
    <div className="w-[520px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-white p-10 shadow-[0_4px_32px_rgba(0,0,0,0.06),0_1px_4px_rgba(0,0,0,0.04)] mx-6">
      <div className="mb-2.5 flex items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[#EEF2FF] text-[#4F46E5]">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M9 1.5L11.39 6.33L16.74 7.11L12.87 10.89L13.78 16.22L9 13.7L4.22 16.22L5.13 10.89L1.26 7.11L6.61 6.33L9 1.5Z"
              stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="text-[18px] font-bold tracking-[-0.3px] text-[#0F1117]">
          ApplyNote에 오신 걸 환영해요
        </h1>
      </div>

      <p className="text-[13.5px] leading-[1.55] text-[#5C6370]">
        기본 설정은 나중에 언제든 변경할 수 있어요. 먼저 지원 현황 관리부터 시작해보세요.
      </p>
      <div className="mt-7 flex justify-end border-t border-[#E9ECEF] pt-5">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] bg-[#4F46E5] px-5 text-[13.5px] font-semibold text-white transition-colors duration-[150ms] hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-70"
        >
          시작하기
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 7h8M7 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}
