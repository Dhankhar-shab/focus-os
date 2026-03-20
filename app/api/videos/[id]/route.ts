import { NextResponse } from 'next/server'
import { deleteVideo } from '@/lib/store'

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  const success = deleteVideo(id)
  
  if (!success) {
    return NextResponse.json(
      { error: 'Video not found' },
      { status: 404 }
    )
  }
  
  return NextResponse.json({ success: true })
}
