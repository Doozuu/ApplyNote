'use client'

import { Menu, X } from 'lucide-react'
import { useSidebarDrawer } from './sidebar-drawer-context'

export function MobileSidebarToggle() {
  const { isSidebarOpen, toggleSidebar } = useSidebarDrawer()

  return (
    <button
      type="button"
      aria-label={isSidebarOpen ? '사이드바 닫기' : '사이드바 열기'}
      aria-expanded={isSidebarOpen}
      onClick={toggleSidebar}
      className="flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] md:hidden"
    >
      {isSidebarOpen ? <X size={17} /> : <Menu size={17} />}
    </button>
  )
}
