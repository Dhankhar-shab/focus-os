import { Task, Video, StudySession, StudyStats } from './types'
import { loadData, updateData } from './db'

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
  const data = loadData()
  return data.tasks
    .filter(t => t.date === date)
    .sort((a, b) => (a.time_block_start || '').localeCompare(b.time_block_start || ''))
}

export function getTasksForToday(): Task[] {
  return getTasksForDate(getTodayDate())
}

export function getTasksForTomorrow(): Task[] {
  return getTasksForDate(getTomorrowDate())
}

// Get all completed tasks
export function getCompletedTasks(): Task[] {
  const data = loadData()
  return data.tasks
    .filter(t => t.status === 'complete')
    .sort((a, b) => b.date.localeCompare(a.date))
}

// Get future tasks (tasks scheduled for dates after today)
export function getFutureTasks(): Task[] {
  const today = getTodayDate()
  const data = loadData()
  return data.tasks
    .filter(t => t.date > today && t.status === 'pending')
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time_block_start || '').localeCompare(b.time_block_start || ''))
}

// Get all unique future dates with tasks
export function getFutureTaskDates(): string[] {
  const today = getTodayDate()
  const data = loadData()
  const dates = new Set(data.tasks.filter(t => t.date > today).map(t => t.date))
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
  
  updateData(data => {
    data.tasks.push(newTask)
  })
  
  return newTask
}

export function createTask(task: Omit<Task, 'id' | 'created_at' | 'status'>): Task | null {
  if (!isPlanningWindowOpen()) {
    return null
  }
  
  return createTaskForDate(task)
}

export function markTaskComplete(id: string): Task | null {
  let updatedTask: Task | null = null
  
  updateData(data => {
    const task = data.tasks.find(t => t.id === id)
    if (task && task.status === 'pending') {
      task.status = 'complete'
      updatedTask = task
    }
  })
  
  return updatedTask
}

export function markTaskFailed(id: string, reason: string): Task | null {
  if (reason.length < 80) return null
  
  let updatedTask: Task | null = null
  
  updateData(data => {
    const task = data.tasks.find(t => t.id === id)
    if (task && task.status === 'pending') {
      task.status = 'failed'
      task.penalty_reason = reason
      updatedTask = task
    }
  })
  
  return updatedTask
}

// Delete task
export function deleteTask(id: string): boolean {
  let deleted = false
  
  updateData(data => {
    const index = data.tasks.findIndex(t => t.id === id)
    if (index !== -1) {
      data.tasks.splice(index, 1)
      deleted = true
    }
  })
  
  return deleted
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
  const data = loadData()
  return data.videos.sort((a, b) => b.added_date.localeCompare(a.added_date))
}

export function createVideo(video: Omit<Video, 'id' | 'added_date'>): Video {
  const newVideo: Video = {
    ...video,
    id: crypto.randomUUID(),
    added_date: getTodayDate()
  }
  
  updateData(data => {
    data.videos.push(newVideo)
  })
  
  return newVideo
}

// Delete video
export function deleteVideo(id: string): boolean {
  let deleted = false
  
  updateData(data => {
    const index = data.videos.findIndex(v => v.id === id)
    if (index !== -1) {
      data.videos.splice(index, 1)
      deleted = true
    }
  })
  
  return deleted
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
  
  updateData(data => {
    data.studySessions.push(session)
  })
  
  return session
}

export function endStudySession(id: string, durationMinutes: number): StudySession | null {
  let updatedSession: StudySession | null = null
  
  updateData(data => {
    const session = data.studySessions.find(s => s.id === id)
    if (session) {
      session.duration_minutes = durationMinutes
      session.ended_at = new Date().toISOString()
      updatedSession = session
    }
  })
  
  return updatedSession
}

