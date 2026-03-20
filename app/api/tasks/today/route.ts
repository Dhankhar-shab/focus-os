import { NextResponse } from 'next/server'
import { getTasksForToday, seedDemoData } from '@/lib/store'

// Force rebuild - JSON-based storage
export async function GET() {
  // Seed demo data on first load
  seedDemoData()
  
  const tasks = getTasksForToday()
  return NextResponse.json(tasks)
}
