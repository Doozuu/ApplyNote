import type { ApplicationStage } from '@/constants/application-stage'
import type { EventItem } from '../types'

export type ScheduleFormOptionId =
  | 'deadline'
  | 'aptitude_test'
  | 'coding_test'
  | 'first_interview'
  | 'second_interview'
  | 'final_interview'
  | 'result_expected'
  | 'custom'

export interface ScheduleFormOption {
  id: ScheduleFormOptionId
  label: string
  eventType: EventItem['type']
  stage: ApplicationStage | null
  title: string
}

export const SCHEDULE_FORM_OPTIONS: ScheduleFormOption[] = [
  { id: 'deadline', label: '서류 마감', eventType: 'deadline', stage: 'applied', title: '서류 마감' },
  { id: 'aptitude_test', label: '인적성검사', eventType: 'assignment', stage: 'aptitude_test', title: '인적성검사' },
  { id: 'coding_test', label: '코테/과제', eventType: 'coding_test', stage: 'test_or_assignment', title: '코테/과제' },
  { id: 'first_interview', label: '1차 면접', eventType: 'interview', stage: 'first_interview', title: '1차 면접' },
  { id: 'second_interview', label: '2차 면접', eventType: 'interview', stage: 'second_interview', title: '2차 면접' },
  { id: 'final_interview', label: '최종 면접', eventType: 'interview', stage: 'final_interview', title: '최종 면접' },
  { id: 'result_expected', label: '결과 발표', eventType: 'result_expected', stage: null, title: '결과 발표' },
  { id: 'custom', label: '기타', eventType: 'custom', stage: null, title: '기타' },
]

export function getScheduleFormOption(optionId: ScheduleFormOptionId) {
  return SCHEDULE_FORM_OPTIONS.find((option) => option.id === optionId) ?? SCHEDULE_FORM_OPTIONS[0]
}
