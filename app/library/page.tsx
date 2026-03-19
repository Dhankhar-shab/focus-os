'use client'

import { useState } from 'react'
import useSWR, { mutate } from 'swr'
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

function getYouTubeThumbnail(url: string): string | null {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
  const match = url.match(regExp)
  const videoId = match && match[2].length === 11 ? match[2] : null
  
  if (videoId) {
    return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`
  }
  return null
}

export default function LibraryPage() {
  const { data: progress } = useSWR<Progress>('/api/progress/today', fetcher)
  const { data: videos, mutate: mutateVideos } = useSWR<Video[]>('/api/videos', fetcher)
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newVideo, setNewVideo] = useState({ title: '', youtube_url: '', subject: 'Physics' })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  
  const isUnlocked = (progress?.percent ?? 0) >= 70
  
  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    if (!newVideo.title.trim() || !newVideo.youtube_url.trim()) {
      setError('Title and YouTube URL are required')
      return
    }
    
    // Validate YouTube URL
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
    if (!newVideo.youtube_url.match(regExp)) {
      setError('Please enter a valid YouTube URL')
      return
    }
    
    setIsSubmitting(true)
    
    try {
      const res = await fetch('/api/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newVideo)
      })
      
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to add video')
      }
      
      // Reset form and refresh list
      setNewVideo({ title: '', youtube_url: '', subject: 'Physics' })
      setShowAddForm(false)
      mutateVideos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add video')
    } finally {
      setIsSubmitting(false)
    }
  }
  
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
            RETURN TO LOCK SCREEN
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
            BACK TO LIBRARY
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
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link href="/" className="text-xs tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors">
            BACK TO LOCK SCREEN
          </Link>
        </div>
        
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-wider mb-2">STUDY LIBRARY</h1>
            <p className="text-muted-foreground text-sm">
              Curated educational content. No distractions.
            </p>
          </div>
          
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 bg-foreground text-background text-xs font-bold tracking-wider hover:opacity-90 transition-opacity"
          >
            {showAddForm ? 'CANCEL' : '+ ADD VIDEO'}
          </button>
        </div>
        
        {/* Add Video Form */}
        {showAddForm && (
          <div className="mb-8 p-6 border border-border bg-card">
            <h2 className="text-sm font-bold tracking-wider mb-4">ADD NEW VIDEO</h2>
            
            {error && (
              <div className="mb-4 p-3 bg-destructive/10 border border-destructive text-destructive text-xs">
                {error}
              </div>
            )}
            
            <form onSubmit={handleAddVideo} className="space-y-4">
              <div>
                <label className="block text-xs text-muted-foreground mb-1 tracking-wider">
                  VIDEO TITLE
                </label>
                <input
                  type="text"
                  value={newVideo.title}
                  onChange={(e) => setNewVideo({ ...newVideo, title: e.target.value })}
                  placeholder="e.g., Organic Chemistry - Aldehydes"
                  className="w-full bg-secondary/30 border border-border py-2 px-3 text-sm placeholder:text-muted-foreground/50"
                />
              </div>
              
              <div>
                <label className="block text-xs text-muted-foreground mb-1 tracking-wider">
                  YOUTUBE URL
                </label>
                <input
                  type="url"
                  value={newVideo.youtube_url}
                  onChange={(e) => setNewVideo({ ...newVideo, youtube_url: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full bg-secondary/30 border border-border py-2 px-3 text-sm placeholder:text-muted-foreground/50"
                />
              </div>
              
              <div>
                <label className="block text-xs text-muted-foreground mb-1 tracking-wider">
                  SUBJECT
                </label>
                <select
                  value={newVideo.subject}
                  onChange={(e) => setNewVideo({ ...newVideo, subject: e.target.value })}
                  className="w-full bg-secondary/30 border border-border py-2 px-3 text-sm"
                >
                  <option value="Physics">PHYSICS</option>
                  <option value="Chemistry">CHEMISTRY</option>
                  <option value="Maths">MATHS</option>
                  <option value="Biology">BIOLOGY</option>
                  <option value="Other">OTHER</option>
                </select>
              </div>
              
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-[#00ff88] text-background font-bold tracking-wider hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {isSubmitting ? 'ADDING...' : 'ADD TO LIBRARY'}
              </button>
            </form>
          </div>
        )}
        
        {/* Status Banner */}
        <div className="mb-8 p-4 border border-[#00ff88] bg-[#00ff88]/5">
          <p className="text-[#00ff88] text-sm font-bold tracking-wider">
            ACCESS GRANTED | {progress?.percent}% COMPLETE | {videos?.length ?? 0} VIDEOS
          </p>
        </div>
        
        {/* Video Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {!videos || videos.length === 0 ? (
            <div className="col-span-full p-8 text-center border border-dashed border-border">
              <p className="text-muted-foreground mb-2">
                No videos in library yet
              </p>
              <p className="text-xs text-muted-foreground">
                Click &quot;+ ADD VIDEO&quot; to add your first video
              </p>
            </div>
          ) : (
            videos.map(video => {
              const thumbnail = getYouTubeThumbnail(video.youtube_url)
              return (
                <button
                  key={video.id}
                  onClick={() => setSelectedVideo(video)}
                  className="border border-border bg-card text-left hover:bg-secondary/30 transition-colors overflow-hidden group"
                >
                  {/* Thumbnail */}
                  {thumbnail && (
                    <div className="relative aspect-video bg-secondary overflow-hidden">
                      <img 
                        src={thumbnail} 
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-12 h-12 border-2 border-foreground flex items-center justify-center">
                          <svg className="w-5 h-5 text-foreground ml-1" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z"/>
                          </svg>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div className="p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-[10px] px-2 py-0.5 bg-secondary uppercase tracking-wider">
                        {video.subject}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {video.added_date}
                      </span>
                    </div>
                    <p className="font-medium line-clamp-2">{video.title}</p>
                  </div>
                </button>
              )
            })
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
