'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { NotificationBell } from '@/features/notifications/components/notification-bell'
import { MobileSidebarToggle } from '@/components/layout/mobile-sidebar-toggle'
import { useEscapeClose } from '@/hooks/use-escape-close'
import { ResponsiveModal, ResponsiveModalBody, ResponsiveModalFooter, ResponsiveModalHeader } from '@/components/common/responsive-modal'

interface SettingsPageProps {
  initialName: string
  email: string
  authProvider: 'google' | 'email'
  hasSeenDashboardGuide: boolean
}

export function SettingsPage({
  initialName,
  email,
  authProvider,
  hasSeenDashboardGuide: initialHasSeenDashboardGuide,
}: SettingsPageProps) {
  const router = useRouter()
  const [name, setName] = useState(initialName)
  const [draftName, setDraftName] = useState(initialName)
  const [hasSeenDashboardGuide, setHasSeenDashboardGuide] = useState(initialHasSeenDashboardGuide)
  const [isEditingName, setIsEditingName] = useState(false)
  const [isSavingName, setIsSavingName] = useState(false)
  const [isResettingGuide, setIsResettingGuide] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)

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

  useEscapeClose(isDeleteModalOpen, () => setIsDeleteModalOpen(false))

  return (
    <>
      <div className="flex h-auto shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] bg-white px-4 py-3 md:h-[64px] md:px-8 md:py-0">
        <div className="flex items-center gap-2.5">
          <MobileSidebarToggle />
          <div className="text-[15px] font-semibold text-[var(--color-text-primary)]">설정</div>
        </div>
        <NotificationBell />
      </div>

      <div className="min-w-0 flex-1 overflow-auto bg-[var(--color-surface)] px-4 py-4 md:px-8 md:py-8">
        <div className="max-w-[680px]">
          <div className="mb-7">
            <h1 className="text-[22px] font-bold tracking-[-0.4px] text-[var(--color-text-primary)]">설정</h1>
            <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">계정과 기본 사용 환경을 관리하세요</p>
          </div>

          <section className="mb-4 overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
            <div className="border-b border-[var(--color-border-subtle)] px-5 py-3 text-[11px] font-bold uppercase tracking-[0.6px] text-[var(--color-text-tertiary)]">
              계정
            </div>

            <div className="flex flex-wrap items-center gap-4 border-b border-[var(--color-border-subtle)] px-5 py-4">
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

            <div className="flex flex-wrap items-center gap-4 border-b border-[var(--color-border-subtle)] px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium text-[var(--color-text-primary)]">이메일</div>
                <div className="mt-1 text-[13px] text-[var(--color-text-secondary)]">{email}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium text-[var(--color-text-primary)]">로그인 방식</div>
                <div className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
                  {authProvider === 'google' ? 'Google' : '이메일'}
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

          <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
            <div className="border-b border-[var(--color-border-subtle)] px-5 py-3 text-[11px] font-bold uppercase tracking-[0.6px] text-[var(--color-text-tertiary)]">
              기본 설정
            </div>

            <div className="flex flex-wrap items-center gap-4 border-b border-[var(--color-border-subtle)] px-5 py-4">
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

            <div className="flex flex-wrap items-center gap-4 px-5 py-4">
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

      {isDeleteModalOpen ? (
        <ResponsiveModal
          onClose={() => setIsDeleteModalOpen(false)}
          overlayClassName="z-[130] bg-black/35 px-4"
          panelClassName="border border-[var(--color-border)] shadow-[0_16px_48px_rgba(0,0,0,0.16)] md:max-w-[460px] md:rounded-[var(--radius-xl)]"
          ariaLabel="회원 탈퇴 확인"
        >
            <ResponsiveModalHeader className="border-b border-[var(--color-border-subtle)]">
              <div className="text-[16px] font-bold text-[var(--color-text-primary)]">회원 탈퇴</div>
              <div className="mt-1 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                탈퇴하면 계정과 모든 지원 데이터가 즉시 삭제되며 복구할 수 없습니다.
              </div>
            </ResponsiveModalHeader>

            <ResponsiveModalBody className="text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
              계속 진행할까요?
            </ResponsiveModalBody>

            <ResponsiveModalFooter className="flex justify-end gap-2 border-t border-[var(--color-border-subtle)]">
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
            </ResponsiveModalFooter>
        </ResponsiveModal>
      ) : null}
    </>
  )
}