export function getStudyStats(): StudyStats {
  const data = loadData()
  const today = getTodayDate()
  const weekAgo = new Date()
  weekAgo.setDate(weekAgo.getDate() - 7)
  const weekAgoStr = weekAgo.toISOString().split('T')[0]
  
  // Get today's total minutes
  const totalMinutesToday = data.studySessions
    .filter(s => s.date === today)
    .reduce((sum, s) => sum + s.duration_minutes, 0)
  
  // Get week's total minutes
  const totalMinutesWeek = data.studySessions
    .filter(s => s.date >= weekAgoStr)
    .reduce((sum, s) => sum + s.duration_minutes, 0)
  
  // Calculate streak
  let streakDays = 0
  const checkDate = new Date()
  while (true) {
    const dateStr = checkDate.toISOString().split('T')[0]
    const completedTasks = data.tasks.filter(t => t.date === dateStr && t.status === 'complete')
    if (completedTasks.length > 0) {
      streakDays++
      checkDate.setDate(checkDate.getDate() - 1)
    } else {
      break
    }
  }
  
  // Most productive subject
  const subjectMinutes: Record<string, number> = {}
  data.studySessions
    .filter(s => s.date >= weekAgoStr)
    .forEach(s => {
      subjectMinutes[s.subject] = (subjectMinutes[s.subject] || 0) + s.duration_minutes
    })
  
  let mostProductiveSubject = 'None'
  let maxMinutes = 0
  for (const [subject, minutes] of Object.entries(subjectMinutes)) {
    if (minutes > maxMinutes) {
      maxMinutes = minutes
      mostProductiveSubject = subject
    }
  }
  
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
  const tomorrow = getTomorrowDate()
  
  updateData(data => {
    // Get today's pending tasks
    const pendingTasks = data.tasks.filter(t => t.date === today && t.status === 'pending')
    
    // Mark all pending tasks as failed
    pendingTasks.forEach(task => {
      task.status = 'failed'
      task.penalty_reason = 'Auto-failed: Day ended with task incomplete'
    })
    
    // Generate penalty tasks for tomorrow
    const failedTasks = data.tasks.filter(t => t.date === today && t.status === 'failed')
    
    failedTasks.forEach(task => {
      // Clone the failed task
      data.tasks.push({
        id: crypto.randomUUID(),
        date: tomorrow,
        subject: task.subject,
        chapter: task.chapter,
        exact_outcome: task.exact_outcome,
        time_block_start: '',
        time_block_end: '',
        status: 'pending',
        is_penalty_task: false,
        created_at: new Date().toISOString()
      })
      
      // Add penalty task
      data.tasks.push({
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
    data.dayLogs.push({
      id: crypto.randomUUID(),
      date: today,
      total_tasks: progress.total,
      completed_tasks: progress.completed,
      progress_percent: progress.percent,
      locked: progress.percent < 70
    })
  })
}

// Demo data for testing - adds sample tasks for today
export function seedDemoData(): void {
  const today = getTodayDate()
  const data = loadData()
  
  // Only seed if no tasks exist for today
  if (data.tasks.some(t => t.date === today)) return
  
  const demoTasks: Omit<Task, 'id' | 'created_at' | 'status'>[] = [
    {
      date: today,
      subject: 'Chemistry',
      chapter: 'Aldehydes & Ketones',
      exact_outcome: 'Complete PYQs 1-30 from Chapter 12',
      time_block_start: '09:00',
      time_block_end: '11:00',
      is_penalty_task: false
    },
    {
      date: today,
      subject: 'Physics',
      chapter: 'Rotational Motion',
      exact_outcome: 'Solve all NCERT Examples + Back Exercises',
      time_block_start: '11:30',
      time_block_end: '13:30',
      is_penalty_task: false
    },
    {
      date: today,
      subject: 'Maths',
      chapter: 'Integration',
      exact_outcome: 'Complete definite integrals worksheet (40 problems)',
      time_block_start: '14:00',
      time_block_end: '16:00',
      is_penalty_task: false
    },
    {
      date: today,
      subject: 'Chemistry',
      chapter: 'Coordination Compounds',
      exact_outcome: 'Revise NCERT + Make formula sheet',
      time_block_start: '16:30',
      time_block_end: '18:00',
      is_penalty_task: false
    },
    {
      date: today,
      subject: 'Physics',
      chapter: 'Thermodynamics',
      exact_outcome: 'Complete HC Verma Chapter 25 - All Exercises',
      time_block_start: '19:00',
      time_block_end: '20:30',
      is_penalty_task: true
    }
  ]
  
  updateData(data => {
    demoTasks.forEach(task => {
      data.tasks.push({
        ...task,
        id: crypto.randomUUID(),
        status: 'pending',
        created_at: new Date().toISOString()
      })
    })
  })
}

// Reset store (for testing) - clears all data
export function resetStore(): void {
  updateData(data => {
    data.tasks = []
    data.dayLogs = []
    data.studySessions = []
  })
}
