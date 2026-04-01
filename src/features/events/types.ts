export interface EventItem {
  id: string
  applicationId: string | null
  type: 'deadline' | 'submission' | 'coding_test' | 'assignment' | 'interview' | 'result_expected' | 'custom'
  stage: string | null
  title: string
  description: string | null
  startAt: string
  endAt: string | null
  allDay: boolean
  status: 'scheduled' | 'completed' | 'cancelled'
  reminderOffsetDays: number[]
  companyName?: string | null
  roleName?: string | null
}

export interface CreateEventInput {
  applicationId?: string
  type: EventItem['type']
  stage?: string | null
  title: string
  description?: string | null
  startAt: string
  endAt?: string | null
  allDay?: boolean
  reminderOffsetDays?: number[]
}

export interface UpdateEventInput {
  type?: EventItem['type']
  stage?: string | null
  title?: string
  description?: string | null
  startAt?: string
  endAt?: string | null
  allDay?: boolean
  status?: EventItem['status']
  reminderOffsetDays?: number[]
}
