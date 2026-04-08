'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { FileText, Link2, LoaderCircle, Paperclip, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { NotificationBell } from '@/features/notifications/components/notification-bell'
import { MobileSidebarToggle } from '@/components/layout/mobile-sidebar-toggle'
import { Skeleton } from '@/components/common/loading-block'
import { ResponsiveModal, ResponsiveModalBody, ResponsiveModalHeader } from '@/components/common/responsive-modal'
import { useEscapeClose } from '@/hooks/use-escape-close'
import { queryKeys } from '@/lib/query/query-keys'
import { useApplicationDetailQuery } from '../hooks/use-application-detail-query'
import { useUpdateApplicationStageMutation } from '../hooks/use-update-application-stage-mutation'
import { useUpdateApplicationMutation } from '../hooks/use-update-application-mutation'
import { useCreateApplicationScheduleMutation } from '../hooks/use-create-application-schedule-mutation'
import { useAssetsQuery } from '../hooks/use-assets-query'
import { linkApplicationAssets } from '../api/link-application-assets'
import { StageChangeDropdown } from './stage-change-dropdown'
import { EditApplicationDialog } from './edit-application-dialog'
import { SCHEDULE_FORM_OPTIONS, getScheduleFormOption, type ScheduleFormOptionId } from '@/features/events/constants/schedule-form-options'
import { useUpdateEventMutation } from '@/features/events/hooks/use-update-event-mutation'
import { useDeleteEventMutation } from '@/features/events/hooks/use-delete-event-mutation'
import {
  STAGE_LABELS,
  getStageDisplay,
  RESULT_STATUS_LABELS,
  SOURCE_PLATFORM_LABELS,
  COMPANY_GROUP_LABELS,
} from '@/constants/application-stage'
import type { ApplicationStage } from '@/constants/application-stage'
import { differenceInCalendarDays, format } from 'date-fns'
import { ko } from 'date-fns/locale'
import { useAssetDetailQuery } from '@/features/materials/hooks/use-asset-detail-query'
import { useCreateAssetMutation } from '@/features/materials/hooks/use-create-asset-mutation'
import { useUpdateAssetMutation } from '@/features/materials/hooks/use-update-asset-mutation'
import { createSignedAssetUrl } from '@/features/materials/api/create-signed-asset-url'
import { unlinkAssetFromApplications } from '@/features/materials/api/unlink-asset-from-applications'
import { uploadAssetFile } from '@/features/materials/api/upload-asset-file'
import type { AssetType, CoverLetterItem } from '@/features/materials/types'
import type { ScheduleEvent } from '../api/get-application-detail'

interface Props {
  id: string
}

interface ViewerAsset {
  id: string
  title: string
  type: AssetType
  fileUrl: string | null
  externalUrl: string | null
}

interface CoverLetterDraftItem {
  id: string
  question: string
  answer: string
}

type CreateMode = 'upload' | 'write'

function createEmptyCoverLetterItem(): CoverLetterDraftItem {
  return {
    id: crypto.randomUUID(),
    question: '',
    answer: '',
  }
}

function parseTags(tagInput: string) {
  return tagInput
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
}

function parseScheduleDescription(description: string | null) {
  if (!description) {
    return { place: '', memo: '' }
  }

  const [place, ...rest] = description.split(' · ')

  return {
    place: place?.trim() ?? '',
    memo: rest.join(' · ').trim(),
  }
}

function getScheduleOptionIdFromEvent(event: Pick<ScheduleEvent, 'type' | 'title' | 'stage'>): ScheduleFormOptionId {
  return (
    SCHEDULE_FORM_OPTIONS.find((option) => option.eventType === event.type && option.title === event.title)?.id ??
    SCHEDULE_FORM_OPTIONS.find((option) => option.eventType === event.type && option.stage === event.stage)?.id ??
    SCHEDULE_FORM_OPTIONS.find((option) => option.eventType === event.type)?.id ??
    'custom'
  )
}

function getCurrentScheduleDefaults() {
  const now = new Date()

  return {
    date: format(now, 'yyyy-MM-dd'),
    time: format(now, 'HH:mm'),
  }
}

function parseInterviewContent(contentText: string | null) {
  if (!contentText) {
    return { interviewDate: '', interviewStage: '', review: '', nextSteps: '' }
  }

  try {
    const parsed = JSON.parse(contentText) as Record<string, string>
    return {
      interviewDate: parsed.interviewDate ?? '',
      interviewStage: parsed.interviewStage ?? '',
      review: parsed.review ?? '',
      nextSteps: parsed.nextSteps ?? '',
    }
  } catch {
    return {
      interviewDate: '',
      interviewStage: '',
      review: contentText,
      nextSteps: '',
    }
  }
}

  async function copyToClipboard(text: string, successMessage: string) {
  if (!navigator?.clipboard) {
    toast.error('복사를 지원하지 않는 환경입니다')
    return
  }

  await navigator.clipboard.writeText(text)
  toast.success(successMessage)
}

