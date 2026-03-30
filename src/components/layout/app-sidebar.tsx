'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils/cn'

const navItems = [
  {
    href: '/dashboard',
    label: '대시보드',
    icon: (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="6" height="6" rx="1.5" fill="currentColor" />
        <rect x="9" y="1" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.4" />
        <rect x="1" y="9" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.4" />
        <rect x="9" y="9" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.4" />
      </svg>
    ),
  },
  {
    href: '/applications',
    label: '지원 관리',
    icon: (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M2 4h12M2 8h12M2 12h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    href: '/calendar',
    label: '캘린더',
    icon: (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="1.5" y="2.5" width="13" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M5 1v3M11 1v3M1.5 6.5h13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    href: '/materials',
    label: '지원 자료',
    icon: (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M3 2h7l3 3v9H3V2z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M10 2v3h3M6 8h4M6 11h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    href: '/analytics',
    label: '분석',
    icon: (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M2 12V9M6 12V6M10 12V8M14 12V4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
]

interface Props {
  userName?: string | null
  userEmail?: string | null
}

function getDisplayName(userName?: string | null, userEmail?: string | null) {
  if (userName?.trim()) return userName.trim()
  if (userEmail?.trim()) return userEmail.split('@')[0]
  return '사용자'
}

function getInitial(displayName: string) {
  return displayName.charAt(0).toUpperCase()
}

export function AppSidebar({ userName, userEmail }: Props) {
  const pathname = usePathname()
  const settingsActive = pathname === '/settings'
  const displayName = getDisplayName(userName, userEmail)
  const displayEmail = userEmail ?? '이메일 없음'
  const initial = getInitial(displayName)

  return (
    <aside className="flex h-screen w-[240px] shrink-0 flex-col border-r border-[var(--color-border-subtle)] bg-white">
      <Link
        href="/dashboard"
        className="flex h-[64px] items-center gap-[9px] border-b border-[var(--color-border-subtle)] px-5 no-underline"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)]">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="5" height="5" rx="1" fill="white" />
            <rect x="9" y="2" width="5" height="5" rx="1" fill="white" opacity="0.6" />
            <rect x="2" y="9" width="5" height="5" rx="1" fill="white" opacity="0.6" />
            <rect x="9" y="9" width="5" height="5" rx="1" fill="white" opacity="0.3" />
          </svg>
        </div>
        <span className="text-[15px] font-bold tracking-[-0.3px] text-[var(--color-text-primary)]">
          ApplyNote
        </span>
      </Link>

      <nav className="flex flex-1 flex-col overflow-y-auto px-[10px] py-3">
        {navItems.map(({ href, label, icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`)

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'mb-px flex items-center gap-[9px] rounded-[var(--radius)] px-[10px] py-2 text-[13.5px] font-medium transition-colors',
                isActive
                  ? 'bg-[var(--color-primary-soft)] font-semibold text-[var(--color-primary)]'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]',
              )}
            >
              <span className={cn('h-4 w-4 shrink-0', isActive ? 'opacity-100' : 'opacity-70')}>
                {icon}
              </span>
              <span>{label}</span>
            </Link>
          )
        })}

        <div className="mt-2 border-t border-[var(--color-border-subtle)] pt-2">
          <Link
            href="/settings"
            className={cn(
              'mb-px flex items-center gap-[9px] rounded-[var(--radius)] px-[10px] py-2 text-[13.5px] font-medium transition-colors',
              settingsActive
                ? 'bg-[var(--color-primary-soft)] font-semibold text-[var(--color-primary)]'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]',
            )}
          >
            <span className={cn('h-4 w-4 shrink-0', settingsActive ? 'opacity-100' : 'opacity-70')}>
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8 5v.5M8 7v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </span>
            <span>설정</span>
          </Link>
        </div>
      </nav>

      <div className="border-t border-[var(--color-border-subtle)] px-[10px] py-3">
        <div className="flex cursor-pointer items-center gap-[9px] rounded-[var(--radius)] px-[10px] py-2 transition-colors hover:bg-[var(--color-surface)]">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[12px] font-bold text-[var(--color-primary)]">
            {initial}
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-[var(--color-text-primary)]">{displayName}</div>
            <div className="truncate text-[11px] text-[var(--color-text-tertiary)]">{displayEmail}</div>
          </div>
        </div>
      </div>
    </aside>
  )
}
