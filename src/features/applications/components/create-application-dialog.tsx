'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useEscapeClose } from '@/hooks/use-escape-close'
import { ResponsiveModal, ResponsiveModalBody, ResponsiveModalFooter, ResponsiveModalHeader } from '@/components/common/responsive-modal'
import { createApplicationSchema, type CreateApplicationFormInput, type CreateApplicationFormValues } from '../schemas/application-form-schema'
import { useCreateApplicationMutation } from '../hooks/use-create-application-mutation'
import { useAssetsQuery } from '../hooks/use-assets-query'
import { linkApplicationAssets } from '../api/link-application-assets'
import { parsePostingUrl, type ParsedPostingResponse } from '../api/parse-posting-url'
import { STAGE_SELECT_OPTIONS, SOURCE_PLATFORM_OPTIONS } from '../constants/stage-options'

const SAMPLE_POSTING_LINKS = [
  { label: '카카오 백엔드', url: 'sample://kakao-backend' },
  { label: '네이버 프론트엔드', url: 'sample://naver-frontend' },
  { label: '당근 프로덕트 디자이너', url: 'sample://daangn-design' },
] as const

interface Props {
  open: boolean
  onClose: () => void
  initialStep?: 'url' | 'preview' | 'direct'
  initialPostingUrlDraft?: string
  initialParsedPosting?: ParsedPostingResponse | null
  initialSelectedAssetIds?: string[]
  redirectPath?: string
}

