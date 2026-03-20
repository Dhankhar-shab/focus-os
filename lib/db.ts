import fs from 'fs'
import path from 'path'
import { Task, Video, StudySession } from './types'

// JSON-based database - no native modules required
// Database file path - use /tmp in production (Vercel), local in dev
const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1'
const dbPath = isProduction 
  ? path.join('/tmp', 'db.json')
  : path.join(process.cwd(), 'data', 'db.json')
const dataDir = path.dirname(dbPath)

// Database structure
export interface DatabaseData {
  tasks: Task[]
  videos: Video[]
  studySessions: StudySession[]
  dayLogs: {
    id: string
    date: string
    total_tasks: number
    completed_tasks: number
    progress_percent: number
    locked: boolean
  }[]
}

// Default data
const defaultData: DatabaseData = {
  tasks: [],
  videos: [],
  studySessions: [],
  dayLogs: []
}

// In-memory cache
let cachedData: DatabaseData | null = null

// Ensure data directory exists
function ensureDataDir(): void {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }
}

// Load data from file
export function loadData(): DatabaseData {
  if (cachedData) return cachedData
  
  ensureDataDir()
  
  try {
    if (fs.existsSync(dbPath)) {
      const fileContent = fs.readFileSync(dbPath, 'utf-8')
      cachedData = JSON.parse(fileContent) as DatabaseData
      
      // Ensure all arrays exist (for backwards compatibility)
      cachedData.tasks = cachedData.tasks || []
      cachedData.videos = cachedData.videos || []
      cachedData.studySessions = cachedData.studySessions || []
      cachedData.dayLogs = cachedData.dayLogs || []
      
      return cachedData
    }
  } catch (error) {
    console.error('Error loading database:', error)
  }
  
  // Initialize with default data including sample videos
  cachedData = {
    ...defaultData,
    videos: [
      {
        id: crypto.randomUUID(),
        title: 'Organic Chemistry - Aldehydes & Ketones',
        youtube_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        subject: 'Chemistry',
        added_date: new Date().toISOString().split('T')[0]
      },
      {
        id: crypto.randomUUID(),
        title: 'Physics - Rotational Motion Complete',
        youtube_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        subject: 'Physics',
        added_date: new Date().toISOString().split('T')[0]
      },
      {
        id: crypto.randomUUID(),
        title: 'Calculus - Integration Techniques',
        youtube_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        subject: 'Maths',
        added_date: new Date().toISOString().split('T')[0]
      }
    ]
  }
  
  saveData(cachedData)
  return cachedData
}

// Save data to file
export function saveData(data: DatabaseData): void {
  ensureDataDir()
  
  try {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf-8')
    cachedData = data
  } catch (error) {
    console.error('Error saving database:', error)
  }
}

// Update and save
export function updateData(updater: (data: DatabaseData) => void): DatabaseData {
  const data = loadData()
  updater(data)
  saveData(data)
  return data
}
