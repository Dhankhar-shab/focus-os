import { NextResponse } from 'next/server'
import { getCompletedTasks, getFutureTasks, getFutureTaskDates, seedDemoData } from '@/lib/store'

export async function GET() {
  // Ensure demo data exists
  seedDemoData()
  
  const completed = getCompletedTasks()
  const future = getFutureTasks()
  const futureDates = getFutureTaskDates()
  
  return NextResponse.json({
    completed,
    future,
    futureDates
  })
}
