import { NextResponse } from 'next/server'
import { markTaskComplete } from '@/lib/store'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  const task = markTaskComplete(id)
  
  if (!task) {
    return NextResponse.json(
      { error: 'Task not found or already completed/failed' },
      { status: 400 }
    )
  }
  
  return NextResponse.json(task)
}
