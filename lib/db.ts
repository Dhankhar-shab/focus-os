import Database from 'better-sqlite3'
import path from 'path'

// Create database in the project root
const dbPath = path.join(process.cwd(), 'data', 'focus.db')

// Ensure the data directory exists
import fs from 'fs'
const dataDir = path.dirname(dbPath)
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true })
}

// Create database connection
const db = new Database(dbPath)

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL')

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    subject TEXT NOT NULL,
    chapter TEXT NOT NULL,
    exact_outcome TEXT NOT NULL,
    time_block_start TEXT,
    time_block_end TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    penalty_reason TEXT,
    is_penalty_task INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS videos (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    youtube_url TEXT NOT NULL,
    subject TEXT NOT NULL,
    added_date TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS day_logs (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL UNIQUE,
    total_tasks INTEGER NOT NULL,
    completed_tasks INTEGER NOT NULL,
    progress_percent INTEGER NOT NULL,
    locked INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS study_sessions (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    subject TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 0,
    started_at TEXT NOT NULL,
    ended_at TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_tasks_date ON tasks(date);
  CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
  CREATE INDEX IF NOT EXISTS idx_study_sessions_date ON study_sessions(date);
`)

// Seed initial videos if table is empty
const videoCount = db.prepare('SELECT COUNT(*) as count FROM videos').get() as { count: number }
if (videoCount.count === 0) {
  const insertVideo = db.prepare(`
    INSERT INTO videos (id, title, youtube_url, subject, added_date)
    VALUES (?, ?, ?, ?, ?)
  `)
  
  const today = new Date().toISOString().split('T')[0]
  insertVideo.run(crypto.randomUUID(), 'Organic Chemistry - Aldehydes & Ketones', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Chemistry', today)
  insertVideo.run(crypto.randomUUID(), 'Physics - Rotational Motion Complete', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Physics', today)
  insertVideo.run(crypto.randomUUID(), 'Calculus - Integration Techniques', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Maths', today)
}

export default db
