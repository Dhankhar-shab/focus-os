export interface Task {
  id: string
  date: string
  subject: string
  chapter: string
  exact_outcome: string
  time_block_start: string
  time_block_end: string
  status: 'pending' | 'complete' | 'failed'
  penalty_reason?: string
  is_penalty_task: boolean
  created_at: string
}

export interface Video {
  id: string
  title: string
  youtube_url: string
  subject: string
  added_date: string
}

export interface DayLog {
  id: string
  date: string
  total_tasks: number
  completed_tasks: number
  progress_percent: number
  locked: boolean
}

export interface Progress {
  total: number
  completed: number
  percent: number
}

export interface StudySession {
  id: string
  date: string
  subject: string
  duration_minutes: number
  started_at: string
  ended_at: string
}

export interface StudyStats {
  totalMinutesToday: number
  totalMinutesWeek: number
  streakDays: number
  mostProductiveSubject: string
}

export type Subject = 'Physics' | 'Chemistry' | 'Maths' | 'Biology' | 'Other'

export interface ModulePosition {
  x: number
  y: number
  width: number
  height: number
}
