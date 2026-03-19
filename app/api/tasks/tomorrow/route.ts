import { NextResponse } from 'next/server'
import { getTasksForTomorrow } from '@/lib/store'

export async function GET() {
  const tasks = getTasksForTomorrow()
  return NextResponse.json(tasks)
}
