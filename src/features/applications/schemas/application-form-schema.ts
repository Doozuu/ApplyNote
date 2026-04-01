import { z } from 'zod'
import { APPLICATION_STAGES } from '@/constants/application-stage'

const sourcePlatformSchema = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.enum(['saramin', 'jobkorea', 'wanted', 'linkedin', 'company_site', 'other'], {
    error: '지원 플랫폼을 선택해주세요',
  }),
)

const currentStageSchema = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.enum(APPLICATION_STAGES as [string, ...string[]], {
    error: '현재 단계를 선택해주세요',
  }),
)

export const createApplicationSchema = z.object({
  companyName: z.string().min(1, '회사명을 입력해주세요').max(120, '회사명은 120자 이내로 입력해주세요'),
  roleName: z.string().min(1, '직무명을 입력해주세요').max(120, '직무명은 120자 이내로 입력해주세요'),
  companyGroup: z.preprocess(
    (value) => (value === '' ? null : value),
    z.enum(['large_enterprise', 'mid_sized', 'startup', 'public', 'foreign_company', 'other']).nullish(),
  ),
  industry: z.string().nullish(),
  employmentType: z.string().nullish(),
  sourcePlatform: sourcePlatformSchema,
  postingUrl: z.string().url('올바른 URL을 입력해주세요').nullish().or(z.literal('')),
  postingTitle: z.string().nullish(),
  postingSummary: z.string().nullish(),
  currentStage: currentStageSchema,
  resultStatus: z.enum(['pending', 'passed', 'failed', 'cancelled']).optional(),
  appliedAt: z.string().nullish(),
  deadlineAt: z.string().nullish(),
  notes: z.string().nullish(),
})

export type CreateApplicationFormInput = z.input<typeof createApplicationSchema>
export type CreateApplicationFormValues = z.output<typeof createApplicationSchema>

export const applicationFilterSchema = z.object({
  q: z.string().optional(),
  companyName: z.string().optional(),
  roleName: z.string().optional(),
  currentStage: z.enum(APPLICATION_STAGES as [string, ...string[]]).optional(),
  currentStages: z.array(z.enum(APPLICATION_STAGES as [string, ...string[]])).optional(),
  resultStatus: z.enum(['pending', 'passed', 'failed', 'cancelled']).optional(),
  resultStatuses: z.array(z.enum(['pending', 'passed', 'failed', 'cancelled'])).optional(),
  industry: z.string().optional(),
  sourcePlatform: z.enum(['saramin', 'jobkorea', 'wanted', 'linkedin', 'company_site', 'other']).optional(),
  scope: z.enum(['all', 'active', 'this_week', 'result_followup', 'ended']).optional(),
  sortBy: z.enum(['updated_at', 'deadline_at', 'created_at', 'company_name']).optional(),
  order: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
})
