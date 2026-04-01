'use client'

import { useEffect, useRef } from 'react'
import { RESULT_STATUS_CLASSES, RESULT_STATUS_LABELS } from '@/constants/application-stage'
import type { ResultStatus } from '@/constants/application-stage'

const RESULT_STATUSES = Object.keys(RESULT_STATUS_LABELS) as ResultStatus[]

interface Props {
  currentResult: ResultStatus
  anchorRect: DOMRect
  anchorEl: HTMLElement
  onSelect: (result: ResultStatus) => void
  onClose: () => void
}

export function ResultChangeDropdown({ currentResult, anchorRect, anchorEl, onSelect, onClose }: Props) {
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
      {RESULT_STATUSES.map((result) => (
        <button
          key={result}
          type="button"
          onClick={() => {
            onSelect(result)
            onClose()
          }}
          className={`flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-surface)] ${result === currentResult ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-medium' : 'text-[var(--color-text-primary)]'}`}
        >
          <span className={`inline-flex rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold ${RESULT_STATUS_CLASSES[result]}`}>
            {RESULT_STATUS_LABELS[result]}
          </span>
        </button>
      ))}
    </div>
  )
}
