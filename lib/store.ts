import { Task, Video, DayLog, StudySession, StudyStats } from './types'
import db from './db'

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

// Convert database row to Task object
function rowToTask(row: Record<string, unknown>): Task {
  return {
    id: row.id as string,
    date: row.date as string,
    subject: row.subject as string,
    chapter: row.chapter as string,
    exact_outcome: row.exact_outcome as string,
    time_block_start: row.time_block_start as string,
    time_block_end: row.time_block_end as string,
    status: row.status as 'pending' | 'complete' | 'failed',
    penalty_reason: row.penalty_reason as string | undefined,
    is_penalty_task: Boolean(row.is_penalty_task),
    created_at: row.created_at as string
  }
}

// Convert database row to Video object
function rowToVideo(row: Record<string, unknown>): Video {
  return {
    id: row.id as string,
    title: row.title as string,
    youtube_url: row.youtube_url as string,
    subject: row.subject as string,
    added_date: row.added_date as string
  }
}

// Convert database row to StudySession object
function rowToStudySession(row: Record<string, unknown>): StudySession {
  return {
    id: row.id as string,
    date: row.date as string,
    subject: row.subject as string,
    duration_minutes: row.duration_minutes as number,
    started_at: row.started_at as string,
    ended_at: row.ended_at as string
  }
}

// Task operations
export function getTasksForDate(date: string): Task[] {
  const stmt = db.prepare('SELECT * FROM tasks WHERE date = ? ORDER BY time_block_start')
  const rows = stmt.all(date) as Record<string, unknown>[]
  return rows.map(rowToTask)
}

export function getTasksForToday(): Task[] {
  return getTasksForDate(getTodayDate())
}

export function getTasksForTomorrow(): Task[] {
  return getTasksForDate(getTomorrowDate())
}

// Get all completed tasks
export function getCompletedTasks(): Task[] {
  const stmt = db.prepare('SELECT * FROM tasks WHERE status = ? ORDER BY date DESC')
  const rows = stmt.all('complete') as Record<string, unknown>[]
  return rows.map(rowToTask)
}

// Get future tasks (tasks scheduled for dates after today)
export function getFutureTasks(): Task[] {
  const today = getTodayDate()
  const stmt = db.prepare('SELECT * FROM tasks WHERE date > ? AND status = ? ORDER BY date, time_block_start')
  const rows = stmt.all(today, 'pending') as Record<string, unknown>[]
  return rows.map(rowToTask)
}

// Get all unique future dates with tasks
export function getFutureTaskDates(): string[] {
  const today = getTodayDate()
  const stmt = db.prepare('SELECT DISTINCT date FROM tasks WHERE date > ? ORDER BY date')
  const rows = stmt.all(today) as { date: string }[]
  return rows.map(r => r.date)
}

