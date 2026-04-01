import {
  getStageDisplay,
  RESULT_STATUS_LABELS,
  RESULT_STATUS_CLASSES,
} from '@/constants/application-stage'
import { getApplicationDday, formatDeadlineDate } from '../utils/get-application-dday'
import type { ApplicationListItem, ApplicationListItemVm } from '../types'
import { differenceInCalendarDays, parseISO } from 'date-fns'

function formatUpdatedLabel(updatedAt: string): string {
  const updatedDate = parseISO(updatedAt)
  updatedDate.setHours(0, 0, 0, 0)

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const diff = differenceInCalendarDays(today, updatedDate)

  if (diff <= 0) return '오늘'
  if (diff === 1) return '어제'
  return `${diff}일 전`
}

export function mapApplicationToVm(app: ApplicationListItem): ApplicationListItemVm {
  const { label: ddayLabel, cssClass: ddayClass } = getApplicationDday(app.deadlineAt)
  const deadlineLabel = formatDeadlineDate(app.deadlineAt)
  const companyInitial = app.companyName.charAt(0).toUpperCase()
  const stageDisplay = getStageDisplay(app.currentStage)

  return {
    id: app.id,
    companyName: app.companyName,
    roleName: app.roleName,
    companyInitial,
    currentStage: app.currentStage,
    stageLabel: stageDisplay.label,
    stageBadgeClass: stageDisplay.badgeClass,
    resultStatus: app.resultStatus,
    resultLabel: RESULT_STATUS_LABELS[app.resultStatus],
    resultBadgeClass: RESULT_STATUS_CLASSES[app.resultStatus],
    deadlineAt: app.deadlineAt,
    deadlineLabel,
    ddayLabel,
    ddayClass,
    lastActivityAt: app.lastActivityAt,
    endedAt: app.endedAt,
    updatedLabel: formatUpdatedLabel(app.updatedAt),
  }
}
