import { cn } from '@/lib/utils/cn'

interface ApplyNoteLogoProps {
  className?: string
  markClassName?: string
  textClassName?: string
  showText?: boolean
}

export function ApplyNoteLogo({
  className,
  markClassName,
  textClassName,
  showText = true,
}: ApplyNoteLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-0', className)}>
      <span
        className={cn(
          'inline-flex h-10 w-10 items-center justify-center rounded-[11px] text-[var(--color-primary)]',
          markClassName,
        )}
        aria-hidden="true"
      >
        <svg width="24" height="24" viewBox="0 0 18 18" fill="none">
          <path
            d="M5.25 2.75h5.85l2.65 2.7v9.8H5.25a1.5 1.5 0 0 1-1.5-1.5v-9.5a1.5 1.5 0 0 1 1.5-1.5Z"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M11.1 2.75v2.7h2.65" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M7.1 12.55 9 7.8l1.9 4.75M7.75 10.95h2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {showText ? (
        <span className={cn('text-[16px] font-semibold tracking-[-0.02em] text-[var(--color-text-primary)]', textClassName)}>
          ApplyNote
        </span>
      ) : null}
    </span>
  )
}
