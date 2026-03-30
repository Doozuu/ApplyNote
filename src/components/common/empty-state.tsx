import { cn } from '@/lib/utils/cn'

interface EmptyStateProps {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-16 text-center', className)}>
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-alt)] text-[var(--color-text-tertiary)]">
          {icon}
        </div>
      )}
      <p className="text-[var(--font-size-lg)] font-semibold text-[var(--color-text-primary)]">
        {title}
      </p>
      {description && (
        <p className="mt-1 max-w-[280px] text-[var(--font-size-md)] text-[var(--color-text-tertiary)]">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
