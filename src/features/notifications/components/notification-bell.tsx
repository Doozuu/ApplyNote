'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { differenceInCalendarDays, format, isToday, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import { useMarkAllNotificationsReadMutation } from '../hooks/use-mark-all-notifications-read-mutation'
import { useMarkNotificationReadMutation } from '../hooks/use-mark-notification-read-mutation'
import { useNotificationsQuery } from '../hooks/use-notifications-query'
import { useNotificationsUnreadCountQuery } from '../hooks/use-notifications-unread-count-query'
import type { NotificationItem } from '../types'

interface NotificationBellProps {
  buttonClassName?: string
}

function formatNotificationTime(createdAt: string) {
  return format(parseISO(createdAt), 'M월 d일 HH:mm', { locale: ko })
}

function getNotificationDisplayTitle(notification: NotificationItem) {
  if (notification.type !== 'event_reminder') {
    return notification.title
  }

  return notification.title.replace(/\s+(오늘|D-\d+)$/, '')
}

function getDday(notification: NotificationItem) {
  if (!notification.scheduledFor) {
    return null
  }

  const date = parseISO(notification.scheduledFor)
  const diff = differenceInCalendarDays(date, new Date())

  if (diff < 0 || diff > 3) {
    return null
  }

  if (isToday(date)) {
    return { label: '오늘', className: 'bg-[#FEF2F2] text-[#DC2626]' }
  }

  if (diff === 1) {
    return { label: 'D-1', className: 'bg-[#FFFBEB] text-[#D97706]' }
  }

  return { label: `D-${diff}`, className: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]' }
}

export function NotificationBell({ buttonClassName }: NotificationBellProps) {
  const router = useRouter()
  const panelRef = useRef<HTMLDivElement | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const unreadCountQuery = useNotificationsUnreadCountQuery()
  const notificationsQuery = useNotificationsQuery({ page: 1, pageSize: 5, sync: true }, isOpen)
  const markAllReadMutation = useMarkAllNotificationsReadMutation()
  const markReadMutation = useMarkNotificationReadMutation()
  const notifications = notificationsQuery.data?.data ?? []
  const unreadCount = unreadCountQuery.data?.unreadCount ?? notifications.filter((notification) => !notification.readAt).length

  useEffect(() => {
    if (!isOpen) {
      return
    }

    function handlePointerDown(event: MouseEvent) {
      if (!panelRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  async function handleNotificationClick(notification: NotificationItem) {
    if (!notification.readAt) {
      try {
        await markReadMutation.mutateAsync(notification.id)
      } catch {
        // Allow navigation even if marking as read fails.
      }
    }

    setIsOpen(false)

    if (notification.relatedApplicationId) {
      router.push(`/applications/${notification.relatedApplicationId}`)
      return
    }

    if (notification.relatedEntityType === 'schedule_event') {
      const targetDate = notification.scheduledFor
        ? format(parseISO(notification.scheduledFor), 'yyyy-MM-dd')
        : null

      router.push(targetDate ? `/calendar?date=${targetDate}` : '/calendar')
      return
    }

    if (notification.relatedEntityType === 'asset' && notification.relatedEntityId) {
      router.push(`/materials?asset=${notification.relatedEntityId}`)
      return
    }
  }

  async function handleMarkAllRead() {
    if (unreadCount === 0) {
      return
    }

    await markAllReadMutation.mutateAsync()
  }

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        aria-label="알림"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={buttonClassName ?? 'flex h-8 w-8 items-center justify-center rounded-[var(--radius)] border border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]'}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 1.5A4.5 4.5 0 003.5 6v2.5L2 10.5h12L12.5 8.5V6A4.5 4.5 0 008 1.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M6.5 11.5a1.5 1.5 0 003 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        {unreadCount > 0 ? (
          <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[var(--color-destructive)] px-1 text-center text-[10px] font-bold leading-none text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[340px] overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-white shadow-[0_8px_40px_rgba(0,0,0,0.12)]">
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-4 py-3">
            <span className="text-[13.5px] font-bold text-[var(--color-text-primary)]">알림</span>
            <button
              type="button"
              disabled={unreadCount === 0 || markAllReadMutation.isPending}
              onClick={() => { void handleMarkAllRead() }}
              className="text-[12px] font-medium text-[var(--color-primary)] disabled:cursor-not-allowed disabled:text-[var(--color-text-tertiary)]"
            >
              모두 읽음
            </button>
          </div>

          {notificationsQuery.isLoading ? (
            <div className="px-4 py-8 text-center text-[12.5px] text-[var(--color-text-tertiary)]">알림을 불러오는 중입니다.</div>
          ) : notificationsQuery.isError ? (
            <div className="px-4 py-8 text-center text-[12.5px] text-[var(--color-text-tertiary)]">알림을 불러오지 못했습니다.</div>
          ) : notifications.length === 0 ? (
            <div className="px-4 py-8 text-center text-[13px] text-[var(--color-text-tertiary)]">새 알림이 없어요</div>
          ) : (
            <div className="max-h-[400px] overflow-y-auto">
              {notifications.map((notification) => {
                const dday = getDday(notification)
                const displayTitle = getNotificationDisplayTitle(notification)

                return (
                  <button
                    key={notification.id}
                    type="button"
                    onClick={() => { void handleNotificationClick(notification) }}
                    className="flex w-full items-start gap-[10px] border-b border-[var(--color-border-subtle)] px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-[var(--color-surface)]"
                  >
                    <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary)] ${notification.readAt ? 'opacity-0' : ''}`} />
                    <div className="min-w-0 flex-1">
                      <div className="mb-[3px] flex items-center gap-[6px]">
                        {dday ? (
                          <span className={`shrink-0 whitespace-nowrap rounded-full px-[7px] py-[2px] text-[10.5px] font-bold leading-[1.4] ${dday.className}`}>
                            {dday.label}
                          </span>
                        ) : null}
                        <span className="min-w-0 truncate text-[13px] font-medium text-[var(--color-text-primary)]">{displayTitle}</span>
                      </div>
                      {notification.body ? (
                        <div className="text-[12px] leading-[1.45] text-[var(--color-text-secondary)]">{notification.body}</div>
                      ) : null}
                      <div className="mt-[3px] text-[11px] text-[var(--color-text-tertiary)]">{formatNotificationTime(notification.createdAt)}</div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
