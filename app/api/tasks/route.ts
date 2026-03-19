import { NextResponse } from 'next/server'
import { createTask, createTaskForDate, isPlanningWindowOpen, getTomorrowDate } from '@/lib/store'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    // If allowAnyTime flag is set, allow task creation outside planning window
    if (body.allowAnyTime) {
      const task = createTaskForDate({
        date: body.date || getTomorrowDate(),
        subject: body.subject,
        chapter: body.chapter,
        exact_outcome: body.exact_outcome,
        time_block_start: body.time_block_start || '',
        time_block_end: body.time_block_end || '',
        is_penalty_task: body.is_penalty_task || false
      })
      
      return NextResponse.json(task, { status: 201 })
    }
    
    // Otherwise, enforce planning window server-side
    if (!isPlanningWindowOpen()) {
      return NextResponse.json(
        { error: 'Planning window is closed. Tasks can only be created between 9 PM and 11 PM.' },
        { status: 403 }
      )
    }
    
    const task = createTask({
      date: getTomorrowDate(),
      subject: body.subject,
      chapter: body.chapter,
      exact_outcome: body.exact_outcome,
      time_block_start: body.time_block_start,
      time_block_end: body.time_block_end,
      is_penalty_task: false
    })
    
    if (!task) {
      return NextResponse.json(
        { error: 'Failed to create task' },
        { status: 400 }
      )
    }
    
    return NextResponse.json(task, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400 }
    )
  }
}
