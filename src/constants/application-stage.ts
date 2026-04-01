import type { Database } from '@/types/database'

export type ApplicationStage = Database['public']['Enums']['application_stage']
export type ResultStatus = Database['public']['Enums']['result_status']
export type SourcePlatform = Database['public']['Enums']['source_platform']
export type CompanyGroup = Database['public']['Enums']['company_group']

export const APPLICATION_STAGES: ApplicationStage[] = [
  'planned',
  'applied',
  'document_pass',
  'aptitude_test',
  'test_or_assignment',
  'first_interview',
  'second_interview',
  'final_interview',
  'offer',
  'rejected',
]

export const SELECTABLE_APPLICATION_STAGES: ApplicationStage[] = APPLICATION_STAGES.filter(
  (stage) => stage !== 'offer' && stage !== 'rejected',
)

export const ENDED_STAGES: ApplicationStage[] = ['offer', 'rejected']
export const ENDED_RESULT_STATUSES: ResultStatus[] = ['passed', 'failed', 'cancelled']

export function isEndedApplication(stage: ApplicationStage, resultStatus: ResultStatus) {
  return ENDED_STAGES.includes(stage) || ENDED_RESULT_STATUSES.includes(resultStatus)
}

export function getStageDisplay(stage: ApplicationStage) {
  if (stage === 'offer' || stage === 'rejected') {
    return {
      label: '전형 종료',
      badgeClass: 'bg-[#F3F4F6] text-[#6B7280]',
    }
  }

  return {
    label: STAGE_LABELS[stage],
    badgeClass: STAGE_BADGE_CLASSES[stage],
  }
}

export const STAGE_LABELS: Record<ApplicationStage, string> = {
  planned: '지원 예정',
  applied: '지원 완료',
  document_pass: '서류 합격',
  aptitude_test: '인적성검사',
  test_or_assignment: '코테/과제',
  first_interview: '1차 면접',
  second_interview: '2차 면접',
  final_interview: '최종 면접',
  offer: '합격',
  rejected: '불합격',
}

// Kanban column groupings
export const KANBAN_COLUMNS = [
  {
    id: 'prep',
    label: '준비 중',
    stages: ['planned'] as ApplicationStage[],
    dotColor: '#9DA3AE',
  },
  {
    id: 'applied',
    label: '지원 완료',
    stages: ['applied'] as ApplicationStage[],
    dotColor: '#3B82F6',
  },
  {
    id: 'progress',
    label: '전형 진행 중',
    stages: ['document_pass', 'aptitude_test', 'test_or_assignment', 'first_interview', 'second_interview', 'final_interview'] as ApplicationStage[],
    dotColor: '#8B5CF6',
  },
  {
    id: 'ended',
    label: '종료',
    stages: ['offer', 'rejected'] as ApplicationStage[],
    dotColor: '#9DA3AE',
  },
]

export const STAGE_BADGE_CLASSES: Record<ApplicationStage, string> = {
  planned: 'bg-[#F3F4F6] text-[#4B5563]',
  applied: 'bg-[#EFF6FF] text-[#2563EB]',
  document_pass: 'bg-[#F5F3FF] text-[#7C3AED]',
  aptitude_test: 'bg-[#FFF7ED] text-[#C2410C]',
  test_or_assignment: 'bg-[#ECFDF5] text-[#065F46]',
  first_interview: 'bg-[#EFF6FF] text-[#1D4ED8]',
  second_interview: 'bg-[#F0F9FF] text-[#0369A1]',
  final_interview: 'bg-[#FFF7ED] text-[#C2410C]',
  offer: 'bg-[#ECFDF5] text-[#059669]',
  rejected: 'bg-[#FEF2F2] text-[#DC2626]',
}

export const RESULT_STATUS_LABELS: Record<ResultStatus, string> = {
  pending: '결과 대기',
  passed: '합격',
  failed: '불합격',
  cancelled: '취소',
}

export const RESULT_STATUS_CLASSES: Record<ResultStatus, string> = {
  pending: 'bg-[#F1F3F5] text-[#9DA3AE]',
  passed: 'bg-[#ECFDF5] text-[#059669]',
  failed: 'bg-[#FEF2F2] text-[#DC2626]',
  cancelled: 'bg-[#F9FAFB] text-[#9CA3AF]',
}

export const SOURCE_PLATFORM_LABELS: Record<SourcePlatform, string> = {
  saramin: '사람인',
  jobkorea: '잡코리아',
  wanted: '원티드',
  linkedin: '링크드인',
  company_site: '기업 홈페이지',
  other: '기타',
}

export const COMPANY_GROUP_LABELS: Record<CompanyGroup, string> = {
  large_enterprise: '대기업',
  mid_sized: '중견기업',
  startup: '스타트업',
  public: '공기업/공공기관',
  foreign_company: '외국계',
  other: '기타',
}
