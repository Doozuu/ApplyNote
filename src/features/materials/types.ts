export type AssetType = 'resume' | 'cover_letter' | 'portfolio' | 'assignment' | 'interview_note' | 'document'

export interface AssetsListParams {
  type?: AssetType
  q?: string
  sortBy?: 'updated_at' | 'title'
  order?: 'asc' | 'desc'
}

export interface AssetListItem {
  id: string
  type: AssetType
  title: string
  fileUrl: string | null
  externalUrl: string | null
  versionLabel: string | null
  updatedAt: string
  usedCount: number
  tags: string[]
}

export interface AssetsListResponse {
  data: AssetListItem[]
  meta: {
    page: number
    pageSize: number
    total: number
  }
}

export interface AssetDetail {
  id: string
  type: AssetType
  title: string
  fileUrl: string | null
  externalUrl: string | null
  contentText: string | null
  versionLabel: string | null
  sourceAssetId: string | null
  createdAt: string
  updatedAt: string
  tags: string[]
}

export interface LinkedApplication {
  applicationId: string | null
  companyName: string | null
  roleName: string | null
  usageType: string | null
}

export interface CoverLetterItem {
  id: string
  question: string
  answer: string
  sortOrder: number
}

export interface AssetDetailResponse {
  asset: AssetDetail
  linkedApplications: LinkedApplication[]
  coverLetterItems: CoverLetterItem[]
}

export interface CreateAssetInput {
  type: AssetType
  title: string
  fileUrl?: string
  externalUrl?: string
  contentText?: string
  versionLabel?: string
  tags?: string[]
  linkedApplicationIds?: string[]
  coverLetterItems?: Array<{
    question: string
    answer: string
  }>
}

export interface UpdateAssetInput {
  type?: AssetType
  title?: string
  fileUrl?: string | null
  externalUrl?: string | null
  contentText?: string | null
  versionLabel?: string | null
  coverLetterItems?: Array<{
    question: string
    answer: string
  }>
}
