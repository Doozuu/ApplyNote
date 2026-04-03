'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import { ChevronDown, Download, FileText, Link2, LoaderCircle, MoreHorizontal, Search, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { useApplicationsQuery } from '@/features/applications/hooks/use-applications-query'
import { NotificationBell } from '@/features/notifications/components/notification-bell'
import { MobileSidebarToggle } from '@/components/layout/mobile-sidebar-toggle'
import { Skeleton } from '@/components/common/loading-block'
import { ResponsiveModal, ResponsiveModalBody, ResponsiveModalHeader } from '@/components/common/responsive-modal'
import { useEscapeClose } from '@/hooks/use-escape-close'
import { createSignedAssetUrl } from '../api/create-signed-asset-url'
import { uploadAssetFile } from '../api/upload-asset-file'
import { useAssetsListQuery } from '../hooks/use-assets-list-query'
import { useAssetDetailQuery } from '../hooks/use-asset-detail-query'
import { useCreateAssetMutation } from '../hooks/use-create-asset-mutation'
import { useDeleteAssetMutation } from '../hooks/use-delete-asset-mutation'
import { useDuplicateAssetMutation } from '../hooks/use-duplicate-asset-mutation'
import { useLinkAssetToApplicationsMutation } from '../hooks/use-link-asset-to-applications-mutation'
import { useUpdateAssetMutation } from '../hooks/use-update-asset-mutation'
import type { AssetListItem, AssetType } from '../types'

type CreateMode = 'upload' | 'write'
type AssetTab = 'all' | AssetType
type SortOption = 'updated_at' | 'title'

interface CoverLetterDraftItem {
  id: string
  question: string
  answer: string
}

const assetTypeLabels: Record<AssetType, string> = {
  resume: '이력서',
  cover_letter: '자기소개서',
  portfolio: '포트폴리오',
  assignment: '과제',
  interview_note: '면접 노트',
  document: '기타 문서',
}

const assetTypeBadgeClasses: Record<AssetType, string> = {
  resume: 'bg-[#DBEAFE] text-[#1D4ED8]',
  cover_letter: 'bg-[#F3E8FF] text-[#7C3AED]',
  portfolio: 'bg-[#DCFCE7] text-[#15803D]',
  assignment: 'bg-[#FFEDD5] text-[#C2410C]',
  interview_note: 'bg-[#FFE4E6] text-[#BE123C]',
  document: 'bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)]',
}

const sortOptions: Array<{ value: SortOption; label: string }> = [
  { value: 'updated_at', label: '최근 수정순' },
  { value: 'title', label: '이름순' },
]
const PAGE_SIZE = 6

function formatUpdatedLabel(updatedAt: string) {
  return `수정 ${format(parseISO(updatedAt), 'yyyy.MM.dd', { locale: ko })}`
}

function getAssetCounts(assets: AssetListItem[]) {
  return assets.reduce<Record<AssetTab, number>>(
    (acc, asset) => {
      acc.all += 1
      acc[asset.type] += 1
      return acc
    },
    {
      all: 0,
      resume: 0,
      cover_letter: 0,
      portfolio: 0,
      assignment: 0,
      interview_note: 0,
      document: 0,
    },
  )
}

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

function mergeTags(tagInput: string, selectedTags: string[]) {
  return Array.from(new Set([...selectedTags, ...parseTags(tagInput)]))
}

interface TagComboboxProps {
  inputId: string
  label: string
  placeholder: string
  inputValue: string
  selectedTags: string[]
  availableTags: string[]
  onInputChange: (value: string) => void
  onSelectTag: (tag: string) => void
  onRemoveTag: (tag: string) => void
}

