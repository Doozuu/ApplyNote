'use client'

import { useEffect, useRef } from 'react'
import { STAGE_LABELS, STAGE_BADGE_CLASSES, SELECTABLE_APPLICATION_STAGES } from '@/constants/application-stage'
import type { ApplicationStage } from '@/constants/application-stage'

interface Props {
  currentStage: ApplicationStage
  anchorRect: DOMRect
  anchorEl: HTMLElement
  onSelect: (stage: ApplicationStage) => void
  onClose: () => void
}

export function StageChangeDropdown({ currentStage, anchorRect, anchorEl, onSelect, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node
      if (anchorEl.contains(target)) {
        return
      }

      if (ref.current && !ref.current.contains(target)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [anchorEl, onClose])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])

  const top = anchorRect.bottom + window.scrollY + 6
  const left = anchorRect.left + window.scrollX

  return (
    <div
      ref={ref}
      className="fixed z-[200] min-w-[160px] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white p-1 shadow-[0_8px_32px_rgba(0,0,0,0.12),0_2px_8px_rgba(0,0,0,0.06)]"
      style={{ top, left }}
    >
      {SELECTABLE_APPLICATION_STAGES.map((stage) => (
        <button
          key={stage}
          type="button"
          onClick={() => { onSelect(stage); onClose() }}
          className={`flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-surface)] ${stage === currentStage ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-medium' : 'text-[var(--color-text-primary)]'}`}
        >
          <span className={`inline-flex rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold ${STAGE_BADGE_CLASSES[stage]}`}>
            {STAGE_LABELS[stage]}
          </span>
        </button>
      ))}
    </div>
  )
}
