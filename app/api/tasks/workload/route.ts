import { NextResponse } from 'next/server'
import { getCompletedTasks, getFutureTasks, getFutureTaskDates } from '@/lib/store'

export async function GET() {
  const completed = getCompletedTasks()
  const future = getFutureTasks()
  const futureDates = getFutureTaskDates()
  
  return NextResponse.json({
    completed,
    future,
    futureDates
  })
}
