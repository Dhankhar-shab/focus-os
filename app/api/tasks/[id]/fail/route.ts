import { NextResponse } from 'next/server'
import { markTaskFailed, seedDemoData } from '@/lib/store'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Ensure demo data exists (handles serverless cold starts)
  seedDemoData()
  
  const { id } = await params
  
  try {
    const body = await request.json()
    const reason = body.reason
    
    if (!reason || typeof reason !== 'string') {
      return NextResponse.json(
        { error: 'Reason is required' },
        { status: 400 }
      )
    }
    
    if (reason.length < 80) {
      return NextResponse.json(
        { error: 'Reason must be at least 80 characters' },
        { status: 400 }
      )
    }
    
    const task = markTaskFailed(id, reason)
    
    if (!task) {
      return NextResponse.json(
        { error: 'Task not found or already completed/failed' },
        { status: 400 }
      )
    }
    
    return NextResponse.json(task)
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400 }
    )
  }
}