export function CreateApplicationDialog({
  open,
  onClose,
  initialStep = 'url',
  initialPostingUrlDraft = '',
  initialParsedPosting = null,
  initialSelectedAssetIds = [],
  redirectPath = '/applications',
}: Props) {
  const isSubmittingRef = useRef(false)
  const router = useRouter()
  const { mutateAsync, isPending } = useCreateApplicationMutation()
  const { data: assets = [] } = useAssetsQuery(open)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState<'url' | 'preview' | 'direct'>(initialStep)
  const [postingUrlDraft, setPostingUrlDraft] = useState(initialPostingUrlDraft)
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>(initialSelectedAssetIds)
  const [isParsing, setIsParsing] = useState(false)
  const [parsedPosting, setParsedPosting] = useState<ParsedPostingResponse | null>(initialParsedPosting)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isValid },
  } = useForm<CreateApplicationFormInput, unknown, CreateApplicationFormValues>({
    resolver: zodResolver(createApplicationSchema),
    mode: 'onChange',
    defaultValues: {
      companyName: initialParsedPosting?.companyName ?? '',
      roleName: initialParsedPosting?.roleName ?? '',
      currentStage: 'planned',
      postingSummary: initialParsedPosting?.postingSummary ?? '',
      postingUrl: initialParsedPosting?.sourceUrl ?? initialPostingUrlDraft,
      resultStatus: 'pending',
      sourcePlatform: initialParsedPosting?.sourcePlatform ?? undefined,
    },
  })
  const directPostingUrl = watch('postingUrl')

  const handleClose = () => {
    reset()
    setError(null)
    setStep(initialStep)
    setPostingUrlDraft(initialPostingUrlDraft)
    setSelectedAssetIds(initialSelectedAssetIds)
    setParsedPosting(initialParsedPosting)
    onClose()
  }

  useEscapeClose(open, handleClose)

  const onSubmit = async (values: CreateApplicationFormValues) => {
    if (isSubmittingRef.current || isPending) {
      return
    }

    isSubmittingRef.current = true
    try {
      setError(null)
      const created = await mutateAsync({
        companyName: values.companyName,
        roleName: values.roleName,
        companyGroup: values.companyGroup ?? null,
        industry: values.industry ?? null,
        employmentType: values.employmentType ?? null,
        sourcePlatform: values.sourcePlatform,
        postingUrl: values.postingUrl || null,
        postingTitle: parsedPosting?.postingTitle ?? null,
        postingSummary: values.postingSummary || null,
        currentStage: values.currentStage as import('@/constants/application-stage').ApplicationStage,
        resultStatus: values.resultStatus as import('@/constants/application-stage').ResultStatus,
        appliedAt: values.appliedAt || null,
        notes: values.notes || null,
      })
      if (selectedAssetIds.length > 0) {
        await linkApplicationAssets(created.data.id, selectedAssetIds)
      }
      toast.success('지원이 저장되었어요')
      handleClose()
      router.push(redirectPath)
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : '저장에 실패했습니다.')
    } finally {
      isSubmittingRef.current = false
    }
  }

  const moveToDirectInput = () => {
    setValue('postingUrl', parsedPosting?.sourceUrl ?? postingUrlDraft)
    setStep('direct')
  }

  const handleParsePosting = async (sourceUrl = postingUrlDraft) => {
    try {
      setError(null)
      setIsParsing(true)
      setPostingUrlDraft(sourceUrl)
      const parsed = await parsePostingUrl(sourceUrl)
      setParsedPosting(parsed.data)
      setValue('postingUrl', parsed.data.sourceUrl)
      setValue('companyName', parsed.data.companyName ?? '')
      setValue('roleName', parsed.data.roleName ?? '')
      setValue('postingSummary', parsed.data.postingSummary ?? '')
      setValue('sourcePlatform', parsed.data.sourcePlatform)
      setStep('preview')
    } catch (e) {
      setError(e instanceof Error ? e.message : '공고를 불러오지 못했습니다.')
    } finally {
      setIsParsing(false)
    }
  }

  if (!open) return null

  return (
    <ResponsiveModal
      onClose={handleClose}
      overlayClassName="z-[200] bg-[rgba(15,17,23,0.5)] backdrop-blur-sm"
      panelClassName="shadow-[0_24px_64px_rgba(0,0,0,0.18)] md:max-h-[calc(100vh-80px)] md:w-[600px] md:rounded-[var(--radius-xl)]"
      dialogClassName="relative flex min-h-0 flex-1 flex-col"
      ariaLabel={step === 'url' ? '새 지원 추가' : step === 'preview' ? '공고를 불러왔어요' : '직접 입력'}
    >
      <div
        className="flex min-h-0 flex-1 flex-col"
        style={{ animation: 'modalIn 250ms cubic-bezier(0.16,1,0.3,1)' }}
      >
        <ResponsiveModalHeader className="flex items-start justify-between px-4 pt-5 md:px-7 md:pt-6">
          <div>
            <h2 className="text-[18px] font-bold tracking-[-0.3px] text-[var(--color-text-primary)]">
              {step === 'url' ? '새 지원 추가' : step === 'preview' ? '공고를 불러왔어요' : '직접 입력'}
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">
              {step === 'url'
                ? '공고 URL을 붙여넣으면 정보를 자동으로 가져올게요'
                : step === 'preview'
                  ? '내용을 확인하고 다음 단계로 이동해요'
                  : '기본 정보와 일정을 입력해요'}
            </p>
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
        </ResponsiveModalHeader>

        {step === 'url' ? (
          <ResponsiveModalBody className="px-7 py-6">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="url"
                  value={postingUrlDraft}
                  onChange={(e) => setPostingUrlDraft(e.target.value)}
                  placeholder="https://careers.example.com/jobs/..."
                  className={`h-[42px] w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10 ${postingUrlDraft ? 'pr-10' : ''}`}
                />
                {postingUrlDraft ? (
                  <button
                    type="button"
                    aria-label="공고 URL 삭제"
                    onClick={() => setPostingUrlDraft('')}
                    className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[14px] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
                  >
                    ×
                  </button>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => {
                  void handleParsePosting()
                }}
                disabled={isParsing}
                className="h-[42px] rounded-[var(--radius)] bg-[var(--color-primary)] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)]"
              >
                {isParsing ? '불러오는 중...' : '공고 불러오기'}
              </button>
            </div>
            <p className="mt-2 text-[12px] text-[var(--color-text-tertiary)]">사람인, 잡코리아, 원티드, 링크드인 등 주요 채용 사이트를 지원해요</p>
            <div className="mt-3 rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-3">
              <div className="mb-2 text-[12px] font-medium text-[var(--color-text-secondary)]">샘플 링크로 테스트</div>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_POSTING_LINKS.map((sample) => (
                  <button
                    key={sample.url}
                    type="button"
                    disabled={isParsing}
                    onClick={() => {
                      void handleParsePosting(sample.url)
                    }}
                    className="rounded-full border border-[var(--color-border)] bg-white px-3 py-1.5 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] disabled:opacity-60"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
            {error ? <p className="mt-3 rounded-[var(--radius)] bg-red-50 px-3 py-2 text-[13px] text-red-600">{error}</p> : null}
            <div className="mt-5 border-t border-[var(--color-border-subtle)] pt-4">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] text-[var(--color-text-secondary)]">URL이 없거나 불러오기가 안 되나요?</span>
                <button
                  type="button"
                  onClick={moveToDirectInput}
                  className="h-8 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[12.5px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)]"
                >
                  직접 입력하기
                </button>
              </div>
            </div>
          </ResponsiveModalBody>
        ) : step === 'preview' && parsedPosting ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <ResponsiveModalBody className="min-h-0 md:px-7">
              <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4">
                <div className="grid gap-3">
                  <div>
                    <p className="mb-1 text-[11.5px] font-bold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">회사명</p>
                    <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                      {parsedPosting.companyName ?? '불러오지 못했어요'}
                    </p>
                  </div>
                  <div>
                    <p className="mb-1 text-[11.5px] font-bold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">직무명</p>
                    <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                      {parsedPosting.roleName ?? '불러오지 못했어요'}
                    </p>
                  </div>
                  <div>
                    <p className="mb-1 text-[11.5px] font-bold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">공고 URL</p>
                    <p className="break-all text-[13px] text-[var(--color-text-secondary)]">{parsedPosting.sourceUrl}</p>
                  </div>
                  <div>
                    <p className="mb-1 text-[11.5px] font-bold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">지원 플랫폼</p>
                    <p className="text-[13px] text-[var(--color-text-primary)]">
                      {SOURCE_PLATFORM_OPTIONS.find((option) => option.value === parsedPosting.sourcePlatform)?.label ?? parsedPosting.sourcePlatform}
                    </p>
                  </div>
                  <div>
                    <p className="mb-1 text-[11.5px] font-bold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">공고 요약</p>
                    <p className="whitespace-pre-wrap text-[13px] leading-6 text-[var(--color-text-secondary)]">
                      {parsedPosting.postingSummary ?? '불러온 요약이 없어요. 다음 단계에서 직접 입력할 수 있어요.'}
                    </p>
                  </div>
                </div>
              </div>
            </ResponsiveModalBody>
            <ResponsiveModalFooter className="flex items-center justify-between border-t border-[var(--color-border-subtle)] md:px-7">
              <button
                type="button"
                onClick={() => setStep('url')}
                className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-4 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)]"
              >
                이전
              </button>
              <button
                type="button"
                onClick={moveToDirectInput}
                className="h-9 rounded-[var(--radius)] bg-[var(--color-primary)] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)]"
              >
                다음 단계로 이동
              </button>
            </ResponsiveModalFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <ResponsiveModalBody className="min-h-0 px-4 py-5 md:px-7">
              <p className="mb-2.5 mt-0 text-[11.5px] font-bold uppercase tracking-[0.5px] text-[var(--color-text-tertiary)]">기본 정보</p>

              <div className="mb-3 grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="create-company-name" className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                    회사명 <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="create-company-name"
                    {...register('companyName')}
                    placeholder="예: 네이버, 카카오"
                    className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
                  />
                  {errors.companyName && (
                    <p className="text-[12px] text-red-500">{errors.companyName.message}</p>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="create-role-name" className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                    직무명 <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="create-role-name"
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
                  <label htmlFor="create-source-platform" className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                    지원 플랫폼 <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="create-source-platform"
                    {...register('sourcePlatform')}
                    className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
                  >
                    <option value="">선택</option>
                    {SOURCE_PLATFORM_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  {errors.sourcePlatform && (
                    <p className="text-[12px] text-red-500">{errors.sourcePlatform.message}</p>
                  )}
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
                <div className="relative">
                  <input
                    {...register('postingUrl')}
                    type="url"
                    placeholder="https://..."
                    className={`h-[38px] w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10 ${directPostingUrl ? 'pr-10' : ''}`}
                  />
                  {directPostingUrl ? (
                    <button
                      type="button"
                      aria-label="직접 입력 공고 URL 삭제"
                      onClick={() => setValue('postingUrl', '')}
                      className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[14px] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="mb-5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">공고 요약</label>
                  {parsedPosting ? (
                    <span className="text-[11.5px] font-medium text-[var(--color-primary)]">
                      파싱 완료
                    </span>
                  ) : null}
                </div>
                <textarea
                  {...register('postingSummary')}
                  rows={3}
                  placeholder="불러온 공고 요약을 확인하고 필요한 내용을 수정하세요"
                  className="w-full resize-y rounded-[var(--radius)] border border-[var(--color-border)] bg-white p-3 text-[13.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
                />
              </div>

              <p className="mb-2.5 text-[11.5px] font-bold uppercase tracking-[0.5px] text-[var(--color-text-tertiary)]">전형 상태</p>

              <div className="mb-3 grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="create-current-stage" className="text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                    현재 단계 <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="create-current-stage"
                    {...register('currentStage')}
                    className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
                  >
                    <option value="">선택</option>
                    {STAGE_SELECT_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  {errors.currentStage && (
                    <p className="text-[12px] text-red-500">{errors.currentStage.message}</p>
                  )}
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

              <p className="mb-2.5 text-[11.5px] font-bold uppercase tracking-[0.5px] text-[var(--color-text-tertiary)]">지원 자료 연결</p>
              <div className="mb-5">
                <div className="mb-2 flex max-h-[88px] flex-wrap gap-1.5 overflow-y-auto pr-1">
                  {selectedAssetIds.map((assetId) => {
                    const asset = assets.find((item) => item.id === assetId)
                    if (!asset) return null
                    return (
                      <span key={asset.id} className="inline-flex items-center gap-1 rounded-full border border-[#C7D2FE] bg-[var(--color-primary-soft)] px-2.5 py-1 text-[12px] font-medium text-[var(--color-primary)]">
                        {asset.title}
                        <button
                          type="button"
                          onClick={() => setSelectedAssetIds((prev) => prev.filter((id) => id !== asset.id))}
                          className="text-[13px]"
                        >
                          ×
                        </button>
                      </span>
                    )
                  })}
                </div>
                <div className="rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
                  <div className="border-b border-[var(--color-border-subtle)] px-3 py-2 text-[11.5px] font-semibold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">지원 자료</div>
                  <div className="max-h-[180px] overflow-y-auto p-1.5">
                    {assets.map((asset) => {
                      const selected = selectedAssetIds.includes(asset.id)
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          aria-label={asset.title}
                          onClick={() =>
                            setSelectedAssetIds((prev) =>
                              prev.includes(asset.id) ? prev.filter((id) => id !== asset.id) : [...prev, asset.id],
                            )
                          }
                          className={`flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-left text-[13px] transition-colors ${selected ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]' : 'text-[var(--color-text-primary)] hover:bg-white'}`}
                        >
                          <span className="flex-1 truncate">{asset.title}</span>
                          <span className="text-[11px] text-[var(--color-text-tertiary)]">{asset.type}</span>
                        </button>
                      )
                    })}
                    {assets.length === 0 ? <p className="px-3 py-2 text-[12px] text-[var(--color-text-tertiary)]">연결할 자료가 없어요.</p> : null}
                  </div>
                </div>
              </div>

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
            </ResponsiveModalBody>

            <ResponsiveModalFooter className="flex items-center justify-between border-t border-[var(--color-border-subtle)] px-7">
              <button
                type="button"
                onClick={() => setStep(parsedPosting ? 'preview' : 'url')}
                disabled={isPending}
                className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-4 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] disabled:cursor-not-allowed"
              >
                {parsedPosting ? '파싱 결과로 돌아가기' : '이전'}
              </button>
              <button
                type="submit"
                disabled={isPending || !isValid}
                className="h-9 rounded-[var(--radius)] bg-[var(--color-primary)] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isPending ? '저장 중...' : '저장하기'}
              </button>
            </ResponsiveModalFooter>
          </form>
        )}
      </div>
    </ResponsiveModal>
  )
}
