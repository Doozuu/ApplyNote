export interface NotificationItem {
  id: string
  type: 'event_reminder' | 'result_followup' | 'system'
  channel: string
  title: string
  body: string | null
  relatedEntityType: string | null
  relatedEntityId: string | null
  relatedApplicationId: string | null
  scheduledFor: string | null
  deliveredAt: string | null
  readAt: string | null
  createdAt: string
}

export interface NotificationsResponse {
  data: NotificationItem[]
  meta: {
    page: number
    pageSize: number
    total: number
  }
}

export interface NotificationsUnreadCountResponse {
  unreadCount: number
}
