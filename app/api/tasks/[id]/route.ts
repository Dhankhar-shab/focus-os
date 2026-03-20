import { NextResponse } from 'next/server'
import { deleteTask } from '@/lib/store'

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  const success = deleteTask(id)
  
  if (!success) {
    return NextResponse.json(
      { error: 'Task not found' },
      { status: 404 }
    )
  }
  
  return NextResponse.json({ success: true })
}
