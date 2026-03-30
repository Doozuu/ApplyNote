'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createApplicationSchema, type CreateApplicationFormValues } from '../schemas/application-form-schema'
import { useCreateApplicationMutation } from '../hooks/use-create-application-mutation'
import {
  STAGE_SELECT_OPTIONS,
  SOURCE_PLATFORM_OPTIONS,
  COMPANY_GROUP_OPTIONS,
  INDUSTRY_OPTIONS,
} from '../constants/stage-options'

interface Props {
  open: boolean
  onClose: () => void
}

export function CreateApplicationDialog({ open, onClose }: Props) {
  const { mutateAsync, isPending } = useCreateApplicationMutation()
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateApplicationFormValues>({
    resolver: zodResolver(createApplicationSchema),
    defaultValues: {
      currentStage: 'planned',
      resultStatus: 'pending',
      sourcePlatform: 'other',
    },
  })

  const handleClose = () => {
    reset()
    setError(null)
    onClose()
  }

  const onSubmit = async (values: CreateApplicationFormValues) => {
    try {
      setError(null)
      await mutateAsync({
        companyName: values.companyName,
        roleName: values.roleName,
        companyGroup: values.companyGroup ?? null,
        industry: values.industry ?? null,
        employmentType: values.employmentType ?? null,
        sourcePlatform: values.sourcePlatform,
        postingUrl: values.postingUrl || null,
        currentStage: values.currentStage as import('@/constants/application-stage').ApplicationStage,
        resultStatus: values.resultStatus as import('@/constants/application-stage').ResultStatus,
        appliedAt: values.appliedAt || null,
        deadlineAt: values.deadlineAt || null,
        notes: values.notes || null,
      })
      handleClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : '저장에 실패했습니다.')
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-[rgba(15,17,23,0.5)] backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) handleClose() }}
    >
      <div
        className="relative flex max-h-[calc(100vh-80px)] w-[600px] flex-col rounded-[var(--radius-xl)] bg-white shadow-[0_24px_64px_rgba(0,0,0,0.18)]"
        style={{ animation: 'modalIn 250ms cubic-bezier(0.16,1,0.3,1)' }}
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between px-7 pt-6">
          <div>
            <h2 className="text-[18px] font-bold tracking-[-0.3px] text-[var(--color-text-primary)]">새 지원 추가</h2>
            <p className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">지원 정보를 입력해주세요</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-secondary)]"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-7 py-5">

            {/* Basic info section */}
            <p className="mb-2.5 mt-0 text-[11.5px] font-bold uppercase tracking-[0.5px] text-[var(--color-text-tertiary)]">기본 정보</p>

            <div className="mb-3 grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  회사명 <span className="text-red-500">*</span>
                </label>
                <input
                  {...register('companyName')}
                  placeholder="예: 네이버, 카카오"
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
                />
                {errors.companyName && (
                  <p className="text-[12px] text-red-500">{errors.companyName.message}</p>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  직무명 <span className="text-red-500">*</span>
                </label>
                <input
                  {...register('roleName')}
                  placeholder="예: Frontend Engineer"
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
                />
                {errors.roleName && (
                  <p className="text-[12px] text-red-500">{errors.roleName.message}</p>
                )}
              </div>
            </div>

            <div className="mb-3 grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">기업 규모</label>
                <select
                  {...register('companyGroup')}
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
                >
                  <option value="">선택</option>
                  {COMPANY_GROUP_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">산업군</label>
                <select
                  {...register('industry')}
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
                >
                  <option value="">선택</option>
                  {INDUSTRY_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-3 grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">지원 플랫폼</label>
                <select
                  {...register('sourcePlatform')}
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
                >
                  {SOURCE_PLATFORM_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">고용 형태</label>
                <select
                  {...register('employmentType')}
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
                >
                  <option value="">선택</option>
                  <option value="정규직">정규직</option>
                  <option value="계약직">계약직</option>
                  <option value="인턴">인턴</option>
                  <option value="프리랜서">프리랜서</option>
                  <option value="기타">기타</option>
                </select>
              </div>
            </div>

            <div className="mb-5 flex flex-col gap-1.5">
              <label className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">공고 URL</label>
              <input
                {...register('postingUrl')}
                type="url"
                placeholder="https://..."
                className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
              />
            </div>

            {/* Stage section */}
            <p className="mb-2.5 text-[11.5px] font-bold uppercase tracking-[0.5px] text-[var(--color-text-tertiary)]">전형 상태</p>

            <div className="mb-3 grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">현재 단계</label>
                <select
                  {...register('currentStage')}
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
                >
                  {STAGE_SELECT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">지원일</label>
                <input
                  {...register('appliedAt')}
                  type="date"
                  className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
                />
              </div>
            </div>

            <div className="mb-5 flex flex-col gap-1.5">
              <label className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">마감일</label>
              <input
                {...register('deadlineAt')}
                type="date"
                className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>

            {/* Notes */}
            <p className="mb-2.5 text-[11.5px] font-bold uppercase tracking-[0.5px] text-[var(--color-text-tertiary)]">메모</p>
            <textarea
              {...register('notes')}
              placeholder="준비 사항, 특이사항 등을 자유롭게 입력하세요"
              rows={3}
              className="w-full resize-y rounded-[var(--radius)] border border-[var(--color-border)] bg-white p-3 text-[13.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
            />

            {error && (
              <p className="mt-3 rounded-[var(--radius)] bg-red-50 px-3 py-2 text-[13px] text-red-600">{error}</p>
            )}
          </div>

          {/* Footer */}
          <div className="flex shrink-0 items-center justify-between border-t border-[var(--color-border-subtle)] px-7 py-4">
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
              disabled={isPending}
              className="h-9 rounded-[var(--radius)] bg-[var(--color-primary)] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isPending ? '저장 중...' : '저장하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
