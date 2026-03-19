import { Task, Video, DayLog } from './types'

// In-memory store (simulates SQLite database)
// In a real implementation, this would be better-sqlite3

interface Store {
  tasks: Task[]
  videos: Video[]
  dayLogs: DayLog[]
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
  dayLogs: []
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

export function createTask(task: Omit<Task, 'id' | 'created_at' | 'status'>): Task | null {
  if (!isPlanningWindowOpen()) {
    return null
  }
  
  const newTask: Task = {
    ...task,
    id: crypto.randomUUID(),
    status: 'pending',
    created_at: new Date().toISOString()
  }
  
  store.tasks.push(newTask)
  return newTask
}

export function markTaskComplete(id: string): Task | null {
  const task = store.tasks.find(t => t.id === id)
  if (!task || task.status !== 'pending') {
    return null
  }
  
  task.status = 'complete'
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

export function createVideo(video: Omit<Video, 'id' | 'added_date'>): Video | null {
  if (!isPlanningWindowOpen()) {
    return null
  }
  
  const newVideo: Video = {
    ...video,
    id: crypto.randomUUID(),
    added_date: getTodayDate()
  }
  
  store.videos.push(newVideo)
  return newVideo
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
  store = { ...initialStore, tasks: [], dayLogs: [] }
}
