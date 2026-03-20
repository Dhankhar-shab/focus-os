import { Task, Video, DayLog, StudySession, StudyStats } from './types'

// In-memory store (simulates SQLite database)
// In a real implementation, this would be better-sqlite3

interface Store {
  tasks: Task[]
  videos: Video[]
  dayLogs: DayLog[]
  studySessions: StudySession[]
}

const initialStore: Store = {
  tasks: [],
  videos: [
    {
      id: '1',
      title: 'Organic Chemistry - Aldehydes & Ketones',
      youtube_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      subject: 'Chemistry',
      added_date: new Date().toISOString().split('T')[0]
    },
    {
      id: '2',
      title: 'Physics - Rotational Motion Complete',
      youtube_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      subject: 'Physics',
      added_date: new Date().toISOString().split('T')[0]
    },
    {
      id: '3',
      title: 'Calculus - Integration Techniques',
      youtube_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      subject: 'Maths',
      added_date: new Date().toISOString().split('T')[0]
    }
  ],
  dayLogs: [],
  studySessions: []
}

// Global store instance
let store: Store = { ...initialStore }

// Helper to get today's date string
export function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}

// Helper to get tomorrow's date string
export function getTomorrowDate(): string {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return tomorrow.toISOString().split('T')[0]
}

// Helper to format date for display
export function formatDate(date: string): string {
  const d = new Date(date)
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

// Check if current time is within planning window (9 PM - 11 PM)
export function isPlanningWindowOpen(): boolean {
  const now = new Date()
  const hours = now.getHours()
  return hours >= 21 && hours < 23
}

// Task operations
export function getTasksForDate(date: string): Task[] {
  return store.tasks.filter(t => t.date === date)
}

export function getTasksForToday(): Task[] {
  return getTasksForDate(getTodayDate())
}

export function getTasksForTomorrow(): Task[] {
  return getTasksForDate(getTomorrowDate())
}

// Get all completed tasks
export function getCompletedTasks(): Task[] {
  return store.tasks.filter(t => t.status === 'complete')
}

// Get future tasks (tasks scheduled for dates after today)
export function getFutureTasks(): Task[] {
  const today = getTodayDate()
  return store.tasks.filter(t => t.date > today && t.status === 'pending')
}

// Get all unique future dates with tasks
export function getFutureTaskDates(): string[] {
  const today = getTodayDate()
  const dates = new Set(store.tasks.filter(t => t.date > today).map(t => t.date))
  return Array.from(dates).sort()
}

// Create task for any date (allows immediate task creation)
export function createTaskForDate(task: Omit<Task, 'id' | 'created_at' | 'status'>): Task {
  const newTask: Task = {
    ...task,
    id: crypto.randomUUID(),
    status: 'pending',
    created_at: new Date().toISOString()
  }
  
  store.tasks.push(newTask)
  return newTask
}

export function createTask(task: Omit<Task, 'id' | 'created_at' | 'status'>): Task | null {
  if (!isPlanningWindowOpen()) {
    return null
  }
  
  return createTaskForDate(task)
}

export function markTaskComplete(id: string): Task | null {
  console.log('[v0] markTaskComplete called with id:', id)
  console.log('[v0] Current tasks in store:', store.tasks.map(t => ({ id: t.id, status: t.status })))
  
  const task = store.tasks.find(t => t.id === id)
  
  if (!task) {
    console.log('[v0] Task not found for id:', id)
    return null
  }
  
  if (task.status !== 'pending') {
    console.log('[v0] Task status is not pending:', task.status)
    return null
  }
  
  task.status = 'complete'
  console.log('[v0] Task marked complete:', task)
  return task
}

export function markTaskFailed(id: string, reason: string): Task | null {
  const task = store.tasks.find(t => t.id === id)
  if (!task || task.status !== 'pending') {
    return null
  }
  
  if (reason.length < 80) {
    return null
  }
  
  task.status = 'failed'
  task.penalty_reason = reason
  return task
}

// Delete task
export function deleteTask(id: string): boolean {
  const index = store.tasks.findIndex(t => t.id === id)
  if (index === -1) {
    return false
  }
  store.tasks.splice(index, 1)
  return true
}

export function calculateProgress(date: string): { total: number; completed: number; percent: number } {
  const tasks = getTasksForDate(date)
  const total = tasks.length
  const completed = tasks.filter(t => t.status === 'complete').length
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0
  
  return { total, completed, percent }
}

// Video operations
export function getAllVideos(): Video[] {
  return store.videos
}

export function createVideo(video: Omit<Video, 'id' | 'added_date'>): Video {
  const newVideo: Video = {
    ...video,
    id: crypto.randomUUID(),
    added_date: getTodayDate()
  }
  
  store.videos.push(newVideo)
  return newVideo
}

// Delete video
export function deleteVideo(id: string): boolean {
  const index = store.videos.findIndex(v => v.id === id)
  if (index === -1) {
    return false
  }
  store.videos.splice(index, 1)
  return true
}

// Study session operations
export function startStudySession(subject: string): StudySession {
  const session: StudySession = {
    id: crypto.randomUUID(),
    date: getTodayDate(),
    subject,
    duration_minutes: 0,
    started_at: new Date().toISOString(),
    ended_at: ''
  }
  store.studySessions.push(session)
  return session
}

export function endStudySession(id: string, durationMinutes: number): StudySession | null {
  const session = store.studySessions.find(s => s.id === id)
  if (!session) return null
  
  session.duration_minutes = durationMinutes
  session.ended_at = new Date().toISOString()
  return session
}

export function getStudyStats(): StudyStats {
  const today = getTodayDate()
  const weekAgo = new Date()
  weekAgo.setDate(weekAgo.getDate() - 7)
  const weekAgoStr = weekAgo.toISOString().split('T')[0]
  
  const todaySessions = store.studySessions.filter(s => s.date === today)
  const weekSessions = store.studySessions.filter(s => s.date >= weekAgoStr)
  
  const totalMinutesToday = todaySessions.reduce((sum, s) => sum + s.duration_minutes, 0)
  const totalMinutesWeek = weekSessions.reduce((sum, s) => sum + s.duration_minutes, 0)
  
  // Calculate streak
  let streakDays = 0
  const checkDate = new Date()
  while (true) {
    const dateStr = checkDate.toISOString().split('T')[0]
    const hasTasks = store.tasks.some(t => t.date === dateStr && t.status === 'complete')
    if (hasTasks) {
      streakDays++
      checkDate.setDate(checkDate.getDate() - 1)
    } else {
      break
    }
  }
  
  // Most productive subject
  const subjectMinutes: Record<string, number> = {}
  weekSessions.forEach(s => {
    subjectMinutes[s.subject] = (subjectMinutes[s.subject] || 0) + s.duration_minutes
  })
  const mostProductiveSubject = Object.entries(subjectMinutes)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || 'None'
  
  return {
    totalMinutesToday,
    totalMinutesWeek,
    streakDays,
    mostProductiveSubject
  }
}

// Day end processing (would be called by cron)
export function processDayEnd(): void {
  const today = getTodayDate()
  const tasks = getTasksForToday()
  
  // Mark all pending tasks as failed
  tasks.forEach(task => {
    if (task.status === 'pending') {
      task.status = 'failed'
      task.penalty_reason = 'Auto-failed: Day ended with task incomplete'
    }
  })
  
  // Generate penalty tasks for tomorrow
  const failedTasks = tasks.filter(t => t.status === 'failed')
  const tomorrow = getTomorrowDate()
  
  failedTasks.forEach(task => {
    // Clone the failed task
    store.tasks.push({
      ...task,
      id: crypto.randomUUID(),
      date: tomorrow,
      status: 'pending',
      is_penalty_task: true,
      penalty_reason: undefined,
      created_at: new Date().toISOString()
    })
    
    // Add penalty task
    store.tasks.push({
      id: crypto.randomUUID(),
      date: tomorrow,
      subject: task.subject,
      chapter: task.chapter,
      exact_outcome: `PENALTY: ${task.exact_outcome} + 10 extra problems`,
      time_block_start: '',
      time_block_end: '',
      status: 'pending',
      is_penalty_task: true,
      created_at: new Date().toISOString()
    })
  })
  
  // Log the day
  const progress = calculateProgress(today)
  store.dayLogs.push({
    id: crypto.randomUUID(),
    date: today,
    total_tasks: progress.total,
    completed_tasks: progress.completed,
    progress_percent: progress.percent,
    locked: progress.percent < 70
  })
}

// Demo data for testing - adds sample tasks for today
export function seedDemoData(): void {
  const today = getTodayDate()
  
  // Only seed if no tasks exist for today
  if (getTasksForToday().length > 0) return
  
  const demoTasks: Omit<Task, 'id' | 'created_at'>[] = [
    {
      date: today,
      subject: 'Chemistry',
      chapter: 'Aldehydes & Ketones',
      exact_outcome: 'Complete PYQs 1-30 from Chapter 12',
      time_block_start: '09:00',
      time_block_end: '11:00',
      status: 'pending',
      is_penalty_task: false
    },
    {
      date: today,
      subject: 'Physics',
      chapter: 'Rotational Motion',
      exact_outcome: 'Solve all NCERT Examples + Back Exercises',
      time_block_start: '11:30',
      time_block_end: '13:30',
      status: 'pending',
      is_penalty_task: false
    },
    {
      date: today,
      subject: 'Maths',
      chapter: 'Integration',
      exact_outcome: 'Complete definite integrals worksheet (40 problems)',
      time_block_start: '14:00',
      time_block_end: '16:00',
      status: 'pending',
      is_penalty_task: false
    },
    {
      date: today,
      subject: 'Chemistry',
      chapter: 'Coordination Compounds',
      exact_outcome: 'Revise NCERT + Make formula sheet',
      time_block_start: '16:30',
      time_block_end: '18:00',
      status: 'pending',
      is_penalty_task: false
    },
    {
      date: today,
      subject: 'Physics',
      chapter: 'Thermodynamics',
      exact_outcome: 'Complete HC Verma Chapter 25 - All Exercises',
      time_block_start: '19:00',
      time_block_end: '20:30',
      status: 'pending',
      is_penalty_task: true
    }
  ]
  
  demoTasks.forEach(task => {
    store.tasks.push({
      ...task,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString()
    })
  })
}

// Reset store (for testing)
export function resetStore(): void {
  store = { ...initialStore, tasks: [], dayLogs: [], studySessions: [] }
}