export function ApplicationDetailPage({ id }: Props) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const { data, isLoading, isError } = useApplicationDetailQuery(id)
  const { data: assets = [] } = useAssetsQuery()
  const { mutate: changeStage } = useUpdateApplicationStageMutation()
  const { mutateAsync: updateApplication, isPending: isUpdatePending } = useUpdateApplicationMutation()
  const { mutateAsync: createSchedule, isPending: isCreateSchedulePending } = useCreateApplicationScheduleMutation()
  const updateEventMutation = useUpdateEventMutation()
  const deleteEventMutation = useDeleteEventMutation()
  const createAssetMutation = useCreateAssetMutation()
  const { mutateAsync: updateAsset } = useUpdateAssetMutation()
  const [stageDropdown, setStageDropdown] = useState<{
    currentStage: ApplicationStage
    anchorRect: DOMRect
    anchorEl: HTMLElement
  } | null>(null)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isCreateAssetModalOpen, setIsCreateAssetModalOpen] = useState(false)
  const [isCreatingAsset, setIsCreatingAsset] = useState(false)
  const [createMode, setCreateMode] = useState<CreateMode>('upload')
  const [uploadType, setUploadType] = useState<AssetType>('resume')
  const [writeType, setWriteType] = useState<'cover_letter' | 'interview_note'>('cover_letter')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadTags, setUploadTags] = useState('')
  const [writeTitle, setWriteTitle] = useState('')
  const [writeTags, setWriteTags] = useState('')
  const [coverLetterItems, setCoverLetterItems] = useState<CoverLetterDraftItem[]>([createEmptyCoverLetterItem()])
  const [interviewDate, setInterviewDate] = useState('2026-03-28')
  const [interviewStage, setInterviewStage] = useState('1차 면접')
  const [interviewReview, setInterviewReview] = useState('')
  const [interviewNextSteps, setInterviewNextSteps] = useState('')
  const [notesDraft, setNotesDraft] = useState<string | null>(null)
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false)
  const [isSavingSchedule, setIsSavingSchedule] = useState(false)
  const [editingScheduleEventId, setEditingScheduleEventId] = useState<string | null>(null)
  const [scheduleType, setScheduleType] = useState<ScheduleFormOptionId>('coding_test')
  const [scheduleStartDate, setScheduleStartDate] = useState('')
  const [scheduleEndDate, setScheduleEndDate] = useState('')
  const [scheduleStartTime, setScheduleStartTime] = useState('')
  const [scheduleEndTime, setScheduleEndTime] = useState('')
  const [schedulePlace, setSchedulePlace] = useState('')
  const [scheduleMemo, setScheduleMemo] = useState('')
  const [isAssetLinkModalOpen, setIsAssetLinkModalOpen] = useState(false)
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([])
  const [viewerAsset, setViewerAsset] = useState<ViewerAsset | null>(null)
  const [viewerSignedUrl, setViewerSignedUrl] = useState<string | null>(null)
  const [isViewerEditing, setIsViewerEditing] = useState(false)
  const [viewerEditTitle, setViewerEditTitle] = useState('')
  const [viewerEditCoverLetterItems, setViewerEditCoverLetterItems] = useState<CoverLetterDraftItem[]>([])
  const [viewerEditInterviewDate, setViewerEditInterviewDate] = useState('')
  const [viewerEditInterviewStage, setViewerEditInterviewStage] = useState('')
  const [viewerEditInterviewReview, setViewerEditInterviewReview] = useState('')
  const [viewerEditInterviewNextSteps, setViewerEditInterviewNextSteps] = useState('')
  const viewerDetailQuery = useAssetDetailQuery(viewerAsset?.id ?? null)
  const application = data?.application
  const linkedAssets = data?.linkedAssets ?? []
  const scheduleEvents = data?.scheduleEvents ?? []
  const viewerDetail = viewerDetailQuery.data
  const viewerInterviewContent = parseInterviewContent(
    viewerDetail?.asset.type === 'interview_note' ? viewerDetail.asset.contentText : null,
  )

  function resetCreateAssetState() {
    setCreateMode('upload')
    setUploadType('resume')
    setWriteType('cover_letter')
    setSelectedFile(null)
    setUploadTitle('')
    setUploadTags('')
    setWriteTitle('')
    setWriteTags('')
    setCoverLetterItems([createEmptyCoverLetterItem()])
    setInterviewDate('2026-03-28')
    setInterviewStage('1차 면접')
    setInterviewReview('')
    setInterviewNextSteps('')
  }

  function openCreateAssetModal(initialMode: CreateMode = 'upload') {
    resetCreateAssetState()
    setCreateMode(initialMode)
    setIsCreateAssetModalOpen(true)
  }

  function closeCreateAssetModal() {
    setIsCreateAssetModalOpen(false)
    resetCreateAssetState()
  }

  useEscapeClose(Boolean(viewerAsset), () => {
    setViewerAsset(null)
    setViewerSignedUrl(null)
    resetViewerEditState()
  })

  useEscapeClose(isCreateAssetModalOpen, closeCreateAssetModal)
  useEscapeClose(isAssetLinkModalOpen, () => {
    setIsAssetLinkModalOpen(false)
    setSelectedAssetIds([])
  })
  useEscapeClose(isScheduleModalOpen, closeScheduleModal)

  function handleSelectedFile(file: File | null) {
    setSelectedFile(file)
    if (!uploadTitle && file) {
      setUploadTitle(file.name.replace(/\.[^/.]+$/, ''))
    }
  }

  async function handleCreateAsset() {
    if (isCreatingAsset) {
      return
    }

    setIsCreatingAsset(true)

    try {
      if (createMode === 'upload') {
        const uploadedFilePath = selectedFile ? await uploadAssetFile(selectedFile) : undefined
        await createAssetMutation.mutateAsync({
          type: uploadType,
          title: uploadTitle.trim(),
          fileUrl: uploadedFilePath,
          tags: parseTags(uploadTags),
          linkedApplicationIds: [id],
        })
      } else if (writeType === 'cover_letter') {
        await createAssetMutation.mutateAsync({
          type: 'cover_letter',
          title: writeTitle.trim(),
          tags: parseTags(writeTags),
          linkedApplicationIds: [id],
          coverLetterItems: coverLetterItems
            .map((item) => ({
              question: item.question.trim(),
              answer: item.answer.trim(),
            }))
            .filter((item) => item.question && item.answer),
        })
      } else {
        await createAssetMutation.mutateAsync({
          type: 'interview_note',
          title: writeTitle.trim(),
          tags: parseTags(writeTags),
          linkedApplicationIds: [id],
          contentText: JSON.stringify({
            interviewDate,
            interviewStage,
            review: interviewReview.trim(),
            nextSteps: interviewNextSteps.trim(),
          }),
        })
      }

      await queryClient.invalidateQueries({ queryKey: queryKeys.applications.detail(id) })
      toast.success('지원 자료가 생성되었어요')
      closeCreateAssetModal()
    } finally {
      setIsCreatingAsset(false)
    }
  }
  const currentNotes = notesDraft ?? application?.notes ?? ''

  function formatDate(dateStr: string | null) {
    if (!dateStr) return '—'
    try {
      return format(new Date(dateStr), 'yyyy.MM.dd', { locale: ko })
    } catch {
      return '—'
    }
  }

  function formatDateSub(dateStr: string | null) {
    if (!dateStr) return '—'
    const diff = differenceInCalendarDays(new Date(), new Date(dateStr))
    if (diff === 0) return '오늘'
    if (diff > 0) return `${diff}일 전`
    return `D-${Math.abs(diff)}`
  }

  function formatEventDate(startAt: string, endAt: string | null, allDay: boolean) {
    try {
      if (allDay) {
        const start = format(new Date(startAt), 'yyyy. M. d', { locale: ko })
        if (!endAt) return start
        const end = format(new Date(endAt), 'yyyy. M. d', { locale: ko })
        return `${start} - ${end}`
      }

      const start = format(new Date(startAt), 'yyyy. M. d HH:mm', { locale: ko })
      if (!endAt) return start
      const end = format(new Date(endAt), 'yyyy. M. d HH:mm', { locale: ko })
      return `${start} - ${end}`
    } catch {
      return '일정 미정'
    }
  }

  function formatEventDday(startAt: string, endAt: string | null) {
    const targetDate = endAt ?? startAt
    const diff = differenceInCalendarDays(new Date(targetDate), new Date())
    if (diff < 0) return null
    if (diff === 0) return 'D-Day'
    return `D-${diff}`
  }

  function resetScheduleForm() {
    const defaults = getCurrentScheduleDefaults()
    setEditingScheduleEventId(null)
    setScheduleType('coding_test')
    setScheduleStartDate(defaults.date)
    setScheduleEndDate('')
    setScheduleStartTime(defaults.time)
    setScheduleEndTime('')
    setSchedulePlace('')
    setScheduleMemo('')
  }

  function openCreateScheduleModal() {
    resetScheduleForm()
    setIsScheduleModalOpen(true)
  }

  function openEditScheduleModal(event: ScheduleEvent) {
    const parsedDescription = parseScheduleDescription(event.description)

    setEditingScheduleEventId(event.id)
    setScheduleType(getScheduleOptionIdFromEvent(event))
    setScheduleStartDate(format(new Date(event.startAt), 'yyyy-MM-dd'))
    setScheduleEndDate(event.endAt ? format(new Date(event.endAt), 'yyyy-MM-dd') : '')
    setScheduleStartTime(event.allDay ? '' : format(new Date(event.startAt), 'HH:mm'))
    setScheduleEndTime(event.endAt && !event.allDay ? format(new Date(event.endAt), 'HH:mm') : '')
    setSchedulePlace(parsedDescription.place)
    setScheduleMemo(parsedDescription.memo)
    setIsScheduleModalOpen(true)
  }

  function closeScheduleModal() {
    setIsScheduleModalOpen(false)
    resetScheduleForm()
  }

  function getAssetTypeLabel(type: string) {
    switch (type) {
      case 'resume':
        return '이력서'
      case 'cover_letter':
        return '자기소개서'
      case 'portfolio':
        return '포트폴리오'
      case 'assignment':
        return '과제'
      case 'interview_note':
        return '면접 노트'
      default:
        return '자료'
    }
  }

  function resetViewerEditState() {
    setIsViewerEditing(false)
    setViewerEditTitle('')
    setViewerEditCoverLetterItems([])
    setViewerEditInterviewDate('')
    setViewerEditInterviewStage('')
    setViewerEditInterviewReview('')
    setViewerEditInterviewNextSteps('')
  }

  function updateCreateCoverLetterItem(itemId: string, key: 'question' | 'answer', value: string) {
    setCoverLetterItems((prev) => prev.map((item) => (item.id === itemId ? { ...item, [key]: value } : item)))
  }

  function removeCreateCoverLetterItem(itemId: string) {
    setCoverLetterItems((prev) => {
      const next = prev.filter((item) => item.id !== itemId)
      return next.length > 0 ? next : [createEmptyCoverLetterItem()]
    })
  }

  function addCreateCoverLetterItem() {
    setCoverLetterItems((prev) => [...prev, createEmptyCoverLetterItem()])
  }

  function updateViewerCoverLetterItem(id: string, key: 'question' | 'answer', value: string) {
    setViewerEditCoverLetterItems((prev) => prev.map((item) => (item.id === id ? { ...item, [key]: value } : item)))
  }

  function removeViewerCoverLetterItem(id: string) {
    setViewerEditCoverLetterItems((prev) => {
      const next = prev.filter((item) => item.id !== id)
      return next.length > 0 ? next : [createEmptyCoverLetterItem()]
    })
  }

  function addViewerCoverLetterItem() {
    setViewerEditCoverLetterItems((prev) => [...prev, createEmptyCoverLetterItem()])
  }

  async function openAssetViewer(asset: ViewerAsset) {
    resetViewerEditState()
    setViewerAsset(asset)

    if (asset.fileUrl) {
      try {
        setViewerSignedUrl(await createSignedAssetUrl(asset.fileUrl))
      } catch {
        setViewerSignedUrl(null)
      }
      return
    }

    setViewerSignedUrl(asset.externalUrl)
  }

  async function handleSaveViewerEdits() {
    if (!viewerAsset || !viewerDetail?.asset) {
      return
    }

    if (viewerDetail.asset.type === 'cover_letter') {
      await updateAsset({
        id: viewerAsset.id,
        input: {
          title: viewerEditTitle.trim(),
          coverLetterItems: viewerEditCoverLetterItems
            .map((item) => ({
              question: item.question.trim(),
              answer: item.answer.trim(),
            }))
            .filter((item) => item.question && item.answer),
        },
      })
    } else if (viewerDetail.asset.type === 'interview_note') {
      await updateAsset({
        id: viewerAsset.id,
        input: {
          title: viewerEditTitle.trim(),
          contentText: JSON.stringify({
            interviewDate: viewerEditInterviewDate,
            interviewStage: viewerEditInterviewStage,
            review: viewerEditInterviewReview.trim(),
            nextSteps: viewerEditInterviewNextSteps.trim(),
          }),
        },
      })
    }

    toast.success('지원 자료가 수정되었어요')
    setIsViewerEditing(false)
  }

  async function handleDownloadViewerAsset() {
    if (!viewerAsset) {
      return
    }

    const sourceUrl =
      viewerSignedUrl ??
      (viewerAsset.fileUrl ? await createSignedAssetUrl(viewerAsset.fileUrl) : viewerAsset.externalUrl)

    if (!sourceUrl) {
      return
    }

    const response = await fetch(sourceUrl)
    const blob = await response.blob()
    const objectUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const fileName =
      viewerAsset.fileUrl?.split('/').pop() ??
      viewerAsset.externalUrl?.split('/').pop() ??
      `${viewerAsset.title}.file`

    link.href = objectUrl
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(objectUrl)
  }

  async function handleLinkAssets() {
    if (selectedAssetIds.length === 0) {
      return
    }

    await linkApplicationAssets(id, selectedAssetIds)
    await queryClient.invalidateQueries({ queryKey: queryKeys.applications.detail(id) })
    toast.success('지원 자료가 연결되었어요')
    setIsAssetLinkModalOpen(false)
    setSelectedAssetIds([])
  }

  async function handleUnlinkAsset(assetId: string) {
    const shouldUnlink = window.confirm('이 자료 연결을 해제할까요?')

    if (!shouldUnlink) {
      return
    }

    await unlinkAssetFromApplications(assetId, [id])
    await queryClient.invalidateQueries({ queryKey: queryKeys.applications.detail(id) })
    toast.success('지원 자료 연결이 해제되었어요')
  }

  async function handleSaveSchedule() {
    if (isSavingSchedule || isCreateSchedulePending || updateEventMutation.isPending) {
      return
    }

    if (!scheduleStartDate || !scheduleStartTime) {
      toast.error('시작 날짜와 시간을 입력해주세요')
      return
    }

    if (scheduleEndDate && scheduleEndDate < scheduleStartDate) {
      toast.error('종료 날짜는 시작 날짜보다 빠를 수 없어요')
      return
    }

    const scheduleOption = getScheduleFormOption(scheduleType)
    const startAt = new Date(`${scheduleStartDate}T${scheduleStartTime}:00`).toISOString()
    const resolvedEndDate = scheduleEndDate || (scheduleEndTime ? scheduleStartDate : '')
    const resolvedEndTime = scheduleEndTime || (scheduleEndDate ? scheduleStartTime : '')
    const endAt = resolvedEndDate && resolvedEndTime
      ? new Date(`${resolvedEndDate}T${resolvedEndTime}:00`).toISOString()
      : editingScheduleEventId
        ? null
        : undefined

    if (endAt && new Date(endAt) < new Date(startAt)) {
      toast.error('종료 시점은 시작 시점보다 빠를 수 없어요')
      return
    }

    const input = {
      title: scheduleOption.title,
      type: scheduleOption.eventType,
      startAt,
      endAt,
      description: [schedulePlace.trim(), scheduleMemo.trim()].filter(Boolean).join(' · ') || undefined,
      stage: scheduleOption.stage,
    }

    setIsSavingSchedule(true)
    try {
      if (editingScheduleEventId) {
        await updateEventMutation.mutateAsync({
          id: editingScheduleEventId,
          input,
        })
        await queryClient.invalidateQueries({ queryKey: queryKeys.applications.detail(id) })
        toast.success('일정이 수정되었어요')
      } else {
        await createSchedule({
          applicationId: id,
          ...input,
          stage: input.stage ?? undefined,
        })
        toast.success('일정이 추가되었어요')
      }

      closeScheduleModal()
    } finally {
      setIsSavingSchedule(false)
    }
  }

  async function handleDeleteSchedule(eventId: string) {
    const shouldDelete = window.confirm('이 일정을 삭제할까요?')

    if (!shouldDelete) {
      return
    }

    await deleteEventMutation.mutateAsync(eventId)
    await queryClient.invalidateQueries({ queryKey: queryKeys.applications.detail(id) })
    toast.success('일정이 삭제되었어요')
  }

  const linkedAssetIds = new Set(linkedAssets.map((asset) => asset.id))
  const linkableAssets = assets.filter((asset) => !linkedAssetIds.has(asset.id))

  useEffect(() => {
    if (!viewerAsset || !viewerDetail?.asset || isViewerEditing) {
      return
    }

    setViewerEditTitle(viewerDetail.asset.title)

    if (viewerDetail.asset.type === 'cover_letter') {
      setViewerEditCoverLetterItems(
        viewerDetail.coverLetterItems.length > 0
          ? viewerDetail.coverLetterItems.map((item: CoverLetterItem) => ({
              id: item.id,
              question: item.question,
              answer: item.answer,
            }))
          : [createEmptyCoverLetterItem()],
      )
      setViewerEditInterviewDate('')
      setViewerEditInterviewStage('')
      setViewerEditInterviewReview('')
      setViewerEditInterviewNextSteps('')
      return
    }

    if (viewerDetail.asset.type === 'interview_note') {
      const parsed = parseInterviewContent(viewerDetail.asset.contentText)
      setViewerEditCoverLetterItems([])
      setViewerEditInterviewDate(parsed.interviewDate)
      setViewerEditInterviewStage(parsed.interviewStage)
      setViewerEditInterviewReview(parsed.review)
      setViewerEditInterviewNextSteps(parsed.nextSteps)
      return
    }

    setViewerEditCoverLetterItems([])
  }, [
    viewerAsset?.id,
    viewerDetail?.asset?.id,
    viewerDetail?.asset?.updatedAt,
    viewerDetail?.asset?.contentText,
    isViewerEditing,
  ])

  if (isLoading) {
    return (
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--color-surface)]">
        <div className="sticky top-0 z-40 flex h-[56px] shrink-0 items-center gap-2.5 border-b border-[var(--color-border-subtle)] bg-white px-7">
          <Skeleton className="h-4 w-[180px]" />
          <div className="ml-auto flex items-center gap-2">
            <Skeleton className="h-9 w-9 rounded-[var(--radius)]" />
            <Skeleton className="h-9 w-[88px]" />
          </div>
        </div>
        <div className="flex-1 overflow-auto px-7 py-7">
          <div className="mb-6 rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white p-6">
            <div className="flex items-start gap-4">
              <Skeleton className="h-14 w-14 rounded-[16px]" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-7 w-[220px]" />
                <Skeleton className="h-4 w-[320px]" />
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-[88px]" />
                  <Skeleton className="h-8 w-[72px]" />
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
            <div className="space-y-5">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white p-6">
                  <Skeleton className="mb-4 h-5 w-[140px]" />
                  <div className="space-y-3">
                    {Array.from({ length: 4 }).map((__, rowIndex) => (
                      <Skeleton key={rowIndex} className="h-4 w-full" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-5">
              {Array.from({ length: 2 }).map((_, index) => (
                <div key={index} className="rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white p-6">
                  <Skeleton className="mb-4 h-5 w-[120px]" />
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((__, rowIndex) => (
                      <Skeleton key={rowIndex} className="h-4 w-full" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (isError || !application) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="text-center">
          <p className="text-[15px] font-semibold text-[var(--color-text-primary)]">지원 항목을 찾을 수 없어요</p>
          <p className="mt-1.5 text-[13.5px] text-[var(--color-text-secondary)]">삭제되었거나 잘못된 주소입니다.</p>
          <Link href="/applications" className="mt-4 inline-block text-[13px] text-[var(--color-primary)] hover:underline">
            지원 목록으로 돌아가기
          </Link>
        </div>
      </div>
    )
  }

  const stageDisplay = getStageDisplay(application.currentStage)
  const stageLabel = stageDisplay.label
  const stageBadgeClass = stageDisplay.badgeClass
  const resultLabel = RESULT_STATUS_LABELS[application.resultStatus]
  const companyInitial = application.companyName.slice(0, 2)

  const handleStageChange = (nextStage: ApplicationStage) => {
    changeStage(
      { id, nextStage },
      {
        onSuccess: () => {
          toast.success(`단계가 "${STAGE_LABELS[nextStage]}"으로 변경되었어요`)
        },
      },
    )
  }

  const hasDirtyNotes = currentNotes !== (application.notes ?? '')

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--color-surface)]">
      {/* Topbar */}
      <div className="sticky top-0 z-40 flex h-auto shrink-0 flex-wrap items-center gap-2.5 border-b border-[var(--color-border-subtle)] bg-white px-4 py-3 md:h-[56px] md:flex-nowrap md:px-7 md:py-0">
        <MobileSidebarToggle />
        <nav className="flex min-w-0 items-center gap-1.5 text-[13px] text-[var(--color-text-tertiary)]">
          <Link href="/applications" className="text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-primary)]">
            지원 관리
          </Link>
          <span className="text-[12px]">›</span>
          <span className="truncate font-medium text-[var(--color-text-primary)]">
            {application.companyName} · {application.roleName}
          </span>
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsEditOpen(true)}
            className="flex h-8 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <path d="M9 2l2 2L4 11H2V9L9 2z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
            </svg>
            편집
          </button>
          <NotificationBell buttonClassName="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] border border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]" />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto px-4 py-4 md:px-7 md:py-7">
        {/* Title section */}
        <div className="mb-4 rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white px-4 py-5 md:px-7 md:py-6">
          <div className="mb-3.5 flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-alt)] text-[16px] font-bold text-[var(--color-text-secondary)]">
              {companyInitial}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-[22px] font-bold tracking-tight text-[var(--color-text-primary)]">{application.companyName}</h1>
              <p className="mt-0.5 text-[15px] text-[var(--color-text-secondary)]">{application.roleName}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                const anchorEl = e.currentTarget as HTMLElement
                const rect = anchorEl.getBoundingClientRect()
                setStageDropdown((prev) =>
                  prev ? null : { currentStage: application.currentStage, anchorRect: rect, anchorEl }
                )
              }}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2.5 py-1 text-[12px] font-semibold transition-all hover:brightness-95 ${stageBadgeClass}`}
            >
              {stageLabel}
              <svg width="8" height="8" viewBox="0 0 8 8" fill="none" className="opacity-50">
                <path d="M1 2.5L4 5.5L7 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            {application.employmentType && (
              <span className="inline-flex items-center rounded-[6px] bg-[var(--color-surface-alt)] px-2 py-0.5 text-[12px] font-medium text-[var(--color-text-secondary)]">
                {application.employmentType}
              </span>
            )}
            {application.industry && (
              <span className="inline-flex items-center rounded-[6px] bg-[#F9FAFB] px-2 py-0.5 text-[12px] font-medium text-[#9CA3AF]">
                {application.industry}
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 border-t border-[var(--color-border-subtle)] pt-4 md:flex">
              {[
                { label: '지원일', value: formatDate(application.appliedAt), sub: formatDateSub(application.appliedAt) },
                { label: '현재 단계', value: stageLabel, sub: application.lastActivityAt ? formatDate(application.lastActivityAt) : '—' },
                { label: '결과', value: resultLabel, sub: application.resultAnnouncedAt ? formatDate(application.resultAnnouncedAt) : '—' },
              ].map((item, i) => (
                <div
                  key={i}
                  className={`flex flex-1 flex-col gap-[3px] px-3 py-3 md:px-5 md:py-0 ${i === 0 ? 'pl-0 md:pl-0' : ''} ${i < 2 ? 'border-b border-[var(--color-border-subtle)] md:border-b-0 md:border-r md:border-[var(--color-border-subtle)]' : ''}`}
                >
                <span className="text-[11px] font-semibold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">
                  {item.label}
                </span>
                <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                  {item.value}
                </span>
                <span className="text-[11.5px] text-[var(--color-text-tertiary)]">{item.sub}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1fr_360px]">
          {/* Main column */}
          <div className="flex flex-col gap-3.5">
            {/* Job posting info */}
            <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] px-4 py-3.5 md:px-5">
                <h2 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="text-[var(--color-text-tertiary)]">
                    <rect x="1" y="2" width="13" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
                    <path d="M5 6h5M5 9h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                  공고 정보
                </h2>
                {application.postingUrl ? (
                  <a
                    href={application.postingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[12.5px] font-medium text-[var(--color-primary)] hover:underline"
                  >
                    공고 원문 보기 ↗
                  </a>
                ) : null}
              </div>
              <div className="px-4 py-[18px] md:px-5">
                {application.postingUrl ? (
                  <div className="mb-3.5 flex items-center gap-2 rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3.5 py-2.5">
                    <svg width="13" height="13" viewBox="0 0 13 13" fill="none" className="shrink-0 text-[var(--color-text-tertiary)]">
                      <path d="M5 7.5a3 3 0 004.5 0l1.5-1.5a3 3 0 00-4.5-4L5 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                      <path d="M8 5.5a3 3 0 00-4.5 0L2 7a3 3 0 004.5 4l1-1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                    </svg>
                    <a
                      href={application.postingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 truncate text-[13px] text-[var(--color-primary)] transition-colors hover:underline"
                    >
                      {application.postingUrl}
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!application.postingUrl || !navigator?.clipboard) return
                        await navigator.clipboard.writeText(application.postingUrl)
                        toast.success('URL이 복사되었어요')
                      }}
                      className="shrink-0 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
                    >
                      복사
                    </button>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { label: '플랫폼', value: application.sourcePlatform ? SOURCE_PLATFORM_LABELS[application.sourcePlatform] : null },
                    { label: '고용형태', value: application.employmentType },
                    { label: '직군', value: application.roleName },
                  ].map((item) => (
                    <div key={item.label} className="flex flex-col gap-[3px]">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">
                        {item.label}
                      </span>
                      <span className={`text-[13.5px] font-medium ${item.value ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'}`}>
                        {item.value ?? '—'}
                      </span>
                    </div>
                  ))}
                </div>

                {application.postingSummary && (
                  <div className="mt-3.5 rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3.5 py-3">
                    <p className="text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                      {application.postingSummary}
                    </p>
                  </div>
                )}
              </div>
            </section>

            <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] px-4 py-3.5 md:px-5">
                <h2 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="text-[var(--color-text-tertiary)]">
                    <path d="M3 2h6l3 3v8H3V2z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                    <path d="M9 2v3h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  지원 자료
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAssetIds([])
                      setIsAssetLinkModalOpen(true)
                    }}
                    className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--color-primary)] transition-colors hover:underline"
                  >
                    <Link2 size={13} aria-hidden="true" />
                    연결
                  </button>
                </div>
              </div>
              <div className="px-4 py-[18px] md:px-5">
                {linkedAssets.length === 0 ? (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => openCreateAssetModal('write')}
                      className="flex items-center gap-3 rounded-[16px] border border-[var(--color-border-subtle)] bg-[#FFFEFC] px-3.5 py-4 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EEEAFE] text-[#6D5CE8]">
                        <FileText size={20} strokeWidth={1.8} />
                      </div>
                      <div>
                        <div className="text-[14px] font-semibold tracking-[-0.2px] text-[var(--color-text-primary)]">글 작성</div>
                        <div className="mt-0.5 text-[12px] text-[var(--color-text-secondary)]">자기소개서·면접 노트 직접 작성</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => openCreateAssetModal('upload')}
                      className="flex items-center gap-3 rounded-[16px] border border-[var(--color-border-subtle)] bg-[#FFFEFC] px-3.5 py-4 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EAF3FE] text-[#6A93D4]">
                        <Paperclip size={20} strokeWidth={1.8} />
                      </div>
                      <div>
                        <div className="text-[14px] font-semibold tracking-[-0.2px] text-[var(--color-text-primary)]">파일 업로드</div>
                        <div className="mt-0.5 text-[12px] text-[var(--color-text-secondary)]">이력서·포트폴리오 등 첨부</div>
                      </div>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex flex-col gap-2.5">
                      {linkedAssets.map((asset) => (
                        <div
                          key={asset.id}
                          role="button"
                          tabIndex={0}
                          onClick={() =>
                            void openAssetViewer({
                              id: asset.id,
                              title: asset.title,
                              type: asset.type as AssetType,
                              fileUrl: asset.fileUrl,
                              externalUrl: asset.externalUrl,
                            })
                          }
                          onKeyDown={(event) => {
                            if (event.key !== 'Enter' && event.key !== ' ') {
                              return
                            }

                            event.preventDefault()
                            void openAssetViewer({
                              id: asset.id,
                              title: asset.title,
                              type: asset.type as AssetType,
                              fileUrl: asset.fileUrl,
                              externalUrl: asset.externalUrl,
                            })
                          }}
                          className="flex cursor-pointer flex-wrap items-center gap-3 rounded-[var(--radius)] border border-[var(--color-border-subtle)] px-3.5 py-3 text-left transition-colors hover:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-soft)] sm:flex-nowrap"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--color-surface)] text-[16px]">
                            {asset.type === 'resume' ? '📄' : asset.type === 'cover_letter' ? '✍️' : asset.type === 'portfolio' ? '🗂️' : '📎'}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-[var(--color-text-primary)]">{asset.title}</p>
                            <p className="text-[12px] text-[var(--color-text-tertiary)]">{formatDate(asset.linkedAt)} 연결</p>
                          </div>
                          <div className="flex w-full items-center justify-end gap-2 sm:ml-auto sm:w-auto">
                            <span className="rounded-full bg-[var(--color-surface)] px-2 py-1 text-[11px] font-medium text-[var(--color-text-secondary)]">
                              {getAssetTypeLabel(asset.type)}
                            </span>
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation()
                                void handleUnlinkAsset(asset.id)
                              }}
                              className="rounded-[var(--radius)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-destructive)] transition-colors hover:bg-[var(--color-destructive-soft)]"
                            >
                              연결 해제
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => openCreateAssetModal('upload')}
                        className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
                      >
                        <Plus size={13} aria-hidden="true" />
                        추가
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] px-4 py-3.5 md:px-5">
                <h2 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="text-[var(--color-text-tertiary)]">
                    <path d="M2.5 2.5h10v9.5l-2-1.5-2 1.5-2-1.5-2 1.5V2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                    <path d="M5 6h5M5 8.5h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                  메모
                </h2>
                {hasDirtyNotes ? (
                  <button
                    type="button"
                    disabled={isUpdatePending}
                    onClick={async () => {
                      await updateApplication({ id, notes: currentNotes || null })
                      toast.success('메모가 저장되었어요')
                    }}
                    className="text-[12.5px] font-medium text-[var(--color-primary)] transition-colors hover:underline disabled:opacity-60"
                  >
                    저장
                  </button>
                ) : null}
              </div>
              <div className="px-4 py-[18px] md:px-5">
                <textarea
                  value={currentNotes}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="이 지원에 관한 메모를 자유롭게 작성하세요. 지원 동기, 준비 상황, 참고 사항 등을 기록해두면 도움이 됩니다."
                  className="min-h-[180px] w-full resize-none rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-3 text-[13.5px] leading-relaxed text-[var(--color-text-secondary)] outline-none transition-colors focus:border-[var(--color-primary)]"
                />
              </div>
            </section>
          </div>

          <div className="flex flex-col gap-3.5">
            <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] px-4 py-3.5 md:px-5">
                <h2 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="text-[var(--color-text-tertiary)]">
                    <rect x="1" y="2" width="13" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
                    <path d="M4 1v2M11 1v2M1 6h13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                  일정 타임라인
                </h2>
                <button
                  type="button"
                  onClick={openCreateScheduleModal}
                  className="text-[12.5px] font-medium text-[var(--color-primary)] transition-colors hover:underline"
                >
                  + 일정 추가
                </button>
              </div>
              <div className="px-4 py-[18px] md:px-5">
                {scheduleEvents.length === 0 ? (
                  <p className="text-[13px] text-[var(--color-text-tertiary)]">등록된 일정이 없어요.</p>
                ) : (
                  <div className="flex flex-col">
                    {scheduleEvents.map((event, index) => {
                      const eventDday = formatEventDday(event.startAt, event.endAt)

                      return (
                        <div key={event.id} className={`flex gap-3 py-3 ${index < scheduleEvents.length - 1 ? 'border-b border-[var(--color-border-subtle)]' : ''}`}>
                          <div className="flex w-4 shrink-0 flex-col items-center">
                            <div className={`mt-1 h-2.5 w-2.5 rounded-full ${event.status === 'completed' ? 'bg-[var(--color-primary)]' : eventDday === 'D-Day' || eventDday === 'D-1' ? 'bg-[var(--color-destructive)]' : 'bg-[var(--color-border)]'}`} />
                            {index < scheduleEvents.length - 1 ? <div className="mt-1 w-px flex-1 bg-[var(--color-border-subtle)]" /> : null}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={`text-[13px] font-semibold ${event.status === 'completed' ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-primary)]'}`}>{event.title}</p>
                            <p className="mt-0.5 text-[12px] text-[var(--color-text-secondary)]">
                              {formatEventDate(event.startAt, event.endAt, event.allDay)}
                            </p>
                            {event.description ? (
                              <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-text-tertiary)]">{event.description}</p>
                            ) : null}
                          </div>
                          <div className="flex shrink-0 flex-col items-end justify-between gap-2 self-stretch">
                            {eventDday ? (
                              <span className={`rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold ${eventDday === 'D-Day' || eventDday === 'D-1' ? 'bg-[var(--color-destructive-soft)] text-[var(--color-destructive)]' : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)]'}`}>
                                {eventDday}
                              </span>
                            ) : null}
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditScheduleModal(event)}
                                className="text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
                              >
                                수정
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  void handleDeleteSchedule(event.id)
                                }}
                                className="text-[12px] font-medium text-[var(--color-text-tertiary)] transition-colors hover:text-[var(--color-destructive)]"
                              >
                                삭제
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Stage change dropdown */}
      {stageDropdown && (
        <StageChangeDropdown
          currentStage={stageDropdown.currentStage}
          anchorRect={stageDropdown.anchorRect}
          anchorEl={stageDropdown.anchorEl}
          onSelect={(nextStage) => {
            handleStageChange(nextStage)
            setStageDropdown(null)
          }}
          onClose={() => setStageDropdown(null)}
        />
      )}

      <EditApplicationDialog
        open={isEditOpen}
        application={application}
        onClose={() => setIsEditOpen(false)}
      />

      {viewerAsset ? (
        <ResponsiveModal
          onClose={() => {
            setViewerAsset(null)
            setViewerSignedUrl(null)
            resetViewerEditState()
          }}
          overlayClassName="z-[170] bg-[rgba(15,17,23,0.45)]"
          panelClassName="bg-transparent md:bg-transparent"
          dialogClassName="flex flex-1 md:items-center md:justify-center"
          role={null}
          ariaLabel={
            viewerAsset.type === 'interview_note'
              ? '면접 노트 보기'
              : viewerAsset.type === 'cover_letter'
                ? '자기소개서 보기'
                : viewerDetail?.asset.contentText && !viewerAsset.fileUrl && !viewerAsset.externalUrl
                  ? '작성 내용 보기'
                  : '파일 미리보기'
          }
        >
          {viewerAsset.type === 'interview_note' ? (
            <div className="flex h-[100dvh] w-full flex-col rounded-none bg-white shadow-[0_20px_60px_rgba(0,0,0,0.15)] md:h-auto md:max-w-[760px] md:rounded-[var(--radius-xl)]" role="dialog" aria-label="면접 노트 보기">
              <ResponsiveModalHeader className="flex items-center gap-3 border-b border-[var(--color-border-subtle)] px-4 py-4 md:px-6 md:py-5">
                <div className="flex-1">
                  {isViewerEditing ? (
                    <input aria-label="자료 제목 수정" value={viewerEditTitle} onChange={(event) => setViewerEditTitle(event.target.value)} className="w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[16px] font-bold text-[var(--color-text-primary)] outline-none" />
                  ) : (
                    <div className="text-[16px] font-bold text-[var(--color-text-primary)]">{viewerDetail?.asset.title ?? viewerAsset.title}</div>
                  )}
                  <div className="mt-1 text-[12.5px] text-[var(--color-text-tertiary)]">
                    {isViewerEditing ? `${viewerEditInterviewDate} · ${viewerEditInterviewStage}` : `${viewerInterviewContent.interviewDate} · ${viewerInterviewContent.interviewStage}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {viewerDetail?.asset ? (
                    isViewerEditing ? (
                      <>
                        <button type="button" onClick={() => setIsViewerEditing(false)} className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[12px] text-[var(--color-text-secondary)]">취소</button>
                        <button type="button" onClick={() => { void handleSaveViewerEdits() }} className="h-9 rounded-[var(--radius)] bg-[var(--color-primary)] px-3 text-[12px] font-semibold text-white">저장</button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setIsViewerEditing(true)} className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[12px] text-[var(--color-text-secondary)]">수정</button>
                    )
                  ) : null}
                  <button type="button" onClick={() => { setViewerAsset(null); setViewerSignedUrl(null); resetViewerEditState() }} className="text-[18px] text-[var(--color-text-tertiary)]">×</button>
                </div>
              </ResponsiveModalHeader>
              <ResponsiveModalBody className="space-y-5 px-4 py-4 md:px-6 md:py-5">
                {isViewerEditing ? (
                  <>
                    <section>
                      <div className="mb-2 text-[12.5px] font-semibold text-[var(--color-text-secondary)]">면접 일자</div>
                      <input aria-label="면접 일자 수정" value={viewerEditInterviewDate} onChange={(event) => setViewerEditInterviewDate(event.target.value)} className="w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[13px] outline-none" />
                    </section>
                    <section>
                      <div className="mb-2 text-[12.5px] font-semibold text-[var(--color-text-secondary)]">면접 단계</div>
                      <input aria-label="면접 단계 수정" value={viewerEditInterviewStage} onChange={(event) => setViewerEditInterviewStage(event.target.value)} className="w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[13px] outline-none" />
                    </section>
                    <section>
                      <div className="mb-2 text-[12.5px] font-semibold text-[var(--color-text-secondary)]">면접 내용 · 복기</div>
                      <textarea aria-label="면접 내용 수정" value={viewerEditInterviewReview} onChange={(event) => setViewerEditInterviewReview(event.target.value)} className="min-h-[180px] w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-3 text-[13px] leading-6 outline-none" />
                    </section>
                    <section>
                      <div className="mb-2 text-[12.5px] font-semibold text-[var(--color-text-secondary)]">다음에 준비할 점</div>
                      <textarea aria-label="다음 준비 수정" value={viewerEditInterviewNextSteps} onChange={(event) => setViewerEditInterviewNextSteps(event.target.value)} className="min-h-[120px] w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-3 text-[13px] leading-6 outline-none" />
                    </section>
                  </>
                ) : (
                  <>
                    <section>
                      <div className="mb-2 text-[12.5px] font-semibold text-[var(--color-text-secondary)]">면접 내용 · 복기</div>
                      <div className="rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-3 text-[13px] leading-6 text-[var(--color-text-secondary)]">{viewerInterviewContent.review}</div>
                    </section>
                    <section>
                      <div className="mb-2 text-[12.5px] font-semibold text-[var(--color-text-secondary)]">다음에 준비할 점</div>
                      <div className="rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-3 text-[13px] leading-6 text-[var(--color-text-secondary)]">{viewerInterviewContent.nextSteps}</div>
                    </section>
                  </>
                )}
              </ResponsiveModalBody>
            </div>
          ) : viewerAsset.type === 'cover_letter' ? (
            <div className="flex h-[100dvh] w-full flex-col rounded-none bg-white shadow-[0_20px_60px_rgba(0,0,0,0.15)] md:h-auto md:max-w-[760px] md:rounded-[var(--radius-xl)]" role="dialog" aria-label="자기소개서 보기">
              <ResponsiveModalHeader className="flex items-center gap-3 border-b border-[var(--color-border-subtle)] px-4 py-4 md:px-6 md:py-5">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#F3E8FF] text-[#7C3AED]">✍️</div>
                  <div className="min-w-0 flex-1">
                    {isViewerEditing ? (
                      <input aria-label="자료 제목 수정" value={viewerEditTitle} onChange={(event) => setViewerEditTitle(event.target.value)} className="w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[16px] font-bold text-[var(--color-text-primary)] outline-none" />
                    ) : (
                      <div className="truncate text-[16px] font-bold text-[var(--color-text-primary)]">{viewerDetail?.asset.title ?? viewerAsset.title}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {viewerDetail?.asset ? (
                    isViewerEditing ? (
                      <>
                        <button type="button" onClick={() => setIsViewerEditing(false)} className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[12px] text-[var(--color-text-secondary)]">취소</button>
                        <button type="button" onClick={() => { void handleSaveViewerEdits() }} className="h-9 rounded-[var(--radius)] bg-[var(--color-primary)] px-3 text-[12px] font-semibold text-white">저장</button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setIsViewerEditing(true)} className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[12px] text-[var(--color-text-secondary)]">수정</button>
                    )
                  ) : null}
                  <button type="button" onClick={() => { setViewerAsset(null); setViewerSignedUrl(null); resetViewerEditState() }} className="text-[18px] text-[var(--color-text-tertiary)]">×</button>
                </div>
              </ResponsiveModalHeader>
              <ResponsiveModalBody className="space-y-4 px-4 py-4 md:max-h-[640px] md:px-6 md:py-5">
                {isViewerEditing ? (
                  <>
                    {viewerEditCoverLetterItems.map((item, index) => (
                      <article key={item.id} className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[11px] font-bold text-[var(--color-primary)]">{index + 1}</div>
                          <button type="button" onClick={() => removeViewerCoverLetterItem(item.id)} className="text-[12px] text-[var(--color-text-tertiary)]">항목 삭제</button>
                        </div>
                        <input aria-label={`질문 수정 ${index + 1}`} value={item.question} onChange={(event) => updateViewerCoverLetterItem(item.id, 'question', event.target.value)} className="mb-3 w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[13px] outline-none" />
                        <textarea aria-label={`답변 수정 ${index + 1}`} value={item.answer} onChange={(event) => updateViewerCoverLetterItem(item.id, 'answer', event.target.value)} className="min-h-[140px] w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-3 text-[13px] leading-6 outline-none" />
                      </article>
                    ))}
                    <button type="button" onClick={addViewerCoverLetterItem} className="w-full rounded-[var(--radius)] border border-dashed border-[var(--color-border)] px-4 py-3 text-[13px] text-[var(--color-text-secondary)]">문항 추가</button>
                  </>
                ) : (viewerDetail?.coverLetterItems.length ?? 0) > 0 ? (
                  viewerDetail!.coverLetterItems.map((item, index) => (
                    <article key={item.id} className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4">
                      <div className="mb-2 flex items-start gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[11px] font-bold text-[var(--color-primary)]">{index + 1}</div>
                        <div className="flex-1 text-[13.5px] font-semibold text-[var(--color-text-primary)]">{item.question}</div>
                        <button
                          type="button"
                          onClick={() => { void copyToClipboard(item.answer, '답변이 복사되었어요') }}
                          className="shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-2.5 py-1 text-[11px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text-primary)]"
                        >
                          답변 복사
                        </button>
                      </div>
                      <div className="whitespace-pre-wrap rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-white px-3 py-2 text-[13px] leading-6 text-[var(--color-text-secondary)]">{item.answer}</div>
                      <div className="mt-1 text-right text-[11px] text-[var(--color-text-tertiary)]">{item.answer.trim().length}자</div>
                    </article>
                  ))
                ) : (
                  <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-6 py-10 text-center text-[13px] text-[var(--color-text-tertiary)]">표시할 자기소개서 문항이 없습니다.</div>
                )}
              </ResponsiveModalBody>
            </div>
          ) : (
            <div className="flex h-[100dvh] w-full flex-col rounded-none bg-white shadow-[0_20px_60px_rgba(0,0,0,0.15)] md:h-auto md:max-w-[860px] md:rounded-[var(--radius-xl)]" role="dialog" aria-label="파일 미리보기">
              <ResponsiveModalHeader className="flex items-center gap-3 border-b border-[var(--color-border-subtle)] px-4 py-4 md:px-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#FEE2E2] text-[#DC2626]">📄</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold text-[var(--color-text-primary)]">{viewerAsset.title}</div>
                </div>
                {viewerAsset.fileUrl || viewerAsset.externalUrl ? (
                  <button type="button" onClick={() => { void handleDownloadViewerAsset() }} className="inline-flex h-9 items-center gap-1 rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[12px] text-[var(--color-text-secondary)]">다운로드</button>
                ) : null}
                <button type="button" onClick={() => { setViewerAsset(null); setViewerSignedUrl(null); resetViewerEditState() }} className="text-[18px] text-[var(--color-text-tertiary)]">×</button>
              </ResponsiveModalHeader>
              <ResponsiveModalBody className="flex min-h-0 items-center justify-center bg-[#F7F8FA] p-0 md:min-h-[640px]">
                {viewerSignedUrl ? (
                  viewerAsset.fileUrl?.toLowerCase().endsWith('.pdf') ? (
                    <iframe title={viewerAsset.title} src={viewerSignedUrl} className="h-full min-h-0 w-full border-0 bg-white md:h-[640px] md:rounded-b-[var(--radius-xl)]" />
                  ) : (
                    <div className="rounded-[18px] border border-[var(--color-border-subtle)] bg-white px-10 py-16 text-center">
                      <div className="text-[14px] font-semibold text-[var(--color-text-primary)]">{viewerAsset.title}</div>
                    </div>
                  )
                ) : (
                  <div className="rounded-[18px] border border-[var(--color-border-subtle)] bg-white px-10 py-16 text-center">
                    <div className="text-[14px] font-semibold text-[var(--color-text-primary)]">{viewerAsset.title}</div>
                    <div className="mt-2 text-[12.5px] text-[var(--color-text-tertiary)]">파일 URL을 불러오는 중이거나 미리보기를 지원하지 않습니다.</div>
                  </div>
                )}
              </ResponsiveModalBody>
            </div>
          )}
        </ResponsiveModal>
      ) : null}

      {isCreateAssetModalOpen ? (
        <ResponsiveModal
          onClose={closeCreateAssetModal}
          overlayClassName="z-[180] bg-[rgba(15,17,23,0.45)]"
          panelClassName="overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.15)] md:max-h-[calc(100vh-48px)] md:w-[560px] md:rounded-[var(--radius-xl)]"
          dialogClassName="flex min-h-0 flex-1 flex-col"
          ariaLabel="자료 추가"
        >
            <div className="shrink-0 flex items-center gap-3 border-b border-[var(--color-border-subtle)] px-4 py-4 md:px-6 md:py-5">
              <div className="flex-1 text-[16px] font-bold text-[var(--color-text-primary)]">자료 추가</div>
              <button type="button" onClick={closeCreateAssetModal} className="text-[18px] text-[var(--color-text-tertiary)]">×</button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-4 md:px-6 md:py-5">
              <div className="grid grid-cols-2 gap-2 rounded-[var(--radius)] bg-[var(--color-surface)] p-1">
                <button type="button" onClick={() => setCreateMode('upload')} className={`rounded-[6px] px-4 py-2 text-[13.5px] ${createMode === 'upload' ? 'bg-white font-semibold text-[var(--color-text-primary)] shadow-sm' : 'text-[var(--color-text-secondary)]'}`}>
                  📎 파일 업로드
                </button>
                <button type="button" onClick={() => setCreateMode('write')} className={`rounded-[6px] px-4 py-2 text-[13.5px] ${createMode === 'write' ? 'bg-white font-semibold text-[var(--color-text-primary)] shadow-sm' : 'text-[var(--color-text-secondary)]'}`}>
                  ✏️ 새로 작성
                </button>
              </div>

              {createMode === 'upload' ? (
                <>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault()
                      handleSelectedFile(event.dataTransfer.files?.[0] ?? null)
                    }}
                    className="flex flex-col items-center gap-2 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] px-6 py-8 text-center hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[var(--color-surface-alt)]">
                      <span className="text-[18px]">↑</span>
                    </div>
                    <div className="text-[14px] font-semibold text-[var(--color-text-primary)]">파일을 여기에 드래그하거나 클릭해서 업로드</div>
                    <div className="text-[12.5px] text-[var(--color-text-tertiary)]">PDF, DOCX, ZIP · 최대 20MB</div>
                    {selectedFile ? <div className="text-[12px] text-[var(--color-primary)]">{selectedFile.name}</div> : null}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    aria-label="파일 업로드 입력"
                    className="sr-only"
                    onChange={(event) => handleSelectedFile(event.target.files?.[0] ?? null)}
                  />

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="detail-upload-type" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">자료 유형</label>
                    <select id="detail-upload-type" value={uploadType} onChange={(event) => setUploadType(event.target.value as AssetType)} className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]">
                      <option value="resume">이력서</option>
                      <option value="portfolio">포트폴리오</option>
                      <option value="assignment">과제</option>
                      <option value="document">기타 문서</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="detail-upload-title" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">자료 이름</label>
                    <input id="detail-upload-title" aria-label="자료 이름" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" value={uploadTitle} onChange={(event) => setUploadTitle(event.target.value)} />
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="detail-upload-linked-application" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">연결된 지원</label>
                      <input id="detail-upload-linked-application" value={`${application.companyName} · ${application.roleName}`} disabled className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-[13.5px] text-[var(--color-text-secondary)]" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="detail-upload-tags" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">태그 (선택)</label>
                      <input id="detail-upload-tags" aria-label="태그 (선택)" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" placeholder="예: 백엔드, 2026 상반기" value={uploadTags} onChange={(event) => setUploadTags(event.target.value)} />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="detail-write-type" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">작성 유형</label>
                    <select id="detail-write-type" aria-label="작성 유형" value={writeType} onChange={(event) => setWriteType(event.target.value as 'cover_letter' | 'interview_note')} className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]">
                      <option value="cover_letter">자기소개서</option>
                      <option value="interview_note">면접 노트</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="detail-write-title" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">제목</label>
                    <input id="detail-write-title" aria-label="제목" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" value={writeTitle} onChange={(event) => setWriteTitle(event.target.value)} />
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="detail-write-linked-application" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">연결된 지원</label>
                      <input id="detail-write-linked-application" value={`${application.companyName} · ${application.roleName}`} disabled className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-[13.5px] text-[var(--color-text-secondary)]" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="detail-write-tags" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">태그 (선택)</label>
                      <input id="detail-write-tags" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" placeholder="예: 면접, 복기" value={writeTags} onChange={(event) => setWriteTags(event.target.value)} />
                    </div>
                  </div>

                  {writeType === 'cover_letter' ? (
                    <div>
                      <div className="mb-2 flex items-center justify-between text-[12.5px] font-semibold text-[var(--color-text-secondary)]">
                        <span>질문 · 답변 항목</span>
                        <span className="text-[11.5px] font-normal text-[var(--color-text-tertiary)]">각 질문마다 답변을 작성하세요</span>
                      </div>
                      <div className="space-y-3">
                        {coverLetterItems.map((item, index) => (
                          <div key={item.id} className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4">
                            <div className="mb-2 flex items-center justify-between">
                              <div className="text-[11.5px] font-semibold text-[var(--color-text-secondary)]">질문 {index + 1}</div>
                              <button type="button" onClick={() => removeCreateCoverLetterItem(item.id)} className="text-[14px] text-[var(--color-text-tertiary)]">×</button>
                            </div>
                            <textarea aria-label={`질문 ${index + 1}`} className="mb-2 min-h-[60px] w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-[13px]" placeholder="자기소개서 질문을 입력하세요" value={item.question} onChange={(event) => updateCreateCoverLetterItem(item.id, 'question', event.target.value)} />
                            <div className="mb-2 text-[11.5px] font-semibold text-[var(--color-text-secondary)]">답변</div>
                            <textarea aria-label={`답변 ${index + 1}`} className="min-h-[110px] w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-[13px]" placeholder="답변을 입력하세요..." value={item.answer} onChange={(event) => updateCreateCoverLetterItem(item.id, 'answer', event.target.value)} />
                            <div className="mt-1 text-right text-[11px] text-[var(--color-text-tertiary)]">{item.answer.length}자</div>
                          </div>
                        ))}
                      </div>
                      <button type="button" onClick={addCreateCoverLetterItem} className="mt-3 flex w-full items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] px-4 py-3 text-[13px] text-[var(--color-text-tertiary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]">
                        질문 · 답변 항목 추가
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="detail-interview-date" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">면접 날짜</label>
                        <input id="detail-interview-date" type="date" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" value={interviewDate} onChange={(event) => setInterviewDate(event.target.value)} />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="detail-interview-stage" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">면접 단계</label>
                        <select id="detail-interview-stage" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" value={interviewStage} onChange={(event) => setInterviewStage(event.target.value)}>
                          <option value="1차 면접">1차 면접</option>
                          <option value="2차 면접">2차 면접</option>
                          <option value="최종 면접">최종 면접</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="detail-interview-review" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">면접 내용 · 복기</label>
                        <textarea id="detail-interview-review" className="min-h-[120px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[13.5px]" placeholder="면접에서 받은 질문과 답변, 분위기, 인상 등을 적어주세요." value={interviewReview} onChange={(event) => setInterviewReview(event.target.value)} />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="detail-interview-next-steps" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">다음에 준비할 점</label>
                        <textarea id="detail-interview-next-steps" className="min-h-[88px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[13.5px]" placeholder="다음 면접 전에 보완할 점을 적어주세요." value={interviewNextSteps} onChange={(event) => setInterviewNextSteps(event.target.value)} />
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="shrink-0 flex justify-end gap-2 border-t border-[var(--color-border-subtle)] px-4 py-4 md:px-6">
              <button type="button" onClick={closeCreateAssetModal} className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-4 text-[13px] text-[var(--color-text-secondary)]">취소</button>
              <button type="button" disabled={isCreatingAsset || createAssetMutation.isPending} onClick={() => { void handleCreateAsset() }} className="inline-flex h-[38px] items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--color-primary)] px-5 text-[13.5px] font-semibold text-white disabled:opacity-70">
                {isCreatingAsset || createAssetMutation.isPending ? <LoaderCircle size={15} className="animate-spin" /> : null}
                {isCreatingAsset || createAssetMutation.isPending ? '저장 중...' : '저장'}
              </button>
            </div>
        </ResponsiveModal>
      ) : null}

      {isAssetLinkModalOpen ? (
        <ResponsiveModal
          onClose={() => {
            setIsAssetLinkModalOpen(false)
            setSelectedAssetIds([])
          }}
          overlayClassName="z-[175] bg-[rgba(15,17,23,0.45)]"
          panelClassName="shadow-[0_20px_60px_rgba(0,0,0,0.15)] md:max-w-[620px] md:rounded-[var(--radius-xl)]"
          dialogClassName="flex min-h-0 flex-1 flex-col"
          ariaLabel="지원 자료 연결"
        >
            <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-4 py-4 md:px-6 md:py-5">
              <div>
                <div className="text-[16px] font-bold text-[var(--color-text-primary)]">지원 자료 연결</div>
                <div className="mt-1 text-[12.5px] text-[var(--color-text-tertiary)]">{application.companyName} · {application.roleName}</div>
              </div>
              <button type="button" onClick={() => { setIsAssetLinkModalOpen(false); setSelectedAssetIds([]) }} className="text-[18px] text-[var(--color-text-tertiary)]">×</button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col px-4 py-4 md:px-6 md:py-5">
              <div className="mb-3 max-h-[88px] overflow-y-auto">
                <div className="flex flex-wrap gap-1.5">
                {selectedAssetIds.map((assetId) => {
                  const asset = linkableAssets.find((item) => item.id === assetId)
                  if (!asset) return null
                  return (
                    <span key={asset.id} className="inline-flex items-center gap-1 rounded-full border border-[#C7D2FE] bg-[var(--color-primary-soft)] px-2.5 py-1 text-[12px] font-medium text-[var(--color-primary)]">
                      {asset.title}
                      <button type="button" onClick={() => setSelectedAssetIds((prev) => prev.filter((id) => id !== asset.id))} className="text-[13px]">×</button>
                    </span>
                  )
                })}
                </div>
              </div>
              <div className="rounded-[var(--radius)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
                <div className="border-b border-[var(--color-border-subtle)] px-3 py-2 text-[11.5px] font-semibold uppercase tracking-[0.4px] text-[var(--color-text-tertiary)]">지원 자료</div>
                <div className="max-h-[280px] overflow-y-auto p-1.5 md:max-h-[360px]">
                  {linkableAssets.map((asset) => {
                    const selected = selectedAssetIds.includes(asset.id)
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        aria-label={asset.title}
                        onClick={() =>
                          setSelectedAssetIds((prev) =>
                            prev.includes(asset.id) ? prev.filter((item) => item !== asset.id) : [...prev, asset.id],
                          )
                        }
                        className={`flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-left text-[13px] transition-colors ${selected ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]' : 'text-[var(--color-text-primary)] hover:bg-white'}`}
                      >
                        <span className="flex-1 truncate">{asset.title}</span>
                        <span className="text-[11px] text-[var(--color-text-tertiary)]">{getAssetTypeLabel(asset.type)}</span>
                      </button>
                    )
                  })}
                  {linkableAssets.length === 0 ? <p className="px-3 py-2 text-[12px] text-[var(--color-text-tertiary)]">추가로 연결할 자료가 없어요.</p> : null}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-[var(--color-border-subtle)] px-4 py-4 md:px-6">
              <button type="button" onClick={() => { setIsAssetLinkModalOpen(false); setSelectedAssetIds([]) }} className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-4 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)]">취소</button>
              <button type="button" disabled={selectedAssetIds.length === 0} onClick={() => { void handleLinkAssets() }} className="h-9 rounded-[var(--radius)] bg-[var(--color-primary)] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] disabled:opacity-60">연결 저장</button>
            </div>
        </ResponsiveModal>
      ) : null}

      {isScheduleModalOpen ? (
        <ResponsiveModal
          onClose={closeScheduleModal}
          overlayClassName="z-[180] bg-[rgba(15,23,42,0.42)] p-4"
          panelClassName="shadow-[0_20px_60px_rgba(15,23,42,0.24)] md:max-w-[520px] md:rounded-[var(--radius-xl)]"
          ariaLabel={editingScheduleEventId ? '일정 수정' : '일정 추가'}
        >
            <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-4 py-4 md:px-6">
              <h2 className="text-[18px] font-semibold text-[var(--color-text-primary)]">{editingScheduleEventId ? '일정 수정' : '일정 추가'}</h2>
              <button
                type="button"
                onClick={closeScheduleModal}
                className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
              >
                ×
              </button>
            </div>
            <div className="grid flex-1 gap-4 overflow-y-auto px-4 py-4 md:px-6 md:py-5">
              <label className="grid gap-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                일정 유형
                <select
                  value={scheduleType}
                  onChange={(e) => setScheduleType(e.target.value as ScheduleFormOptionId)}
                  className="h-10 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none"
                >
                  {SCHEDULE_FORM_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>{option.label}</option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <label className="grid gap-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  시작 날짜
                  <input value={scheduleStartDate} onChange={(e) => setScheduleStartDate(e.target.value)} type="date" className="h-10 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none" />
                </label>
                <label className="grid gap-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  종료 날짜 (선택)
                  <div className="relative">
                    <input
                      value={scheduleEndDate}
                      onChange={(e) => setScheduleEndDate(e.target.value)}
                      type="date"
                      className={`h-10 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none ${scheduleEndDate ? 'pr-9' : ''}`}
                    />
                    {scheduleEndDate ? (
                      <button
                        type="button"
                        aria-label="종료 날짜 삭제"
                        onClick={() => setScheduleEndDate('')}
                        className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[12px] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <label className="grid gap-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  시작 시간
                  <input value={scheduleStartTime} onChange={(e) => setScheduleStartTime(e.target.value)} type="time" className="h-10 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none" />
                </label>
                <label className="grid gap-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                  종료 시간 (선택)
                  <div className="relative">
                    <input
                      value={scheduleEndTime}
                      onChange={(e) => setScheduleEndTime(e.target.value)}
                      type="time"
                      min={!scheduleEndDate || scheduleEndDate === scheduleStartDate ? scheduleStartTime : undefined}
                      className={`h-10 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none ${scheduleEndTime ? 'pr-9' : ''}`}
                    />
                    {scheduleEndTime ? (
                      <button
                        type="button"
                        aria-label="종료 시간 삭제"
                        onClick={() => setScheduleEndTime('')}
                        className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[12px] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                </label>
              </div>
              <label className="grid gap-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                장소 / 방식
                <input value={schedulePlace} onChange={(e) => setSchedulePlace(e.target.value)} type="text" placeholder="예: 온라인, 강남 사무실" className="h-10 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 text-[13.5px] text-[var(--color-text-primary)] outline-none" />
              </label>
              <label className="grid gap-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)]">
                메모
                <textarea value={scheduleMemo} onChange={(e) => setScheduleMemo(e.target.value)} placeholder="준비 사항 등을 기록하세요" className="min-h-[88px] rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 py-2.5 text-[13.5px] text-[var(--color-text-primary)] outline-none" />
              </label>
            </div>
            <div className="mt-auto flex justify-end gap-2 border-t border-[var(--color-border-subtle)] px-4 py-4 md:px-6">
              <button
                type="button"
                onClick={closeScheduleModal}
                className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-4 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)]"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isSavingSchedule || isCreateSchedulePending || updateEventMutation.isPending}
                onClick={() => {
                  void handleSaveSchedule()
                }}
                className="h-9 rounded-[var(--radius)] bg-[var(--color-primary)] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
              >
                {isSavingSchedule || isCreateSchedulePending || updateEventMutation.isPending ? '저장 중...' : editingScheduleEventId ? '저장' : '추가'}
              </button>
            </div>
        </ResponsiveModal>
      ) : null}
    </div>
  )
}