function TagCombobox({
  inputId,
  label,
  placeholder,
  inputValue,
  selectedTags,
  availableTags,
  onInputChange,
  onSelectTag,
  onRemoveTag,
}: TagComboboxProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const trimmedValue = inputValue.trim()
  const normalizedSelected = selectedTags.map((tag) => tag.toLowerCase())
  const filteredTags = availableTags.filter((tag) => (
    !normalizedSelected.includes(tag.toLowerCase()) &&
    (!trimmedValue || tag.toLowerCase().includes(trimmedValue.toLowerCase()))
  ))
  const canCreateTag = Boolean(trimmedValue) && !availableTags.some((tag) => tag.toLowerCase() === trimmedValue.toLowerCase())

  useEffect(() => {
    if (!isOpen) {
      return
    }

    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [isOpen])

  const commitInputValue = () => {
    const nextTags = parseTags(inputValue)
    if (nextTags.length === 0) {
      return
    }

    nextTags.forEach((tag) => onSelectTag(tag))
    onInputChange('')
    setIsOpen(false)
  }

  return (
    <div ref={containerRef} className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">
        {label}
      </label>
      <div className="relative">
        <div
          className="flex min-h-[38px] flex-wrap items-center gap-1 rounded-[var(--radius)] border border-[var(--color-border)] px-2 py-1.5"
          onClick={() => setIsOpen(true)}
        >
          {selectedTags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary-soft)] px-2 py-1 text-[11.5px] font-medium text-[var(--color-primary)]"
            >
              {tag}
              <button
                type="button"
                aria-label={`${tag} 태그 제거`}
                onClick={(event) => {
                  event.stopPropagation()
                  onRemoveTag(tag)
                }}
                className="flex h-4 w-4 items-center justify-center rounded-full text-[10px] hover:bg-[rgba(0,0,0,0.06)]"
              >
                ×
              </button>
            </span>
          ))}
          <input
            id={inputId}
            value={inputValue}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            onFocus={() => setIsOpen(true)}
            onChange={(event) => {
              onInputChange(event.target.value)
              setIsOpen(true)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                const exactMatch = filteredTags.find((tag) => tag.toLowerCase() === trimmedValue.toLowerCase())
                if (exactMatch) {
                  onSelectTag(exactMatch)
                  onInputChange('')
                  setIsOpen(false)
                  return
                }
                commitInputValue()
              }
            }}
            className="h-6 min-w-[120px] flex-1 border-0 bg-transparent px-1 text-[13.5px] outline-none"
            placeholder={selectedTags.length === 0 ? placeholder : '태그 추가'}
          />
        </div>

        {isOpen && (filteredTags.length > 0 || canCreateTag) ? (
          <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-20 overflow-hidden rounded-[var(--radius)] border border-[var(--color-border)] bg-white shadow-[0_8px_24px_rgba(15,17,23,0.08)]">
            <div className="max-h-[180px] overflow-y-auto py-1">
              {filteredTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    onSelectTag(tag)
                    onInputChange('')
                    setIsOpen(false)
                  }}
                  className="flex w-full items-center px-3 py-2 text-left text-[12.5px] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]"
                >
                  {tag}
                </button>
              ))}
              {canCreateTag ? (
                <button
                  type="button"
                  onClick={commitInputValue}
                  className="flex w-full items-center px-3 py-2 text-left text-[12.5px] font-medium text-[var(--color-primary)] hover:bg-[var(--color-surface)]"
                >
                  &quot;{trimmedValue}&quot; 만들기
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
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

function getCardPreview(asset: AssetListItem) {
  if (asset.type === 'cover_letter') {
    return (
      <div className="rounded-[var(--radius)] bg-[var(--color-surface)] px-3 py-2 text-[12px] text-[var(--color-text-secondary)]">
        문항 기반 작성 자료
      </div>
    )
  }

  if (asset.type === 'interview_note') {
    return (
      <div className="rounded-[var(--radius)] bg-[var(--color-surface)] px-3 py-2 text-[12px] text-[var(--color-text-secondary)]">
        면접 복기 메모
      </div>
    )
  }

  if (asset.externalUrl) {
    return (
      <div className="flex items-center gap-2 rounded-[var(--radius)] bg-[var(--color-surface)] px-3 py-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-[#DBEAFE] text-[#2563EB]">
          <Link2 size={15} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[12.5px] font-medium text-[var(--color-text-primary)]">외부 링크</div>
          <div className="truncate text-[11px] text-[var(--color-text-tertiary)]">링크 자료</div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 rounded-[var(--radius)] bg-[var(--color-surface)] px-3 py-2">
      <div className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-[#FEE2E2] text-[#DC2626]">
        <FileText size={15} />
      </div>
      <div className="min-w-0">
        <div className="truncate text-[12.5px] font-medium text-[var(--color-text-primary)]">파일 자료</div>
        <div className="truncate text-[11px] text-[var(--color-text-tertiary)]">업로드된 파일</div>
      </div>
    </div>
  )
}

function getAssetDisplayTitle(asset: AssetListItem) {
  const title = asset.title.trim()

  if (asset.externalUrl && (title === asset.externalUrl || /^https?:\/\//i.test(title))) {
    return '링크 자료'
  }

  return title
}

interface MaterialsPageProps {
  initialViewerAssetId?: string | null
}

export function MaterialsPage({ initialViewerAssetId = null }: MaterialsPageProps = {}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const lastHydratedLinkStateRef = useRef<string | null>(null)
  const isCreatingAssetRef = useRef(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [viewerAsset, setViewerAsset] = useState<AssetListItem | null>(null)
  const [viewerSignedUrl, setViewerSignedUrl] = useState<string | null>(null)
  const [isViewerEditing, setIsViewerEditing] = useState(false)
  const [viewerEditTitle, setViewerEditTitle] = useState('')
  const [viewerEditCoverLetterItems, setViewerEditCoverLetterItems] = useState<CoverLetterDraftItem[]>([])
  const [viewerEditInterviewDate, setViewerEditInterviewDate] = useState('')
  const [viewerEditInterviewStage, setViewerEditInterviewStage] = useState('')
  const [viewerEditInterviewReview, setViewerEditInterviewReview] = useState('')
  const [viewerEditInterviewNextSteps, setViewerEditInterviewNextSteps] = useState('')
  const [linkTargetAsset, setLinkTargetAsset] = useState<AssetListItem | null>(null)
  const [selectedLinkApplicationIds, setSelectedLinkApplicationIds] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState<AssetTab>('all')
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [searchValue, setSearchValue] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('updated_at')
  const [openCardMenuId, setOpenCardMenuId] = useState<string | null>(null)
  const [createMode, setCreateMode] = useState<CreateMode>('upload')
  const [isCreatingAsset, setIsCreatingAsset] = useState(false)
  const [uploadType, setUploadType] = useState<AssetType>('resume')
  const [writeType, setWriteType] = useState<'cover_letter' | 'interview_note'>('cover_letter')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadLinkedApplicationId, setUploadLinkedApplicationId] = useState('')
  const [uploadTags, setUploadTags] = useState('')
  const [selectedUploadTags, setSelectedUploadTags] = useState<string[]>([])
  const [writeTitle, setWriteTitle] = useState('')
  const [writeLinkedApplicationId, setWriteLinkedApplicationId] = useState('')
  const [writeTags, setWriteTags] = useState('')
  const [selectedWriteTags, setSelectedWriteTags] = useState<string[]>([])
  const [coverLetterItems, setCoverLetterItems] = useState<CoverLetterDraftItem[]>([createEmptyCoverLetterItem()])
  const [interviewDate, setInterviewDate] = useState('2026-03-28')
  const [interviewStage, setInterviewStage] = useState('1차 면접')
  const [interviewReview, setInterviewReview] = useState('')
  const [interviewNextSteps, setInterviewNextSteps] = useState('')

  const assetsQuery = useAssetsListQuery({
    q: searchValue.trim() || undefined,
    sortBy,
    order: sortBy === 'title' ? 'asc' : 'desc',
  })
  const applicationsQuery = useApplicationsQuery({ pageSize: 20 })
  const linkDetailQuery = useAssetDetailQuery(linkTargetAsset?.id ?? null)
  const viewerDetailQuery = useAssetDetailQuery(viewerAsset?.id ?? null)
  const createAssetMutation = useCreateAssetMutation()
  const deleteAssetMutation = useDeleteAssetMutation()
  const duplicateAssetMutation = useDuplicateAssetMutation()
  const linkAssetMutation = useLinkAssetToApplicationsMutation()
  const updateAssetMutation = useUpdateAssetMutation()

  const allAssets = useMemo(() => assetsQuery.data?.data ?? [], [assetsQuery.data?.data])
  const counts = useMemo(() => getAssetCounts(allAssets), [allAssets])
  const availableTags = useMemo(
    () =>
      Array.from(new Set(allAssets.flatMap((asset) => asset.tags)))
        .sort((a, b) => a.localeCompare(b, 'ko')),
    [allAssets],
  )
  const assets = useMemo(
    () =>
      allAssets.filter(
        (asset) => (activeTab === 'all' || asset.type === activeTab) && (!activeTag || asset.tags.includes(activeTag)),
      ),
    [activeTab, activeTag, allAssets],
  )
  const totalPages = Math.max(1, Math.ceil(assets.length / PAGE_SIZE))
  const pagedAssets = useMemo(
    () => assets.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [assets, currentPage],
  )
  const canSubmitCreateAsset =
    createMode === 'upload'
      ? Boolean(uploadTitle.trim() && selectedFile)
      : Boolean(writeTitle.trim())
  const linkableApplications = applicationsQuery.data?.items ?? []

  useEffect(() => {
    setCurrentPage(1)
  }, [activeTab, activeTag, searchValue, sortBy])

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  useEffect(() => {
    if (!initialViewerAssetId || viewerAsset || allAssets.length === 0) {
      return
    }

    const initialAsset = allAssets.find((asset) => asset.id === initialViewerAssetId)
    if (!initialAsset) {
      return
    }

    void handleOpenViewer(initialAsset)
  }, [allAssets, initialViewerAssetId, viewerAsset])

  function resetCreateState() {
    setCreateMode('upload')
    setUploadType('resume')
    setWriteType('cover_letter')
    setSelectedFile(null)
    setUploadTitle('')
    setUploadLinkedApplicationId('')
    setUploadTags('')
    setSelectedUploadTags([])
    setWriteTitle('')
    setWriteLinkedApplicationId('')
    setWriteTags('')
    setSelectedWriteTags([])
    setCoverLetterItems([createEmptyCoverLetterItem()])
    setInterviewDate('2026-03-28')
    setInterviewStage('1차 면접')
    setInterviewReview('')
    setInterviewNextSteps('')
  }

  function openCreateModal() {
    resetCreateState()
    setIsCreateModalOpen(true)
  }

  function closeCreateModal() {
    setIsCreateModalOpen(false)
    resetCreateState()
  }

  useEscapeClose(Boolean(viewerAsset), () => {
    setViewerAsset(null)
    setViewerSignedUrl(null)
    resetViewerEditState()
  })

  useEscapeClose(Boolean(linkTargetAsset), () => {
    setLinkTargetAsset(null)
    setSelectedLinkApplicationIds([])
  })

  useEscapeClose(isCreateModalOpen, closeCreateModal)

  function resetViewerEditState() {
    setIsViewerEditing(false)
    setViewerEditTitle('')
    setViewerEditCoverLetterItems([])
    setViewerEditInterviewDate('')
    setViewerEditInterviewStage('')
    setViewerEditInterviewReview('')
    setViewerEditInterviewNextSteps('')
  }

  function handleSelectedFile(file: File | null) {
    setSelectedFile(file)
    if (!uploadTitle && file) {
      setUploadTitle(file.name.replace(/\.[^/.]+$/, ''))
    }
  }

  function addSelectedUploadTag(tag: string) {
    setSelectedUploadTags((prev) => (
      prev.includes(tag) ? prev : [...prev, tag]
    ))
  }

  function removeSelectedUploadTag(tag: string) {
    setSelectedUploadTags((prev) => prev.filter((value) => value !== tag))
  }

  function addSelectedWriteTag(tag: string) {
    setSelectedWriteTags((prev) => (
      prev.includes(tag) ? prev : [...prev, tag]
    ))
  }

  function removeSelectedWriteTag(tag: string) {
    setSelectedWriteTags((prev) => prev.filter((value) => value !== tag))
  }

  async function handleCreateAsset() {
    if (isCreatingAssetRef.current || isCreatingAsset) {
      return
    }

    isCreatingAssetRef.current = true
    setIsCreatingAsset(true)

    try {
    if (createMode === 'upload') {
      if (!uploadTitle.trim() || !selectedFile) {
        toast.error('자료 이름과 파일을 입력해주세요')
        return
      }

      const uploadedFilePath = selectedFile ? await uploadAssetFile(selectedFile) : undefined
      const payload = {
        type: uploadType,
        title: uploadTitle.trim(),
        fileUrl: uploadedFilePath,
        tags: mergeTags(uploadTags, selectedUploadTags),
        linkedApplicationIds: uploadLinkedApplicationId ? [uploadLinkedApplicationId] : [],
      }

      await createAssetMutation.mutateAsync(payload)
    } else if (writeType === 'cover_letter') {
      if (!writeTitle.trim()) {
        toast.error('제목을 입력해주세요')
        return
      }

      await createAssetMutation.mutateAsync({
        type: 'cover_letter',
        title: writeTitle.trim(),
        tags: mergeTags(writeTags, selectedWriteTags),
        linkedApplicationIds: writeLinkedApplicationId ? [writeLinkedApplicationId] : [],
        coverLetterItems: coverLetterItems
          .map((item) => ({
            question: item.question.trim(),
            answer: item.answer.trim(),
          }))
          .filter((item) => item.question && item.answer),
      })
    } else {
      if (!writeTitle.trim()) {
        toast.error('제목을 입력해주세요')
        return
      }

      await createAssetMutation.mutateAsync({
        type: 'interview_note',
        title: writeTitle.trim(),
        tags: mergeTags(writeTags, selectedWriteTags),
        linkedApplicationIds: writeLinkedApplicationId ? [writeLinkedApplicationId] : [],
        contentText: JSON.stringify({
          interviewDate,
          interviewStage,
          review: interviewReview.trim(),
          nextSteps: interviewNextSteps.trim(),
        }),
      })
    }

    toast.success('지원 자료가 생성되었어요')
    closeCreateModal()
    } finally {
      isCreatingAssetRef.current = false
      setIsCreatingAsset(false)
    }
  }

  async function handleDeleteAssetById(assetId: string) {
    if (!window.confirm('이 자료를 삭제할까요?')) {
      return
    }

    await deleteAssetMutation.mutateAsync(assetId)
    toast.success('지원 자료가 삭제되었어요')
    setOpenCardMenuId(null)
    if (viewerAsset?.id === assetId) {
      setViewerAsset(null)
      setViewerSignedUrl(null)
      resetViewerEditState()
    }
  }

  async function handleDuplicateAsset(asset: AssetListItem) {
    await duplicateAssetMutation.mutateAsync({
      id: asset.id,
      newTitle: `${asset.title} 복사본`,
    })
    toast.success('지원 자료가 복제되었어요')
    setOpenCardMenuId(null)
  }

  async function handleLinkAsset() {
    if (!linkTargetAsset) {
      return
    }

    const linkIds = selectedLinkApplicationIds.filter((id) => !linkedApplicationIds.includes(id))
    const unlinkIds = linkedApplicationIds.filter((id) => !selectedLinkApplicationIds.includes(id))

    await linkAssetMutation.mutateAsync({
      assetId: linkTargetAsset.id,
      applicationIds: linkIds,
      unlinkApplicationIds: unlinkIds,
    })
    toast.success('연결 상태가 저장되었어요')
    setLinkTargetAsset(null)
    setSelectedLinkApplicationIds([])
  }

  function toggleLinkApplication(applicationId: string) {
    setSelectedLinkApplicationIds((prev) =>
      prev.includes(applicationId) ? prev.filter((id) => id !== applicationId) : [...prev, applicationId],
    )
  }

  async function handleOpenViewer(asset: AssetListItem) {
    resetViewerEditState()
    setViewerAsset(asset)

    if (asset.fileUrl) {
      try {
        const signedUrl = await createSignedAssetUrl(asset.fileUrl)
        setViewerSignedUrl(signedUrl)
      } catch {
        setViewerSignedUrl(null)
      }
      return
    }

    setViewerSignedUrl(asset.externalUrl)
  }

  function updateViewerCoverLetterItem(id: string, key: 'question' | 'answer', value: string) {
    setViewerEditCoverLetterItems((prev) => prev.map((item) => (item.id === id ? { ...item, [key]: value } : item)))
  }

  function addViewerCoverLetterItem() {
    setViewerEditCoverLetterItems((prev) => [...prev, createEmptyCoverLetterItem()])
  }

  function removeViewerCoverLetterItem(id: string) {
    setViewerEditCoverLetterItems((prev) => {
      const next = prev.filter((item) => item.id !== id)
      return next.length > 0 ? next : [createEmptyCoverLetterItem()]
    })
  }

  async function handleSaveViewerEdits() {
    if (!viewerAsset || !viewerDetail?.asset) {
      return
    }

    if (viewerDetail.asset.type === 'cover_letter') {
      await updateAssetMutation.mutateAsync({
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
      await updateAssetMutation.mutateAsync({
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

  function updateCoverLetterItem(id: string, key: 'question' | 'answer', value: string) {
    setCoverLetterItems((prev) => prev.map((item) => (item.id === id ? { ...item, [key]: value } : item)))
  }

  function removeCoverLetterItem(id: string) {
    setCoverLetterItems((prev) => {
      const next = prev.filter((item) => item.id !== id)
      return next.length > 0 ? next : [createEmptyCoverLetterItem()]
    })
  }

  const viewerDetail = viewerDetailQuery.data
  const linkedApplicationIds = useMemo(
    () =>
      linkDetailQuery.data?.linkedApplications
        .map((linked) => linked.applicationId)
        .filter((id): id is string => Boolean(id)) ?? [],
    [linkDetailQuery.data?.linkedApplications],
  )
  const viewerInterviewContent = parseInterviewContent(
    viewerDetail?.asset.type === 'interview_note' ? viewerDetail.asset.contentText : null,
  )

  useEffect(() => {
    if (!linkTargetAsset) {
      lastHydratedLinkStateRef.current = null
      return
    }

    const hydrationKey = `${linkTargetAsset.id}:${linkedApplicationIds.join(',')}`

    if (lastHydratedLinkStateRef.current === hydrationKey) {
      return
    }

    lastHydratedLinkStateRef.current = hydrationKey

    setSelectedLinkApplicationIds((prev) => {
      if (
        prev.length === linkedApplicationIds.length &&
        prev.every((id, index) => id === linkedApplicationIds[index])
      ) {
        return prev
      }

      return linkedApplicationIds
    })
  }, [linkTargetAsset, linkedApplicationIds])

  useEffect(() => {
    if (!viewerAsset || !viewerDetail?.asset || isViewerEditing) {
      return
    }

    setViewerEditTitle(viewerDetail.asset.title)

    if (viewerDetail.asset.type === 'cover_letter') {
      setViewerEditCoverLetterItems(
        viewerDetail.coverLetterItems.length > 0
          ? viewerDetail.coverLetterItems.map((item) => ({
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
    setViewerEditInterviewDate('')
    setViewerEditInterviewStage('')
    setViewerEditInterviewReview('')
    setViewerEditInterviewNextSteps('')
  }, [
    viewerAsset?.id,
    viewerDetail?.asset?.id,
    viewerDetail?.asset?.updatedAt,
    viewerDetail?.asset?.contentText,
    isViewerEditing,
  ])

  return (
    <>
      <div className="sticky top-0 z-40 flex h-auto flex-wrap items-center gap-2.5 border-b border-[var(--color-border-subtle)] bg-white px-4 py-3 md:h-[64px] md:flex-nowrap md:px-8 md:py-0">
        <MobileSidebarToggle />
        <div className="flex-1 text-[15px] font-semibold text-[var(--color-text-primary)]">지원 자료</div>
        <NotificationBell buttonClassName="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]" />
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-9 items-center rounded-[var(--radius)] bg-[var(--color-primary)] px-4 text-[13.5px] font-semibold text-white hover:bg-[var(--color-primary-hover)]"
        >
          새 자료 추가
        </button>
      </div>

      <div className="flex min-h-[calc(100vh-64px)] min-w-0 flex-col bg-[var(--color-surface)] px-4 py-4 md:px-8 md:py-7">
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div className="flex h-9 w-full items-center gap-2 rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 md:w-[280px]">
            <Search size={14} className="text-[var(--color-text-tertiary)]" />
            <input
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="자료 검색..."
              className="flex-1 border-none bg-transparent text-[13px] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-tertiary)]"
            />
            {searchValue ? (
              <button
                type="button"
                aria-label="검색어 지우기"
                onClick={() => setSearchValue('')}
                className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface-alt)]"
              >
                <X size={12} />
              </button>
            ) : null}
          </div>

          <div className="w-full md:ml-auto md:w-auto">
            <label className="sr-only" htmlFor="materials-sort">
              정렬
            </label>
            <div className="relative md:w-auto">
              <select
                id="materials-sort"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as SortOption)}
                className="h-9 w-full cursor-pointer appearance-none rounded-[var(--radius)] border border-[var(--color-border)] bg-white px-3 pr-9 text-[13px] text-[var(--color-text-secondary)] outline-none md:w-auto"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-tertiary)]" />
            </div>
          </div>
        </div>

        <div className="mb-6 -mx-1 flex items-center gap-2 overflow-x-auto border-b border-[var(--color-border-subtle)] px-1">
          {([
            ['all', '전체'],
            ['resume', '이력서'],
            ['portfolio', '포트폴리오'],
            ['cover_letter', '자기소개서'],
            ['assignment', '과제'],
            ['interview_note', '면접 노트'],
            ['document', '기타 자료'],
          ] as Array<[AssetTab, string]>).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={activeTab === value}
              onClick={() => setActiveTab(value)}
              className={`mb-[-1px] inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-[13.5px] ${
                activeTab === value
                  ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <span>{label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  activeTab === value
                    ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                    : 'bg-[var(--color-surface-alt)] text-[var(--color-text-tertiary)]'
                }`}
              >
                {counts[value]}
              </span>
            </button>
          ))}
        </div>

        {availableTags.length > 0 ? (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTag(null)}
              className={`rounded-full border px-3 py-1.5 text-[12px] ${
                activeTag === null
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] font-semibold text-[var(--color-primary)]'
                  : 'border-[var(--color-border)] bg-white text-[var(--color-text-secondary)]'
              }`}
            >
              전체 태그
            </button>
            {availableTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(tag)}
                className={`rounded-full border px-3 py-1.5 text-[12px] ${
                  activeTag === tag
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] font-semibold text-[var(--color-primary)]'
                    : 'border-[var(--color-border)] bg-white text-[var(--color-text-secondary)]'
                }`}
              >
                # {tag}
              </button>
            ))}
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
        {assetsQuery.isLoading ? (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: PAGE_SIZE }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-white p-5"
                >
                  <Skeleton className="mb-3 h-5 w-[68px]" />
                  <Skeleton className="mb-4 h-5 w-[70%]" />
                  <Skeleton className="mb-4 h-[72px] w-full" />
                  <div className="mb-4 flex gap-2">
                    <Skeleton className="h-6 w-[52px]" />
                    <Skeleton className="h-6 w-[64px]" />
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--color-border-subtle)] pt-3">
                    <div className="space-y-2">
                      <Skeleton className="h-3 w-[88px]" />
                      <Skeleton className="h-3 w-[56px]" />
                    </div>
                    <div className="flex gap-2">
                      <Skeleton className="h-8 w-[56px]" />
                      <Skeleton className="h-8 w-[48px]" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : assets.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white px-8 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)]">
              <FileText size={22} />
            </div>
            <div className="text-[15px] font-semibold text-[var(--color-text-primary)]">표시할 자료가 없어요</div>
            <div className="max-w-[320px] text-[13px] leading-6 text-[var(--color-text-tertiary)]">검색어나 탭 조건을 바꾸거나 새 자료를 추가해 보세요.</div>
          </div>
        ) : (
          <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {pagedAssets.map((asset) => (
              <article
                key={asset.id}
                onClick={() => {
                  setOpenCardMenuId(null)
                  void handleOpenViewer(asset)
                }}
                className="group relative flex cursor-pointer flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-white p-5 transition hover:border-[var(--color-border)] hover:shadow-[0_2px_12px_rgba(0,0,0,0.06)]"
              >
                <div className="absolute right-4 top-4 z-10">
                  <button
                    type="button"
                    aria-label={`${getAssetDisplayTitle(asset)} 메뉴 열기`}
                    onClick={(event) => {
                      event.stopPropagation()
                      setOpenCardMenuId((prev) => (prev === asset.id ? null : asset.id))
                    }}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--color-border-subtle)] bg-white text-[var(--color-text-tertiary)] shadow-sm transition ${
                      openCardMenuId === asset.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    <MoreHorizontal size={15} />
                  </button>
                  {openCardMenuId === asset.id ? (
                    <div className="absolute right-0 top-10 min-w-[120px] rounded-[12px] border border-[var(--color-border-subtle)] bg-white p-1 shadow-[0_12px_28px_rgba(15,17,23,0.12)]">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          void handleDuplicateAsset(asset)
                        }}
                        className="flex w-full items-center justify-start rounded-[8px] px-3 py-2 text-[13px] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]"
                      >
                        복제
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          void handleDeleteAssetById(asset.id)
                        }}
                        className="flex w-full items-center justify-start rounded-[8px] px-3 py-2 text-[13px] text-[var(--color-destructive)] hover:bg-[var(--color-destructive-soft)]"
                      >
                        삭제
                      </button>
                    </div>
                  ) : null}
                </div>
                <button
                  type="button"
                  aria-label={`${asset.title} 열기`}
                  onClick={(event) => {
                    event.stopPropagation()
                    void handleOpenViewer(asset)
                  }}
                  className="flex items-start gap-3 pr-10 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className={`mb-1 inline-flex rounded-[4px] px-2 py-1 text-[11px] font-semibold ${assetTypeBadgeClasses[asset.type]}`}>
                      {assetTypeLabels[asset.type]}
                    </div>
                    <div className="truncate text-[14px] font-semibold text-[var(--color-text-primary)]">{getAssetDisplayTitle(asset)}</div>
                  </div>
                </button>

                {getCardPreview(asset)}

                {asset.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {asset.tags.map((tag) => (
                      <span key={tag} className="rounded-[4px] bg-[var(--color-surface-alt)] px-2 py-1 text-[11px] text-[var(--color-text-secondary)]">
                        # {tag}
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="flex items-center justify-between border-t border-[var(--color-border-subtle)] pt-3">
                  <div>
                    <div className="text-[11.5px] text-[var(--color-text-tertiary)]">{formatUpdatedLabel(asset.updatedAt)}</div>
                    <div className="mt-1 text-[11.5px] text-[var(--color-text-tertiary)]">사용 {asset.usedCount}회</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        setLinkTargetAsset(asset)
                        setSelectedLinkApplicationIds([])
                      }}
                      className="h-8 rounded-[var(--radius-sm)] bg-[var(--color-primary-soft)] px-3 text-[12px] font-semibold text-[var(--color-primary)]"
                    >
                      {asset.type === 'cover_letter' ? '재사용' : '재사용'}
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        void handleOpenViewer(asset)
                      }}
                      className="h-8 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 text-[12px] text-[var(--color-text-secondary)]"
                    >
                      열기
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {assets.length > PAGE_SIZE ? (
          <div className="mt-auto flex items-center justify-center gap-2 pt-6 md:justify-end">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="h-9 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-3 text-[13px] font-medium text-[var(--color-text-secondary)] disabled:cursor-default disabled:opacity-50"
              >
                이전
              </button>
              <div className="min-w-[84px] text-center text-[13px] font-medium text-[var(--color-text-secondary)]">
                {currentPage} / {totalPages}
              </div>
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="h-9 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-3 text-[13px] font-medium text-[var(--color-text-secondary)] disabled:cursor-default disabled:opacity-50"
              >
                다음
              </button>
            </div>
          ) : null}
          </>
        )}
        </div>
      </div>

      {viewerAsset ? (
        <ResponsiveModal
          onClose={() => { setViewerAsset(null); setViewerSignedUrl(null); resetViewerEditState() }}
          overlayClassName="z-[160] bg-[rgba(15,17,23,0.45)] md:p-4"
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
                    <input
                      aria-label="자료 제목 수정"
                      value={viewerEditTitle}
                      onChange={(event) => setViewerEditTitle(event.target.value)}
                      className="w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[16px] font-bold text-[var(--color-text-primary)] outline-none"
                    />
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
                        <button type="button" onClick={() => setIsViewerEditing(false)} className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[12px] text-[var(--color-text-secondary)]">
                          취소
                        </button>
                        <button type="button" onClick={() => { void handleSaveViewerEdits() }} className="h-9 rounded-[var(--radius)] bg-[var(--color-primary)] px-3 text-[12px] font-semibold text-white">
                          저장
                        </button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setIsViewerEditing(true)} className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[12px] text-[var(--color-text-secondary)]">
                        수정
                      </button>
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
                      <input
                        aria-label="면접 일자 수정"
                        value={viewerEditInterviewDate}
                        onChange={(event) => setViewerEditInterviewDate(event.target.value)}
                        className="w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[13px] outline-none"
                      />
                    </section>
                    <section>
                      <div className="mb-2 text-[12.5px] font-semibold text-[var(--color-text-secondary)]">면접 단계</div>
                      <input
                        aria-label="면접 단계 수정"
                        value={viewerEditInterviewStage}
                        onChange={(event) => setViewerEditInterviewStage(event.target.value)}
                        className="w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[13px] outline-none"
                      />
                    </section>
                    <section>
                      <div className="mb-2 text-[12.5px] font-semibold text-[var(--color-text-secondary)]">면접 내용 · 복기</div>
                      <textarea
                        aria-label="면접 내용 수정"
                        value={viewerEditInterviewReview}
                        onChange={(event) => setViewerEditInterviewReview(event.target.value)}
                        className="min-h-[180px] w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-3 text-[13px] leading-6 outline-none"
                      />
                    </section>
                    <section>
                      <div className="mb-2 text-[12.5px] font-semibold text-[var(--color-text-secondary)]">다음에 준비할 점</div>
                      <textarea
                        aria-label="다음 준비 수정"
                        value={viewerEditInterviewNextSteps}
                        onChange={(event) => setViewerEditInterviewNextSteps(event.target.value)}
                        className="min-h-[120px] w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-3 text-[13px] leading-6 outline-none"
                      />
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
                <div className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#F3E8FF] text-[#7C3AED]">
                  <FileText size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  {isViewerEditing ? (
                    <input
                      aria-label="자료 제목 수정"
                      value={viewerEditTitle}
                      onChange={(event) => setViewerEditTitle(event.target.value)}
                      className="w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[16px] font-bold text-[var(--color-text-primary)] outline-none"
                    />
                  ) : (
                    <div className="truncate text-[16px] font-bold text-[var(--color-text-primary)]">{viewerDetail?.asset.title ?? viewerAsset.title}</div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {viewerDetail?.asset ? (
                    isViewerEditing ? (
                      <>
                        <button type="button" onClick={() => setIsViewerEditing(false)} className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[12px] text-[var(--color-text-secondary)]">
                          취소
                        </button>
                        <button type="button" onClick={() => { void handleSaveViewerEdits() }} className="h-9 rounded-[var(--radius)] bg-[var(--color-primary)] px-3 text-[12px] font-semibold text-white">
                          저장
                        </button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setIsViewerEditing(true)} className="h-9 rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[12px] text-[var(--color-text-secondary)]">
                        수정
                      </button>
                    )
                  ) : null}
                  <button type="button" onClick={() => { setViewerAsset(null); setViewerSignedUrl(null); resetViewerEditState() }} className="text-[18px] text-[var(--color-text-tertiary)]">×</button>
                </div>
              </ResponsiveModalHeader>
              <ResponsiveModalBody className="space-y-4 px-4 py-4 md:max-h-[640px] md:px-6 md:py-5">
                {viewerDetailQuery.isLoading ? (
                  <div className="flex min-h-[220px] items-center justify-center rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-6 py-10 text-center text-[13px] text-[var(--color-text-tertiary)]">
                    자기소개서를 불러오는 중입니다.
                  </div>
                ) : isViewerEditing ? (
                  <>
                    {viewerEditCoverLetterItems.map((item, index) => (
                      <article key={item.id} className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[11px] font-bold text-[var(--color-primary)]">{index + 1}</div>
                          <button type="button" onClick={() => removeViewerCoverLetterItem(item.id)} className="text-[12px] text-[var(--color-text-tertiary)]">
                            항목 삭제
                          </button>
                        </div>
                        <input
                          aria-label={`질문 수정 ${index + 1}`}
                          value={item.question}
                          onChange={(event) => updateViewerCoverLetterItem(item.id, 'question', event.target.value)}
                          className="mb-3 w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[13px] outline-none"
                        />
                        <textarea
                          aria-label={`답변 수정 ${index + 1}`}
                          value={item.answer}
                          onChange={(event) => updateViewerCoverLetterItem(item.id, 'answer', event.target.value)}
                          className="min-h-[140px] w-full rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-3 text-[13px] leading-6 outline-none"
                        />
                      </article>
                    ))}
                    <button type="button" onClick={addViewerCoverLetterItem} className="w-full rounded-[var(--radius)] border border-dashed border-[var(--color-border)] px-4 py-3 text-[13px] text-[var(--color-text-secondary)]">
                      문항 추가
                    </button>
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
                  <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-6 py-10 text-center text-[13px] text-[var(--color-text-tertiary)]">
                    표시할 자기소개서 문항이 없습니다.
                  </div>
                )}
              </ResponsiveModalBody>
            </div>
          ) : viewerDetail?.asset.contentText && !viewerAsset.fileUrl && !viewerAsset.externalUrl ? (
            <div className="flex h-[100dvh] w-full flex-col rounded-none bg-white shadow-[0_20px_60px_rgba(0,0,0,0.15)] md:h-auto md:max-w-[760px] md:rounded-[var(--radius-xl)]" role="dialog" aria-label="작성 내용 보기">
              <ResponsiveModalHeader className="flex items-center gap-3 border-b border-[var(--color-border-subtle)] px-4 py-4 md:px-6 md:py-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#FEE2E2] text-[#DC2626]">
                  <FileText size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] font-bold text-[var(--color-text-primary)]">{viewerDetail.asset.title}</div>
                </div>
                <button type="button" onClick={() => { setViewerAsset(null); setViewerSignedUrl(null); resetViewerEditState() }} className="text-[18px] text-[var(--color-text-tertiary)]">×</button>
              </ResponsiveModalHeader>
              <ResponsiveModalBody className="px-4 py-4 md:max-h-[640px] md:px-6 md:py-5">
                <div className="whitespace-pre-wrap rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-4 text-[13px] leading-7 text-[var(--color-text-secondary)]">
                  {viewerDetail.asset.contentText}
                </div>
              </ResponsiveModalBody>
            </div>
          ) : (
            <div className="flex h-[100dvh] w-full flex-col rounded-none bg-white shadow-[0_20px_60px_rgba(0,0,0,0.15)] md:h-auto md:max-w-[860px] md:rounded-[var(--radius-xl)]" role="dialog" aria-label="파일 미리보기">
              <ResponsiveModalHeader className="flex items-center gap-3 border-b border-[var(--color-border-subtle)] px-4 py-4 md:px-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#FEE2E2] text-[#DC2626]">
                  <FileText size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold text-[var(--color-text-primary)]">{viewerAsset.title}</div>
                </div>
                {viewerAsset.fileUrl || viewerAsset.externalUrl ? (
                  <button type="button" onClick={() => { void handleDownloadViewerAsset() }} className="inline-flex h-9 items-center gap-1 rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[12px] text-[var(--color-text-secondary)]">
                    <Download size={14} />
                    다운로드
                  </button>
                ) : null}
                <button type="button" onClick={() => { setViewerAsset(null); setViewerSignedUrl(null); resetViewerEditState() }} className="text-[18px] text-[var(--color-text-tertiary)]">×</button>
              </ResponsiveModalHeader>
              <ResponsiveModalBody className="flex min-h-0 items-center justify-center bg-[#F7F8FA] p-0 md:min-h-[640px]">
                {viewerSignedUrl ? (
                  viewerAsset.fileUrl?.toLowerCase().endsWith('.pdf') ? (
                    <iframe title={viewerAsset.title} src={viewerSignedUrl} className="h-full min-h-0 w-full border-0 bg-white md:h-[640px] md:rounded-b-[var(--radius-xl)]" />
                  ) : (
                    <div className="rounded-[18px] border border-[var(--color-border-subtle)] bg-white px-10 py-16 text-center">
                      <FileText size={42} className="mx-auto mb-4 text-[var(--color-text-tertiary)]" />
                      <div className="text-[14px] font-semibold text-[var(--color-text-primary)]">{viewerAsset.title}</div>
                    </div>
                  )
                ) : (
                  <div className="rounded-[18px] border border-[var(--color-border-subtle)] bg-white px-10 py-16 text-center">
                    <FileText size={42} className="mx-auto mb-4 text-[var(--color-text-tertiary)]" />
                    <div className="text-[14px] font-semibold text-[var(--color-text-primary)]">{viewerAsset.title}</div>
                    <div className="mt-2 text-[12.5px] text-[var(--color-text-tertiary)]">파일 URL을 불러오는 중이거나 미리보기를 지원하지 않습니다.</div>
                  </div>
                )}
              </ResponsiveModalBody>
            </div>
          )}
        </ResponsiveModal>
      ) : null}

      {linkTargetAsset ? (
        <ResponsiveModal
          onClose={() => { setLinkTargetAsset(null); setSelectedLinkApplicationIds([]) }}
          overlayClassName="z-[170] bg-[rgba(15,17,23,0.45)] md:p-4"
          panelClassName="shadow-[0_20px_60px_rgba(0,0,0,0.15)] md:max-w-[620px] md:rounded-[var(--radius-xl)]"
          dialogClassName="flex min-h-0 flex-1 flex-col"
          ariaLabel="지원서에 연결"
        >
            <div className="flex items-center gap-3 border-b border-[var(--color-border-subtle)] px-4 py-4 md:px-6 md:py-5">
              <div className="flex-1">
                <div className="text-[16px] font-bold text-[var(--color-text-primary)]">지원서에 연결</div>
                <div className="mt-1 text-[12.5px] text-[var(--color-text-tertiary)]">{linkTargetAsset.title}</div>
              </div>
              <button type="button" onClick={() => { setLinkTargetAsset(null); setSelectedLinkApplicationIds([]) }} className="text-[18px] text-[var(--color-text-tertiary)]">×</button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col px-4 py-4 md:px-6 md:py-5">
              <div className="max-h-[320px] space-y-3 overflow-y-auto pr-1 md:max-h-[420px]">
                {linkableApplications.map((application) => {
                  const checked = selectedLinkApplicationIds.includes(application.id)

                  return (
                    <label
                      key={application.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-[var(--radius)] border px-4 py-3 ${
                        checked ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]' : 'border-[var(--color-border-subtle)] bg-white'
                      }`}
                    >
                      <input
                        aria-label={`${application.companyName} · ${application.roleName}`}
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleLinkApplication(application.id)}
                        className="h-4 w-4"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium text-[var(--color-text-primary)]">{application.companyName}</div>
                        <div className="text-[12px] text-[var(--color-text-tertiary)]">{application.roleName}</div>
                      </div>
                    </label>
                  )
                })}
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-[var(--color-border-subtle)] px-4 py-4 md:px-6">
              <button type="button" onClick={() => { setLinkTargetAsset(null); setSelectedLinkApplicationIds([]) }} className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-4 text-[13px] text-[var(--color-text-secondary)]">
                취소
              </button>
              <button type="button" onClick={handleLinkAsset} className="h-[38px] rounded-[var(--radius)] bg-[var(--color-primary)] px-5 text-[13.5px] font-semibold text-white">
                연결 저장
              </button>
            </div>
        </ResponsiveModal>
      ) : null}

      {isCreateModalOpen ? (
        <ResponsiveModal
          onClose={closeCreateModal}
          overlayClassName="z-[200] bg-[rgba(15,17,23,0.45)] md:p-4"
          panelClassName="overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.15)] md:max-h-[calc(100vh-48px)] md:w-[560px] md:rounded-[var(--radius-xl)]"
          dialogClassName="flex min-h-0 flex-1 flex-col"
          ariaLabel="자료 추가"
        >
            <div className="shrink-0 flex items-center gap-3 border-b border-[var(--color-border-subtle)] px-4 py-4 md:px-6 md:py-5">
              <div className="flex-1 text-[16px] font-bold text-[var(--color-text-primary)]">자료 추가</div>
              <button type="button" onClick={closeCreateModal} className="text-[18px] text-[var(--color-text-tertiary)]">×</button>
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
                  <div className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">파일 <span className="text-[var(--color-destructive)]">*</span></div>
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
                      <Upload size={18} />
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
                    <label htmlFor="upload-type" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">자료 유형</label>
                    <select id="upload-type" value={uploadType} onChange={(event) => setUploadType(event.target.value as AssetType)} className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]">
                      <option value="resume">이력서</option>
                      <option value="portfolio">포트폴리오</option>
                      <option value="assignment">과제</option>
                      <option value="document">기타 문서</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="upload-title" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">자료 이름 <span className="text-[var(--color-destructive)]">*</span></label>
                    <input id="upload-title" aria-label="자료 이름" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" value={uploadTitle} onChange={(event) => setUploadTitle(event.target.value)} />
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="upload-linked-application" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">연결된 지원 (선택)</label>
                      <select id="upload-linked-application" aria-label="연결된 지원 (선택)" value={uploadLinkedApplicationId} onChange={(event) => setUploadLinkedApplicationId(event.target.value)} className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]">
                        <option value="">선택 안 함</option>
                        {linkableApplications.map((application) => (
                          <option key={application.id} value={application.id}>{application.companyName} · {application.roleName}</option>
                        ))}
                      </select>
                    </div>
                    <TagCombobox
                      inputId="upload-tags"
                      label="태그 (선택)"
                      placeholder="예: 백엔드"
                      inputValue={uploadTags}
                      selectedTags={selectedUploadTags}
                      availableTags={availableTags}
                      onInputChange={setUploadTags}
                      onSelectTag={addSelectedUploadTag}
                      onRemoveTag={removeSelectedUploadTag}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="write-type" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">작성 유형</label>
                    <select id="write-type" aria-label="작성 유형" value={writeType} onChange={(event) => setWriteType(event.target.value as 'cover_letter' | 'interview_note')} className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]">
                      <option value="cover_letter">자기소개서</option>
                      <option value="interview_note">면접 노트</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="write-title" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">제목 <span className="text-[var(--color-destructive)]">*</span></label>
                    <input id="write-title" aria-label="제목" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" value={writeTitle} onChange={(event) => setWriteTitle(event.target.value)} />
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="write-linked-application" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">연결된 지원 (선택)</label>
                      <select id="write-linked-application" aria-label="연결된 지원 (선택)" value={writeLinkedApplicationId} onChange={(event) => setWriteLinkedApplicationId(event.target.value)} className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]">
                        <option value="">선택 안 함</option>
                        {linkableApplications.map((application) => (
                          <option key={application.id} value={application.id}>{application.companyName} · {application.roleName}</option>
                        ))}
                      </select>
                    </div>
                    <TagCombobox
                      inputId="write-tags"
                      label="태그 (선택)"
                      placeholder="예: 면접"
                      inputValue={writeTags}
                      selectedTags={selectedWriteTags}
                      availableTags={availableTags}
                      onInputChange={setWriteTags}
                      onSelectTag={addSelectedWriteTag}
                      onRemoveTag={removeSelectedWriteTag}
                    />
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
                              <button type="button" onClick={() => removeCoverLetterItem(item.id)} className="text-[14px] text-[var(--color-text-tertiary)]">×</button>
                            </div>
                            <textarea aria-label={`질문 ${index + 1}`} className="mb-2 min-h-[60px] w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-[13px]" placeholder="자기소개서 질문을 입력하세요" value={item.question} onChange={(event) => updateCoverLetterItem(item.id, 'question', event.target.value)} />
                            <div className="mb-2 text-[11.5px] font-semibold text-[var(--color-text-secondary)]">답변</div>
                            <textarea aria-label={`답변 ${index + 1}`} className="min-h-[110px] w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-[13px]" placeholder="답변을 입력하세요..." value={item.answer} onChange={(event) => updateCoverLetterItem(item.id, 'answer', event.target.value)} />
                            <div className="mt-1 text-right text-[11px] text-[var(--color-text-tertiary)]">{item.answer.length}자</div>
                          </div>
                        ))}
                      </div>
                      <button type="button" onClick={() => setCoverLetterItems((prev) => [...prev, createEmptyCoverLetterItem()])} className="mt-3 flex w-full items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] px-4 py-3 text-[13px] text-[var(--color-text-tertiary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]">
                        질문 · 답변 항목 추가
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="interview-date" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">면접 날짜</label>
                        <input id="interview-date" type="date" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" value={interviewDate} onChange={(event) => setInterviewDate(event.target.value)} />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="interview-stage" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">면접 단계</label>
                        <select id="interview-stage" className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 text-[13.5px]" value={interviewStage} onChange={(event) => setInterviewStage(event.target.value)}>
                          <option value="1차 면접">1차 면접</option>
                          <option value="2차 면접">2차 면접</option>
                          <option value="최종 면접">최종 면접</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="interview-review" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">면접 내용 · 복기</label>
                        <textarea id="interview-review" className="min-h-[120px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[13.5px]" placeholder="면접에서 받은 질문과 답변, 분위기, 인상 등을 적어주세요." value={interviewReview} onChange={(event) => setInterviewReview(event.target.value)} />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="interview-next-steps" className="text-[12.5px] font-semibold text-[var(--color-text-secondary)]">다음에 준비할 점</label>
                        <textarea id="interview-next-steps" className="min-h-[88px] rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2 text-[13.5px]" placeholder="다음 면접 전에 보완할 점을 적어주세요." value={interviewNextSteps} onChange={(event) => setInterviewNextSteps(event.target.value)} />
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="shrink-0 flex justify-end gap-2 border-t border-[var(--color-border-subtle)] px-4 py-4 md:px-6">
              <button type="button" onClick={closeCreateModal} className="h-[38px] rounded-[var(--radius)] border border-[var(--color-border)] px-4 text-[13px] text-[var(--color-text-secondary)]">취소</button>
              <button type="button" disabled={isCreatingAsset || createAssetMutation.isPending || !canSubmitCreateAsset} onClick={handleCreateAsset} className="inline-flex h-[38px] items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--color-primary)] px-5 text-[13.5px] font-semibold text-white disabled:opacity-70">
                {isCreatingAsset || createAssetMutation.isPending ? <LoaderCircle size={15} className="animate-spin" /> : null}
                {isCreatingAsset || createAssetMutation.isPending ? '저장 중...' : '저장'}
              </button>
            </div>
        </ResponsiveModal>
      ) : null}
    </>
  )
}
