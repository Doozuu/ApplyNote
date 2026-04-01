import { SELECTABLE_APPLICATION_STAGES, STAGE_LABELS, SOURCE_PLATFORM_LABELS, COMPANY_GROUP_LABELS } from '@/constants/application-stage'
import type { ApplicationStage, SourcePlatform, CompanyGroup } from '@/constants/application-stage'

export const STAGE_SELECT_OPTIONS = SELECTABLE_APPLICATION_STAGES.map((value) => ({
  value,
  label: STAGE_LABELS[value],
}))

export const SOURCE_PLATFORM_OPTIONS = Object.entries(SOURCE_PLATFORM_LABELS).map(([value, label]) => ({
  value: value as SourcePlatform,
  label,
}))

export const COMPANY_GROUP_OPTIONS = Object.entries(COMPANY_GROUP_LABELS).map(([value, label]) => ({
  value: value as CompanyGroup,
  label,
}))

export const INDUSTRY_OPTIONS = [
  'IT / 소프트웨어',
  '플랫폼 / 인터넷 서비스',
  'AI / 데이터',
  '게임',
  '핀테크 / 금융',
  '이커머스 / 리테일',
  '콘텐츠 / 미디어',
  '헬스케어 / 바이오',
  '교육 / 에듀테크',
  '모빌리티 / 자동차',
  '제조 / 산업재',
  '물류 / 유통',
  '광고 / 마케팅 / 에이전시',
  '공기업 / 공공 / 비영리',
  '기타',
]