// Create task for any date (allows immediate task creation)
export function createTaskForDate(task: Omit<Task, 'id' | 'created_at' | 'status'>): Task {
  const id = crypto.randomUUID()
  const created_at = new Date().toISOString()
  const status = 'pending'
  
  const stmt = db.prepare(`
    INSERT INTO tasks (id, date, subject, chapter, exact_outcome, time_block_start, time_block_end, status, is_penalty_task, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  
  stmt.run(
    id,
    task.date,
    task.subject,
    task.chapter,
    task.exact_outcome,
    task.time_block_start || '',
    task.time_block_end || '',
    status,
    task.is_penalty_task ? 1 : 0,
    created_at
  )
  
  return {
    ...task,
    id,
    status,
    created_at
  }
}

export function createTask(task: Omit<Task, 'id' | 'created_at' | 'status'>): Task | null {
  if (!isPlanningWindowOpen()) {
    return null
  }
  
  return createTaskForDate(task)
}

export function markTaskComplete(id: string): Task | null {
  const getStmt = db.prepare('SELECT * FROM tasks WHERE id = ?')
  const row = getStmt.get(id) as Record<string, unknown> | undefined
  
  if (!row) {
    return null
  }
  
  if (row.status !== 'pending') {
    return null
  }
  
  const updateStmt = db.prepare('UPDATE tasks SET status = ? WHERE id = ?')
  updateStmt.run('complete', id)
  
  return rowToTask({ ...row, status: 'complete' })
}

export function markTaskFailed(id: string, reason: string): Task | null {
  const getStmt = db.prepare('SELECT * FROM tasks WHERE id = ?')
  const row = getStmt.get(id) as Record<string, unknown> | undefined
  
  if (!row || row.status !== 'pending') {
    return null
  }
  
  if (reason.length < 80) {
    return null
  }
  
  const updateStmt = db.prepare('UPDATE tasks SET status = ?, penalty_reason = ? WHERE id = ?')
  updateStmt.run('failed', reason, id)
  
  return rowToTask({ ...row, status: 'failed', penalty_reason: reason })
}

// Delete task
export function deleteTask(id: string): boolean {
  const stmt = db.prepare('DELETE FROM tasks WHERE id = ?')
  const result = stmt.run(id)
  return result.changes > 0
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
  const stmt = db.prepare('SELECT * FROM videos ORDER BY added_date DESC')
  const rows = stmt.all() as Record<string, unknown>[]
  return rows.map(rowToVideo)
}

export function createVideo(video: Omit<Video, 'id' | 'added_date'>): Video {
  const id = crypto.randomUUID()
  const added_date = getTodayDate()
  
  const stmt = db.prepare(`
    INSERT INTO videos (id, title, youtube_url, subject, added_date)
    VALUES (?, ?, ?, ?, ?)
  `)
  
  stmt.run(id, video.title, video.youtube_url, video.subject, added_date)
  
  return {
    ...video,
    id,
    added_date
  }
}

// Delete video
export function deleteVideo(id: string): boolean {
  const stmt = db.prepare('DELETE FROM videos WHERE id = ?')
  const result = stmt.run(id)
  return result.changes > 0
}

// Study session operations
export function startStudySession(subject: string): StudySession {
  const id = crypto.randomUUID()
  const date = getTodayDate()
  const started_at = new Date().toISOString()
  
  const stmt = db.prepare(`
    INSERT INTO study_sessions (id, date, subject, duration_minutes, started_at)
    VALUES (?, ?, ?, 0, ?)
  `)
  
  stmt.run(id, date, subject, started_at)
  
  return {
    id,
    date,
    subject,
    duration_minutes: 0,
    started_at,
    ended_at: ''
  }
}

export function endStudySession(id: string, durationMinutes: number): StudySession | null {
  const getStmt = db.prepare('SELECT * FROM study_sessions WHERE id = ?')
  const row = getStmt.get(id) as Record<string, unknown> | undefined
  
  if (!row) return null
  
  const ended_at = new Date().toISOString()
  const updateStmt = db.prepare('UPDATE study_sessions SET duration_minutes = ?, ended_at = ? WHERE id = ?')
  updateStmt.run(durationMinutes, ended_at, id)
  
  return rowToStudySession({ ...row, duration_minutes: durationMinutes, ended_at })
}

export function getStudyStats(): StudyStats {
  const today = getTodayDate()
  const weekAgo = new Date()
  weekAgo.setDate(weekAgo.getDate() - 7)
  const weekAgoStr = weekAgo.toISOString().split('T')[0]
  
  // Get today's total minutes
  const todayStmt = db.prepare('SELECT SUM(duration_minutes) as total FROM study_sessions WHERE date = ?')
  const todayResult = todayStmt.get(today) as { total: number | null }
  const totalMinutesToday = todayResult.total || 0
  
  // Get week's total minutes
  const weekStmt = db.prepare('SELECT SUM(duration_minutes) as total FROM study_sessions WHERE date >= ?')
  const weekResult = weekStmt.get(weekAgoStr) as { total: number | null }
  const totalMinutesWeek = weekResult.total || 0
  
  // Calculate streak
  let streakDays = 0
  const checkDate = new Date()
  while (true) {
    const dateStr = checkDate.toISOString().split('T')[0]
    const streakStmt = db.prepare('SELECT COUNT(*) as count FROM tasks WHERE date = ? AND status = ?')
    const streakResult = streakStmt.get(dateStr, 'complete') as { count: number }
    if (streakResult.count > 0) {
      streakDays++
      checkDate.setDate(checkDate.getDate() - 1)
    } else {
      break
    }
  }
  
  // Most productive subject
  const subjectStmt = db.prepare(`
    SELECT subject, SUM(duration_minutes) as total 
    FROM study_sessions 
    WHERE date >= ? 
    GROUP BY subject 
    ORDER BY total DESC 
    LIMIT 1
  `)
  const subjectResult = subjectStmt.get(weekAgoStr) as { subject: string; total: number } | undefined
  const mostProductiveSubject = subjectResult?.subject || 'None'
  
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
  const tomorrow = getTomorrowDate()
  
  // Mark all pending tasks as failed
  const updateStmt = db.prepare('UPDATE tasks SET status = ?, penalty_reason = ? WHERE date = ? AND status = ?')
  updateStmt.run('failed', 'Auto-failed: Day ended with task incomplete', today, 'pending')
  
  // Generate penalty tasks for tomorrow
  const failedTasks = tasks.filter(t => t.status === 'failed' || t.status === 'pending')
  
  const insertStmt = db.prepare(`
    INSERT INTO tasks (id, date, subject, chapter, exact_outcome, time_block_start, time_block_end, status, is_penalty_task, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', 1, ?)
  `)
  
  failedTasks.forEach(task => {
    const now = new Date().toISOString()
    // Clone the failed task
    insertStmt.run(
      crypto.randomUUID(),
      tomorrow,
      task.subject,
      task.chapter,
      task.exact_outcome,
      '',
      '',
      now
    )
    
    // Add penalty task
    insertStmt.run(
      crypto.randomUUID(),
      tomorrow,
      task.subject,
      task.chapter,
      `PENALTY: ${task.exact_outcome} + 10 extra problems`,
      '',
      '',
      now
    )
  })
  
  // Log the day
  const progress = calculateProgress(today)
  const logStmt = db.prepare(`
    INSERT OR REPLACE INTO day_logs (id, date, total_tasks, completed_tasks, progress_percent, locked)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  logStmt.run(
    crypto.randomUUID(),
    today,
    progress.total,
    progress.completed,
    progress.percent,
    progress.percent < 70 ? 1 : 0
  )
}

// Demo data for testing - adds sample tasks for today
export function seedDemoData(): void {
  const today = getTodayDate()
  
  // Only seed if no tasks exist for today
  if (getTasksForToday().length > 0) return
  
  const insertStmt = db.prepare(`
    INSERT INTO tasks (id, date, subject, chapter, exact_outcome, time_block_start, time_block_end, status, is_penalty_task, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
  `)
  
  const now = new Date().toISOString()
  
  const demoTasks = [
    {
      subject: 'Chemistry',
      chapter: 'Aldehydes & Ketones',
      exact_outcome: 'Complete PYQs 1-30 from Chapter 12',
      time_block_start: '09:00',
      time_block_end: '11:00',
      is_penalty_task: false
    },
    {
      subject: 'Physics',
      chapter: 'Rotational Motion',
      exact_outcome: 'Solve all NCERT Examples + Back Exercises',
      time_block_start: '11:30',
      time_block_end: '13:30',
      is_penalty_task: false
    },
    {
      subject: 'Maths',
      chapter: 'Integration',
      exact_outcome: 'Complete definite integrals worksheet (40 problems)',
      time_block_start: '14:00',
      time_block_end: '16:00',
      is_penalty_task: false
    },
    {
      subject: 'Chemistry',
      chapter: 'Coordination Compounds',
      exact_outcome: 'Revise NCERT + Make formula sheet',
      time_block_start: '16:30',
      time_block_end: '18:00',
      is_penalty_task: false
    },
    {
      subject: 'Physics',
      chapter: 'Thermodynamics',
      exact_outcome: 'Complete HC Verma Chapter 25 - All Exercises',
      time_block_start: '19:00',
      time_block_end: '20:30',
      is_penalty_task: true
    }
  ]
  
  demoTasks.forEach(task => {
    insertStmt.run(
      crypto.randomUUID(),
      today,
      task.subject,
      task.chapter,
      task.exact_outcome,
      task.time_block_start,
      task.time_block_end,
      task.is_penalty_task ? 1 : 0,
      now
    )
  })
}

// Reset store (for testing) - clears all data
export function resetStore(): void {
  db.exec('DELETE FROM tasks')
  db.exec('DELETE FROM day_logs')
  db.exec('DELETE FROM study_sessions')
}
