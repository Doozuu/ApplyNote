import { STAGE_BADGE_CLASSES, STAGE_LABELS } from '@/constants/application-stage'
import type { ApplicationStage } from '@/constants/application-stage'

interface Props {
  stage: ApplicationStage
  className?: string
}

export function ApplicationStageBadge({ stage, className = '' }: Props) {
  return (
    <span
      className={`inline-flex items-center rounded-[6px] px-2.5 py-1 text-[12px] font-semibold ${STAGE_BADGE_CLASSES[stage]} ${className}`}
    >
      {STAGE_LABELS[stage]}
    </span>
  )
}
