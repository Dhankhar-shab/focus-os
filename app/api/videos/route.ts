import { NextResponse } from 'next/server'
import { getAllVideos, createVideo, isPlanningWindowOpen } from '@/lib/store'

export async function GET() {
  const videos = getAllVideos()
  return NextResponse.json(videos)
}

export async function POST(request: Request) {
  // Enforce planning window server-side
  if (!isPlanningWindowOpen()) {
    return NextResponse.json(
      { error: 'Videos can only be added during planning window (9 PM - 11 PM)' },
      { status: 403 }
    )
  }
  
  try {
    const body = await request.json()
    
    const video = createVideo({
      title: body.title,
      youtube_url: body.youtube_url,
      subject: body.subject
    })
    
    if (!video) {
      return NextResponse.json(
        { error: 'Failed to add video' },
        { status: 400 }
      )
    }
    
    return NextResponse.json(video, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400 }
    )
  }
}
