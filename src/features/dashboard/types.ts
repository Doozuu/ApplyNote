export interface DashboardOverview {
  activeApplications: number
  newApplicationsThisWeek: number
  thisWeekEventsCount: number
  resultFollowupNeededCount: number
}

export interface DashboardTodayAction {
  id: string
  applicationId: string | null
  kind: 'event' | 'result_followup'
  taskType: 'deadline' | 'interview' | 'test' | 'result' | 'result_followup' | 'custom'
  title: string
  companyName: string | null
  roleName: string | null
  startAt: string | null
  updatedAt: string | null
}

export interface DashboardScheduleItem {
  id: string
  applicationId: string | null
  title: string
  type: string
  startAt: string
  endAt: string | null
  allDay: boolean
  companyName: string | null
  roleName: string | null
}

export interface DashboardTodayData {
  todayActions: DashboardTodayAction[]
  weekSchedule: DashboardScheduleItem[]
}

export interface DashboardUpdateItem {
  id: string
  title: string
  body: string | null
  type: string
  createdAt: string
  applicationId: string | null
  companyName: string | null
  roleName: string | null
}
