'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Video, Progress } from '@/lib/types'
import Link from 'next/link'

const fetcher = (url: string) => fetch(url).then(res => res.json())

function getYouTubeEmbedUrl(url: string): string {
  // Extract video ID from various YouTube URL formats
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
  const match = url.match(regExp)
  const videoId = match && match[2].length === 11 ? match[2] : null
  
  if (videoId) {
    return `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&controls=1&autoplay=1`
  }
  return url
}

export default function LibraryPage() {
  const { data: progress } = useSWR<Progress>('/api/progress/today', fetcher)
  const { data: videos } = useSWR<Video[]>('/api/videos', fetcher)
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null)
  
  const isUnlocked = (progress?.percent ?? 0) >= 70
  
  if (!isUnlocked) {
    return (
      <div className="min-h-screen pegboard-bg flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive font-bold tracking-wider mb-4">
            ACCESS DENIED
          </p>
          <p className="text-muted-foreground text-sm mb-2">
            Complete at least 70% of today&apos;s tasks to unlock
          </p>
          <p className="text-2xl font-mono font-bold text-destructive mb-6">
            Current: {progress?.percent ?? 0}%
          </p>
          <Link 
            href="/"
            className="inline-block px-6 py-3 border border-border hover:bg-secondary/30 transition-colors"
          >
            ← RETURN TO LOCK SCREEN
          </Link>
        </div>
      </div>
    )
  }
  
  // Video Player View
  if (selectedVideo) {
    return (
      <div className="min-h-screen bg-black">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <button
            onClick={() => setSelectedVideo(null)}
            className="text-xs tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors mb-4"
          >
            ← BACK TO LIBRARY
          </button>
          
          <div className="aspect-video w-full bg-black mb-4">
            <iframe
              src={getYouTubeEmbedUrl(selectedVideo.youtube_url)}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs px-2 py-0.5 bg-secondary uppercase tracking-wider">
              {selectedVideo.subject}
            </span>
          </div>
          <h1 className="text-xl font-bold">{selectedVideo.title}</h1>
        </div>
      </div>
    )
  }
  
  // Library View
  return (
    <div className="min-h-screen pegboard-bg">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link href="/" className="text-xs tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors">
            ← BACK TO LOCK SCREEN
          </Link>
        </div>
        
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-wider mb-2">STUDY LIBRARY</h1>
          <p className="text-muted-foreground text-sm">
            Curated educational content. No distractions.
          </p>
        </div>
        
        {/* Status Banner */}
        <div className="mb-8 p-4 border border-[#00ff88] bg-[#00ff88]/5">
          <p className="text-[#00ff88] text-sm font-bold tracking-wider">
            ACCESS GRANTED — {progress?.percent}% COMPLETE
          </p>
        </div>
        
        {/* Video List */}
        <div className="space-y-2">
          {!videos || videos.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-border">
              <p className="text-muted-foreground">
                No videos in library yet
              </p>
            </div>
          ) : (
            videos.map(video => (
              <button
                key={video.id}
                onClick={() => setSelectedVideo(video)}
                className="w-full p-4 border border-border bg-card text-left hover:bg-secondary/30 transition-colors"
              >
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-xs px-2 py-0.5 bg-secondary uppercase tracking-wider">
                    {video.subject}
                  </span>
                </div>
                <p className="font-medium">{video.title}</p>
                <p className="text-xs text-muted-foreground mt-1 font-mono">
                  Added: {video.added_date}
                </p>
              </button>
            ))
          )}
        </div>
        
        {/* Footer */}
        <div className="mt-12 pt-4 border-t border-border">
          <p className="text-xs text-muted-foreground text-center tracking-wider">
            LEARN. APPLY. REPEAT.
          </p>
        </div>
      </div>
    </div>
  )
}
