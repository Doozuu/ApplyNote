'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useEscapeClose } from '@/hooks/use-escape-close'
import { ResponsiveModal, ResponsiveModalBody, ResponsiveModalFooter, ResponsiveModalHeader } from '@/components/common/responsive-modal'
import { createApplicationSchema, type CreateApplicationFormInput, type CreateApplicationFormValues } from '../schemas/application-form-schema'
import { useUpdateApplicationMutation } from '../hooks/use-update-application-mutation'
import { SOURCE_PLATFORM_OPTIONS } from '../constants/stage-options'
import type { ApplicationStage, ResultStatus } from '@/constants/application-stage'
import type { ApplicationDetail } from '../types'

interface Props {
  open: boolean
  application: ApplicationDetail
  onClose: () => void
}

export function EditApplicationDialog({ open, application, onClose }: Props) {
  const { mutateAsync, isPending } = useUpdateApplicationMutation()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = useForm<CreateApplicationFormInput, unknown, CreateApplicationFormValues>({
    resolver: zodResolver(createApplicationSchema),
    mode: 'onChange',
    defaultValues: {
      companyName: application.companyName,
      roleName: application.roleName,
      employmentType: application.employmentType ?? undefined,
      sourcePlatform: application.sourcePlatform,
      postingUrl: application.postingUrl ?? '',
      currentStage: application.currentStage,
      resultStatus: application.resultStatus,
      appliedAt: application.appliedAt ?? '',
      deadlineAt: application.deadlineAt ?? '',
      notes: application.notes ?? '',
    },
  })

  useEffect(() => {
    if (!open) return

    reset({
      companyName: application.companyName,
      roleName: application.roleName,
      employmentType: application.employmentType ?? undefined,
      sourcePlatform: application.sourcePlatform,
      postingUrl: application.postingUrl ?? '',
      currentStage: application.currentStage,
      resultStatus: application.resultStatus,
      appliedAt: application.appliedAt ?? '',
      deadlineAt: application.deadlineAt ?? '',
      notes: application.notes ?? '',
    })
    setError(null)
  }, [application, open, reset])

  const handleClose = () => {
    setError(null)
    onClose()
  }

  useEscapeClose(open, handleClose)

  if (!open) return null

  const onSubmit = async (values: CreateApplicationFormValues) => {
    try {
      setError(null)
      await mutateAsync({
        id: application.id,
        companyName: values.companyName,
        roleName: values.roleName,
        employmentType: values.employmentType ?? null,
        sourcePlatform: values.sourcePlatform,
        postingUrl: values.postingUrl || null,
        currentStage: values.currentStage as ApplicationStage | undefined,
        resultStatus: values.resultStatus as ResultStatus | undefined,
        appliedAt: values.appliedAt || null,
        deadlineAt: values.deadlineAt || null,
        notes: values.notes || null,
      })
      toast.success('지원 정보가 수정되었어요')
      handleClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : '저장에 실패했습니다.')
    }
  }

  return (
    <ResponsiveModal
      onClose={handleClose}
      overlayClassName="z-[200] bg-[rgba(15,17,23,0.5)] backdrop-blur-sm"
      panelClassName="shadow-[0_24px_64px_rgba(0,0,0,0.18)] md:max-h-[calc(100vh-80px)] md:w-[520px] md:rounded-[var(--radius-xl)]"
      dialogClassName="relative flex flex-1 flex-col"
      ariaLabel="지원 정보 편집"
    >
        <ResponsiveModalHeader className="flex items-start justify-between px-4 pt-5 md:px-7 md:pt-6">
          <div>
            <h2 className="text-[18px] font-bold tracking-[-0.3px] text-[var(--color-text-primary)]">지원 정보 편집</h2>
            <p className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">현재 지원 정보를 수정하세요</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-secondary)]"
            aria-label="편집 닫기"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </ResponsiveModalHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col overflow-hidden">
          <ResponsiveModalBody className="md:px-7">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-company-name" className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  회사명 <span className="text-red-500">*</span>
                </label>
                <input
                  id="edit-company-name"
                  {...register('companyName')}
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
                />
                {errors.companyName && <p className="text-[12px] text-red-500">{errors.companyName.message}</p>}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-role-name" className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  직무명 <span className="text-red-500">*</span>
                </label>
                <input
                  id="edit-role-name"
                  {...register('roleName')}
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
                />
                {errors.roleName && <p className="text-[12px] text-red-500">{errors.roleName.message}</p>}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-source-platform" className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  지원 플랫폼 <span className="text-red-500">*</span>
                </label>
                <select
                  id="edit-source-platform"
                  {...register('sourcePlatform')}
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
                >
                  <option value="">선택</option>
                  {SOURCE_PLATFORM_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {errors.sourcePlatform && <p className="text-[12px] text-red-500">{errors.sourcePlatform.message}</p>}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-employment-type" className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  고용 형태
                </label>
                <input
                  id="edit-employment-type"
                  {...register('employmentType')}
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-applied-at" className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  지원일
                </label>
                <input
                  id="edit-applied-at"
                  type="date"
                  {...register('appliedAt')}
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-deadline-at" className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  마감일
                </label>
                <input
                  id="edit-deadline-at"
                  type="date"
                  {...register('deadlineAt')}
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-1.5">
              <label htmlFor="edit-posting-url" className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                공고 URL
              </label>
              <input
                id="edit-posting-url"
                type="url"
                {...register('postingUrl')}
                className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
              />
              {errors.postingUrl && <p className="text-[12px] text-red-500">{errors.postingUrl.message}</p>}
            </div>

            <div className="mt-3 flex flex-col gap-1.5">
              <label htmlFor="edit-notes" className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                메모
              </label>
              <textarea
                id="edit-notes"
                rows={4}
                {...register('notes')}
                className="w-full resize-y rounded-[var(--radius)] border border-[var(--color-border)] bg-white p-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
              />
            </div>

            {error && (
              <p className="mt-3 rounded-[var(--radius)] bg-red-50 px-3 py-2 text-[13px] text-red-600">{error}</p>
            )}
          </ResponsiveModalBody>

          <ResponsiveModalFooter className="flex items-center justify-between border-t border-[var(--color-border-subtle)] md:px-7">
            <button
              type="button"
              onClick={handleClose}
              disabled={isPending}
              className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-4 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] disabled:cursor-not-allowed"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isPending || !isValid}
              className="h-9 rounded-[var(--radius)] bg-[var(--color-primary)] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isPending ? '저장 중...' : '저장'}
            </button>
          </ResponsiveModalFooter>
        </form>
    </ResponsiveModal>
  )
}
