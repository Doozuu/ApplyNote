'use client'

import type { ReactNode } from 'react'

interface ResponsiveModalProps {
  children: ReactNode
  onClose: () => void
  overlayClassName?: string
  panelClassName?: string
  dialogClassName?: string
  ariaLabel?: string
  role?: 'dialog' | 'alertdialog' | null
  ariaModal?: boolean
}

export function ResponsiveModal({
  children,
  onClose,
  overlayClassName = '',
  panelClassName = '',
  dialogClassName = '',
  ariaLabel,
  role = 'dialog',
  ariaModal = true,
}: ResponsiveModalProps) {
  return (
    <div
      className={`fixed inset-0 flex items-center justify-center ${overlayClassName}`.trim()}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        role={role ?? undefined}
        aria-modal={role ? ariaModal : undefined}
        aria-label={role ? ariaLabel : undefined}
        className={`flex h-[100dvh] max-h-[100dvh] w-full flex-col rounded-none bg-white md:h-auto ${panelClassName}`.trim()}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={dialogClassName}>{children}</div>
      </div>
    </div>
  )
}

interface SectionProps {
  children: ReactNode
  className?: string
}

export function ResponsiveModalHeader({ children, className = '' }: SectionProps) {
  return (
    <div className={`shrink-0 px-4 py-4 md:px-6 md:py-5 ${className}`.trim()}>
      {children}
    </div>
  )
}

export function ResponsiveModalBody({ children, className = '' }: SectionProps) {
  return (
    <div className={`flex-1 min-h-0 overflow-y-auto px-4 py-4 md:px-6 md:py-5 ${className}`.trim()}>
      {children}
    </div>
  )
}

export function ResponsiveModalFooter({ children, className = '' }: SectionProps) {
  return (
    <div className={`mt-auto shrink-0 px-4 py-4 md:px-6 ${className}`.trim()}>
      {children}
    </div>
  )
}
