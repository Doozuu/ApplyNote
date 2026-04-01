import { getStageDisplay } from '@/constants/application-stage'
import type { ApplicationStage } from '@/constants/application-stage'

interface Props {
  stage: ApplicationStage
  className?: string
}

export function ApplicationStageBadge({ stage, className = '' }: Props) {
  const stageDisplay = getStageDisplay(stage)

  return (
    <span
      className={`inline-flex items-center rounded-[6px] px-2.5 py-1 text-[12px] font-semibold ${stageDisplay.badgeClass} ${className}`}
    >
      {stageDisplay.label}
    </span>
  )
}
