import type { ApplicationStage, ResultStatus, SourcePlatform, CompanyGroup } from '@/constants/application-stage'

export interface ApplicationListItem {
  id: string
  companyName: string
  roleName: string
  companyGroup: CompanyGroup | null
  industry: string | null
  sourcePlatform: SourcePlatform
  currentStage: ApplicationStage
  resultStatus: ResultStatus
  appliedAt: string | null
  deadlineAt: string | null
  lastActivityAt: string | null
  endedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface ApplicationDetail extends ApplicationListItem {
  postingUrl: string | null
  postingTitle: string | null
  postingSummary: string | null
  location: string | null
  salaryInfo: string | null
  resultAnnouncedAt: string | null
  employmentType: string | null
  notes: string | null
  updatedAt: string
}

export interface ApplicationListItemVm {
  id: string
  companyName: string
  roleName: string
  companyInitial: string
  currentStage: ApplicationStage
  stageLabel: string
  stageBadgeClass: string
  resultStatus: ResultStatus
  resultLabel: string
  resultBadgeClass: string
  deadlineAt: string | null
  deadlineLabel: string
  ddayLabel: string | null
  ddayClass: string | null
  lastActivityAt: string | null
  endedAt: string | null
  updatedLabel: string
}

export interface ApplicationsFilterParams {
  q?: string
  companyName?: string
  roleName?: string
  currentStage?: ApplicationStage
  currentStages?: ApplicationStage[]
  resultStatus?: ResultStatus
  resultStatuses?: ResultStatus[]
  industry?: string
  sourcePlatform?: SourcePlatform
  scope?: 'all' | 'active' | 'this_week' | 'result_followup' | 'ended'
  sortBy?: 'updated_at' | 'deadline_at' | 'created_at' | 'company_name'
  order?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}

export interface CreateApplicationInput {
  companyName: string
  roleName: string
  companyGroup?: CompanyGroup | null
  industry?: string | null
  employmentType?: string | null
  sourcePlatform?: SourcePlatform
  postingUrl?: string | null
  postingTitle?: string | null
  postingSummary?: string | null
  currentStage?: ApplicationStage
  resultStatus?: ResultStatus
  appliedAt?: string | null
  deadlineAt?: string | null
  notes?: string | null
}

export interface UpdateApplicationInput extends Partial<CreateApplicationInput> {
  id: string
}
