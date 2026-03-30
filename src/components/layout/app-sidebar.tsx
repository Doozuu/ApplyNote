'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  FileText,
  Calendar,
  FolderOpen,
  BarChart2,
  Settings,
} from 'lucide-react'
import { cn } from '@/lib/utils/cn'

const navItems = [
  { href: '/dashboard', label: '대시보드', icon: LayoutDashboard },
  { href: '/applications', label: '지원 관리', icon: FileText },
  { href: '/calendar', label: '캘린더', icon: Calendar },
  { href: '/materials', label: '지원 자료', icon: FolderOpen },
  { href: '/analytics', label: '분석', icon: BarChart2 },
]

export function AppSidebar() {
  const pathname = usePathname()

  return (
    <aside className="flex h-screen w-[var(--width-sidebar)] flex-col border-r border-[var(--color-border-subtle)] bg-[var(--color-background)]">
      {/* Logo */}
      <div className="flex h-[var(--height-topbar)] items-center px-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)]">
            <span className="text-xs font-bold text-white">A</span>
          </div>
          <span className="text-[var(--font-size-xl)] font-bold tracking-[var(--tracking-tight)] text-[var(--color-text-primary)]">
            ApplyNote
          </span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex flex-1 flex-col gap-0.5 px-2 py-2">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2 rounded-[var(--radius-md)] px-[10px] py-2 text-[var(--font-size-base)] font-medium transition-colors duration-[var(--duration-fast)]',
                isActive
                  ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]'
              )}
            >
              <Icon size={16} strokeWidth={1.5} />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Bottom: Settings + User */}
      <div className="border-t border-[var(--color-border-subtle)] px-2 py-3">
        <Link
          href="/settings"
          className={cn(
            'flex items-center gap-2 rounded-[var(--radius-md)] px-[10px] py-2 text-[var(--font-size-base)] font-medium transition-colors duration-[var(--duration-fast)]',
            pathname === '/settings'
              ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
              : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]'
          )}
        >
          <Settings size={16} strokeWidth={1.5} />
          설정
        </Link>
        <div className="mt-2 flex items-center gap-2 px-[10px] py-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[var(--font-size-sm)] font-semibold text-[var(--color-primary)]">
            J
          </div>
          <span className="truncate text-[var(--font-size-sm)] text-[var(--color-text-tertiary)]">
            jiwon@example.com
          </span>
        </div>
      </div>
    </aside>
  )
}
