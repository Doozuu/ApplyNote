'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const ROLE_OPTIONS = [
  '프론트엔드 개발자', '백엔드 개발자', '풀스택 개발자', '모바일 앱 개발자',
  '데이터 직군', 'AI / ML 직군', 'DevOps / 인프라', 'QA / 테스트',
  '프로덕트 매니저', '디자이너', '사업개발 / 전략', '서비스 운영',
  '마케팅', '세일즈', '인사 / 채용', '재무 / 회계', '경영지원', '기타',
]

const INDUSTRY_OPTIONS = [
  'IT / 소프트웨어', '플랫폼 / 인터넷 서비스', 'AI / 데이터', '게임',
  '핀테크 / 금융', '이커머스 / 리테일', '콘텐츠 / 미디어', '헬스케어 / 바이오',
  '교육 / 에듀테크', '모빌리티 / 자동차', '제조 / 산업재', '물류 / 유통',
  '광고 / 마케팅 / 에이전시', '공기업 / 공공 / 비영리', '기타',
]

const MAX_ROLES = 3
const MAX_INDUSTRIES = 2

export function OnboardingForm() {
  const router = useRouter()
  const [selectedRoles, setSelectedRoles] = useState<string[]>([])
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const toggleRole = (role: string) => {
    setSelectedRoles((prev) =>
      prev.includes(role)
        ? prev.filter((r) => r !== role)
        : prev.length < MAX_ROLES ? [...prev, role] : prev
    )
  }

  const toggleIndustry = (industry: string) => {
    setSelectedIndustries((prev) =>
      prev.includes(industry)
        ? prev.filter((i) => i !== industry)
        : prev.length < MAX_INDUSTRIES ? [...prev, industry] : prev
    )
  }

  const saveAndRedirect = async (roles: string[], industries: string[]) => {
    setIsSubmitting(true)
    await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetRoles: roles,
        targetIndustries: industries,
      }),
    })
    router.push('/dashboard')
  }

  const handleSubmit = () => saveAndRedirect(selectedRoles, selectedIndustries)
  const handleSkip = () => saveAndRedirect([], [])

  return (
    <div className="w-[520px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-white p-10 shadow-[0_4px_32px_rgba(0,0,0,0.06),0_1px_4px_rgba(0,0,0,0.04)] mx-6">
      {/* 헤더 */}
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
        목표 직무와 관심 산업군을 설정하면 지원 현황을 더 유용하게 관리할 수 있어요.
      </p>
      <p className="mb-7 mt-1 text-[12px] text-[#9DA3AE]">
        나중에 설정 페이지에서 언제든지 변경할 수 있어요.
      </p>

      {/* 목표 직무 */}
      <div className="mb-6">
        <p className="mb-1 text-[13px] font-semibold text-[#0F1117]">
          목표 직무{' '}
          <span className="ml-1 text-[12px] font-normal text-[#9DA3AE]">최대 3개</span>
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ROLE_OPTIONS.map((role) => {
            const isSelected = selectedRoles.includes(role)
            const isDisabled = !isSelected && selectedRoles.length >= MAX_ROLES
            return (
              <button
                key={role}
                type="button"
                onClick={() => toggleRole(role)}
                disabled={isDisabled}
                className={[
                  'rounded-full border px-3 py-[5px] text-[12.5px] transition-all duration-[150ms]',
                  isSelected
                    ? 'border-[#4F46E5] bg-[#EEF2FF] font-medium text-[#4F46E5]'
                    : isDisabled
                    ? 'cursor-not-allowed border-[#DEE2E6] bg-white text-[#5C6370] opacity-35'
                    : 'border-[#DEE2E6] bg-white text-[#5C6370] hover:border-[#4F46E5] hover:bg-[#EEF2FF] hover:text-[#4F46E5]',
                ].join(' ')}
              >
                {role}
              </button>
            )
          })}
        </div>
      </div>

      {/* 희망 산업군 */}
      <div className="mb-6">
        <p className="mb-1 text-[13px] font-semibold text-[#0F1117]">
          희망 산업군{' '}
          <span className="ml-1 text-[12px] font-normal text-[#9DA3AE]">최대 2개</span>
        </p>
        <div className="flex flex-wrap gap-1.5">
          {INDUSTRY_OPTIONS.map((industry) => {
            const isSelected = selectedIndustries.includes(industry)
            const isDisabled = !isSelected && selectedIndustries.length >= MAX_INDUSTRIES
            return (
              <button
                key={industry}
                type="button"
                onClick={() => toggleIndustry(industry)}
                disabled={isDisabled}
                className={[
                  'rounded-full border px-3 py-[5px] text-[12.5px] transition-all duration-[150ms]',
                  isSelected
                    ? 'border-[#4F46E5] bg-[#EEF2FF] font-medium text-[#4F46E5]'
                    : isDisabled
                    ? 'cursor-not-allowed border-[#DEE2E6] bg-white text-[#5C6370] opacity-35'
                    : 'border-[#DEE2E6] bg-white text-[#5C6370] hover:border-[#4F46E5] hover:bg-[#EEF2FF] hover:text-[#4F46E5]',
                ].join(' ')}
              >
                {industry}
              </button>
            )
          })}
        </div>
      </div>

      {/* 푸터 */}
      <div className="flex items-center justify-between border-t border-[#E9ECEF] pt-5">
        <button
          type="button"
          onClick={handleSkip}
          disabled={isSubmitting}
          className="bg-transparent p-0 text-[13px] text-[#9DA3AE] transition-colors duration-[150ms] hover:text-[#5C6370] disabled:cursor-not-allowed"
        >
          건너뛰기
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] bg-[#4F46E5] px-5 text-[13.5px] font-semibold text-white transition-colors duration-[150ms] hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-70"
        >
          완료하고 시작하기
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 7h8M7 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}
