'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { NotificationBell } from '@/features/notifications/components/notification-bell'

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

interface SettingsPageProps {
  initialName: string
  email: string
  authProvider: 'google' | 'email_link'
  targetRoles: string[]
  targetIndustries: string[]
  hasSeenDashboardGuide: boolean
}

function TagList({ items, emptyLabel }: { items: string[]; emptyLabel: string }) {
  if (items.length === 0) {
    return (
      <span className="inline-flex rounded-full border border-[var(--color-border-subtle)] px-2.5 py-1 text-[12px] text-[var(--color-text-tertiary)]">
        {emptyLabel}
      </span>
    )
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span
          key={item}
          className="inline-flex rounded-full border border-[#C7D2FE] bg-[var(--color-primary-soft)] px-2.5 py-1 text-[12px] font-medium text-[var(--color-primary)]"
        >
          {item}
        </span>
      ))}
    </div>
  )
}

export function SettingsPage({
  initialName,
  email,
  authProvider,
  targetRoles: initialRoles,
  targetIndustries: initialIndustries,
  hasSeenDashboardGuide: initialHasSeenDashboardGuide,
}: SettingsPageProps) {
  const router = useRouter()
  const [name, setName] = useState(initialName)
  const [draftName, setDraftName] = useState(initialName)
  const [targetRoles, setTargetRoles] = useState(initialRoles)
  const [targetIndustries, setTargetIndustries] = useState(initialIndustries)
  const [hasSeenDashboardGuide, setHasSeenDashboardGuide] = useState(initialHasSeenDashboardGuide)
  const [isEditingName, setIsEditingName] = useState(false)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [profileDraftRoles, setProfileDraftRoles] = useState(initialRoles)
  const [profileDraftIndustries, setProfileDraftIndustries] = useState(initialIndustries)
  const [isSavingName, setIsSavingName] = useState(false)
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [isResettingGuide, setIsResettingGuide] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)

  function toggleRole(role: string) {
    setProfileDraftRoles((prev) =>
      prev.includes(role)
        ? prev.filter((item) => item !== role)
        : prev.length < MAX_ROLES
          ? [...prev, role]
          : prev,
    )
  }

  function toggleIndustry(industry: string) {
    setProfileDraftIndustries((prev) =>
      prev.includes(industry)
        ? prev.filter((item) => item !== industry)
        : prev.length < MAX_INDUSTRIES
          ? [...prev, industry]
          : prev,
    )
  }

  async function patchProfile(input: Record<string, unknown>) {
    const response = await fetch('/api/profile', {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    const body = await response.json()

    if (!response.ok || !body.success) {
      throw new Error(body?.error?.message ?? '설정을 저장하지 못했습니다.')
    }
  }

  async function handleSaveName() {
    if (!draftName.trim()) {
      toast.error('이름을 입력해 주세요')
      return
    }

    setIsSavingName(true)

    try {
      await patchProfile({ name: draftName.trim() })
      setName(draftName.trim())
      setIsEditingName(false)
      toast.success('이름이 저장되었어요')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '이름을 저장하지 못했습니다.')
    } finally {
      setIsSavingName(false)
    }
  }

  async function handleSaveProfile() {
    setIsSavingProfile(true)

    try {
      await patchProfile({
        targetRoles: profileDraftRoles,
        targetIndustries: profileDraftIndustries,
      })
      setTargetRoles(profileDraftRoles)
      setTargetIndustries(profileDraftIndustries)
      setIsProfileModalOpen(false)
      toast.success('구직 프로필이 저장되었어요')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '구직 프로필을 저장하지 못했습니다.')
    } finally {
      setIsSavingProfile(false)
    }
  }

  async function handleResetGuide() {
    setIsResettingGuide(true)

    try {
      await patchProfile({ hasSeenDashboardGuide: false })
      setHasSeenDashboardGuide(false)
      toast.success('대시보드 가이드를 다시 볼 수 있게 설정했어요')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '가이드 설정을 변경하지 못했습니다.')
    } finally {
      setIsResettingGuide(false)
    }
  }

  async function handleLogout() {
    setIsLoggingOut(true)

    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
      const body = await response.json()

      if (!response.ok || !body.success) {
        throw new Error(body?.error?.message ?? '로그아웃에 실패했습니다.')
      }

      router.push('/login')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '로그아웃에 실패했습니다.')
      setIsLoggingOut(false)
    }
  }

  async function handleDeleteAccount() {
    setIsDeletingAccount(true)

    try {
      const response = await fetch('/api/profile', {
        method: 'DELETE',
        credentials: 'include',
      })
      const body = await response.json()

      if (!response.ok || !body.success) {
        throw new Error(body?.error?.message ?? '회원 탈퇴에 실패했습니다.')
      }

      toast.success('회원 탈퇴가 완료되었어요')
      router.push('/login')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '회원 탈퇴에 실패했습니다.')
      setIsDeletingAccount(false)
    }
  }

  return (
    <>
      <div className="sticky top-0 z-40 flex h-[64px] items-center border-b border-[var(--color-border-subtle)] bg-white px-8">
        <div className="flex-1 text-[15px] font-semibold text-[var(--color-text-primary)]">설정</div>
        <NotificationBell />
      </div>

      <div className="min-w-0 flex-1 overflow-auto bg-[var(--color-surface)] px-8 py-8">
        <div className="max-w-[680px]">
          <div className="mb-7">
            <h1 className="text-[22px] font-bold tracking-[-0.4px] text-[var(--color-text-primary)]">설정</h1>
            <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">계정과 기본 사용 환경을 관리하세요</p>
          </div>

          <section className="mb-4 overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
            <div className="border-b border-[var(--color-border-subtle)] px-5 py-3 text-[11px] font-bold uppercase tracking-[0.6px] text-[var(--color-text-tertiary)]">
              계정
            </div>

            <div className="flex items-center gap-4 border-b border-[var(--color-border-subtle)] px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium text-[var(--color-text-primary)]">이름</div>
                {isEditingName ? (
                  <input
                    aria-label="이름"
                    value={draftName}
                    onChange={(event) => setDraftName(event.target.value)}
                    className="mt-2 h-9 w-full max-w-[220px] rounded-[var(--radius-sm)] border border-[var(--color-primary)] px-3 text-[13px] text-[var(--color-text-primary)] outline-none"
                  />
                ) : (
                  <div className="mt-1 text-[13px] text-[var(--color-text-secondary)]">{name}</div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {isEditingName ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(name)
                        setIsEditingName(false)
                      }}
                      className="h-[30px] rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 text-[12.5px] text-[var(--color-text-secondary)]"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      disabled={isSavingName}
                      onClick={() => { void handleSaveName() }}
                      className="h-[30px] rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 text-[12.5px] text-[var(--color-text-secondary)] disabled:opacity-60"
                    >
                      저장
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingName(true)}
                    className="h-[30px] rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 text-[12.5px] text-[var(--color-text-secondary)]"
                  >
                    수정
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4 border-b border-[var(--color-border-subtle)] px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium text-[var(--color-text-primary)]">이메일</div>
                <div className="mt-1 text-[13px] text-[var(--color-text-secondary)]">{email}</div>
              </div>
            </div>

            <div className="flex items-center gap-4 px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium text-[var(--color-text-primary)]">로그인 방식</div>
                <div className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
                  {authProvider === 'google' ? 'Google' : '이메일 링크'}
                </div>
              </div>
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={() => { void handleLogout() }}
                className="h-[30px] rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 text-[12.5px] text-[var(--color-text-secondary)] transition-colors hover:border-[#FCA5A5] hover:bg-[var(--color-destructive-soft)] hover:text-[var(--color-destructive)] disabled:opacity-60"
              >
                로그아웃
              </button>
            </div>
          </section>

          <section className="mb-4 overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
            <div className="border-b border-[var(--color-border-subtle)] px-5 py-3 text-[11px] font-bold uppercase tracking-[0.6px] text-[var(--color-text-tertiary)]">
              구직 프로필
            </div>

            <div className="flex items-start gap-4 border-b border-[var(--color-border-subtle)] px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium text-[var(--color-text-primary)]">목표 직무</div>
                <div className="mt-2">
                  <TagList items={targetRoles} emptyLabel="아직 설정하지 않았어요" />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileDraftRoles(targetRoles)
                  setProfileDraftIndustries(targetIndustries)
                  setIsProfileModalOpen(true)
                }}
                className="h-[30px] rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 text-[12.5px] text-[var(--color-text-secondary)]"
              >
                수정
              </button>
            </div>

            <div className="flex items-start gap-4 px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium text-[var(--color-text-primary)]">희망 산업군</div>
                <div className="mt-2">
                  <TagList items={targetIndustries} emptyLabel="아직 설정하지 않았어요" />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileDraftRoles(targetRoles)
                  setProfileDraftIndustries(targetIndustries)
                  setIsProfileModalOpen(true)
                }}
                className="h-[30px] rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 text-[12.5px] text-[var(--color-text-secondary)]"
              >
                수정
              </button>
            </div>
          </section>

          <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
            <div className="border-b border-[var(--color-border-subtle)] px-5 py-3 text-[11px] font-bold uppercase tracking-[0.6px] text-[var(--color-text-tertiary)]">
              기본 설정
            </div>

            <div className="flex items-center gap-4 border-b border-[var(--color-border-subtle)] px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium text-[var(--color-text-primary)]">대시보드 가이드</div>
                <div className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
                  {hasSeenDashboardGuide ? '가입 후 가이드를 이미 확인했어요' : '다음 대시보드 진입 시 가이드가 다시 열립니다'}
                </div>
              </div>
              <button
                type="button"
                disabled={isResettingGuide}
                onClick={() => { void handleResetGuide() }}
                className="h-[30px] rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 text-[12.5px] text-[var(--color-text-secondary)] disabled:opacity-60"
              >
                가이드 다시 보기
              </button>
            </div>

            <div className="flex items-center gap-4 px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium text-[var(--color-text-primary)]">버전</div>
                <div className="mt-1 text-[13px] text-[var(--color-text-secondary)]">ApplyNote MVP</div>
              </div>
              <span className="rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-alt)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-text-tertiary)]">
                v0.1.0
              </span>
            </div>
          </section>

          <section className="mt-4 overflow-hidden rounded-[var(--radius-xl)] border border-[#FECACA] bg-white">
            <div className="border-b border-[#FEE2E2] px-5 py-3 text-[11px] font-bold uppercase tracking-[0.6px] text-[var(--color-destructive)]">
              계정 정리
            </div>

            <div className="flex items-center gap-4 px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium text-[var(--color-text-primary)]">회원 탈퇴</div>
                <div className="mt-1 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                  계정을 삭제하면 지원 현황, 자료, 일정, 알림이 모두 함께 삭제되며 복구할 수 없습니다.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(true)}
                className="h-[30px] rounded-[var(--radius-sm)] border border-[#FCA5A5] px-3 text-[12.5px] text-[var(--color-destructive)] transition-colors hover:bg-[var(--color-destructive-soft)]"
              >
                회원 탈퇴
              </button>
            </div>
          </section>
        </div>
      </div>

      {isProfileModalOpen ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/30 px-4" role="dialog" aria-modal="true" aria-label="구직 프로필 수정">
          <div className="flex max-h-[calc(100vh-80px)] w-full max-w-[540px] flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-white shadow-[0_16px_48px_rgba(0,0,0,0.14)]">
            <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-6 py-4">
              <div>
                <div className="text-[15px] font-bold text-[var(--color-text-primary)]">구직 프로필 수정</div>
                <div className="mt-1 text-[12px] text-[var(--color-text-tertiary)]">목표 직무 최대 3개, 희망 산업군 최대 2개</div>
              </div>
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(false)}
                className="text-[18px] text-[var(--color-text-tertiary)]"
              >
                ×
              </button>
            </div>

            <div className="space-y-6 overflow-y-auto px-6 py-5">
              <section>
                <div className="mb-3 text-[13px] font-semibold text-[var(--color-text-primary)]">목표 직무</div>
                <div className="flex flex-wrap gap-1.5">
                  {ROLE_OPTIONS.map((role) => {
                    const isSelected = profileDraftRoles.includes(role)
                    const isDisabled = !isSelected && profileDraftRoles.length >= MAX_ROLES

                    return (
                      <button
                        key={role}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => toggleRole(role)}
                        className={[
                          'rounded-full border px-3 py-[5px] text-[12.5px] transition-colors',
                          isSelected
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] font-medium text-[var(--color-primary)]'
                            : isDisabled
                              ? 'cursor-not-allowed border-[var(--color-border)] text-[var(--color-text-secondary)] opacity-35'
                              : 'border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)]',
                        ].join(' ')}
                      >
                        {role}
                      </button>
                    )
                  })}
                </div>
              </section>

              <section>
                <div className="mb-3 text-[13px] font-semibold text-[var(--color-text-primary)]">희망 산업군</div>
                <div className="flex flex-wrap gap-1.5">
                  {INDUSTRY_OPTIONS.map((industry) => {
                    const isSelected = profileDraftIndustries.includes(industry)
                    const isDisabled = !isSelected && profileDraftIndustries.length >= MAX_INDUSTRIES

                    return (
                      <button
                        key={industry}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => toggleIndustry(industry)}
                        className={[
                          'rounded-full border px-3 py-[5px] text-[12.5px] transition-colors',
                          isSelected
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] font-medium text-[var(--color-primary)]'
                            : isDisabled
                              ? 'cursor-not-allowed border-[var(--color-border)] text-[var(--color-text-secondary)] opacity-35'
                              : 'border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)]',
                        ].join(' ')}
                      >
                        {industry}
                      </button>
                    )
                  })}
                </div>
              </section>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--color-border-subtle)] px-6 py-4">
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(false)}
                className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] px-4 text-[13px] text-[var(--color-text-secondary)]"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isSavingProfile}
                onClick={() => { void handleSaveProfile() }}
                className="h-9 rounded-[var(--radius)] bg-[var(--color-primary)] px-4 text-[13px] font-semibold text-white disabled:opacity-60"
              >
                저장
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isDeleteModalOpen ? (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/35 px-4" role="dialog" aria-modal="true" aria-label="회원 탈퇴 확인">
          <div className="w-full max-w-[460px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-white shadow-[0_16px_48px_rgba(0,0,0,0.16)]">
            <div className="border-b border-[var(--color-border-subtle)] px-6 py-4">
              <div className="text-[16px] font-bold text-[var(--color-text-primary)]">회원 탈퇴</div>
              <div className="mt-1 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                탈퇴하면 계정과 모든 지원 데이터가 즉시 삭제되며 복구할 수 없습니다.
              </div>
            </div>

            <div className="px-6 py-5 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
              계속 진행할까요?
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--color-border-subtle)] px-6 py-4">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={isDeletingAccount}
                className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] px-4 text-[13px] text-[var(--color-text-secondary)] disabled:opacity-60"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => { void handleDeleteAccount() }}
                className="h-9 rounded-[var(--radius)] bg-[var(--color-destructive)] px-4 text-[13px] font-semibold text-white disabled:opacity-60"
              >
                탈퇴하기
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
