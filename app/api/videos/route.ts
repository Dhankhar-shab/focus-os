import { NextResponse } from 'next/server'
import { getAllVideos, createVideo } from '@/lib/store'

export async function GET() {
  const videos = getAllVideos()
  return NextResponse.json(videos)
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    if (!body.title || !body.youtube_url || !body.subject) {
      return NextResponse.json(
        { error: 'Title, URL, and subject are required' },
        { status: 400 }
      )
    }
    
    const video = createVideo({
      title: body.title,
      youtube_url: body.youtube_url,
      subject: body.subject
    })
    
    return NextResponse.json(video, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400 }
    )
  }
}
