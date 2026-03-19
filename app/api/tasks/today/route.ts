import { NextResponse } from 'next/server'
import { getTasksForToday, seedDemoData } from '@/lib/store'

export async function GET() {
  // Seed demo data on first load
  seedDemoData()
  
  const tasks = getTasksForToday()
  return NextResponse.json(tasks)
}
