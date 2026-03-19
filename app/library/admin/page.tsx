'use client'

import { useState, useEffect } from 'react'
import useSWR, { mutate } from 'swr'
import { Video, Subject } from '@/lib/types'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

const fetcher = (url: string) => fetch(url).then(res => res.json())

const SUBJECTS: Subject[] = ['Physics', 'Chemistry', 'Maths', 'Biology', 'Other']

export default function AdminPage() {
  const router = useRouter()
  const { data: planningWindow, isLoading } = useSWR<{ open: boolean }>('/api/planning-window', fetcher)
  const { data: videos } = useSWR<Video[]>('/api/videos', fetcher)
  
  const [title, setTitle] = useState('')
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [subject, setSubject] = useState<Subject>('Physics')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  useEffect(() => {
    if (!isLoading && planningWindow && !planningWindow.open) {
      router.push('/library')
    }
  }, [planningWindow, isLoading, router])
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    
    if (!title.trim() || !youtubeUrl.trim()) {
      setError('Title and YouTube URL are required')
      return
    }
    
    setIsSubmitting(true)
    
    try {
      const res = await fetch('/api/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          youtube_url: youtubeUrl.trim(),
          subject
        })
      })
      
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to add video')
      }
      
      // Reset form
      setTitle('')
      setYoutubeUrl('')
      setSuccess('Video added successfully')
      
      // Refresh video list
      mutate('/api/videos')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add video')
    } finally {
      setIsSubmitting(false)
    }
  }
  
  if (isLoading) {
    return (
      <div className="min-h-screen pegboard-bg flex items-center justify-center">
        <p className="text-muted-foreground">LOADING...</p>
      </div>
    )
  }
  
  if (!planningWindow?.open) {
    return (
      <div className="min-h-screen pegboard-bg flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive font-bold tracking-wider mb-4">
            ADMIN ACCESS RESTRICTED
          </p>
          <p className="text-muted-foreground text-sm mb-6">
            Videos can only be added during planning window (9 PM - 11 PM)
          </p>
          <Link 
            href="/library"
            className="inline-block px-6 py-3 border border-border hover:bg-secondary/30 transition-colors"
          >
            ← RETURN TO LIBRARY
          </Link>
        </div>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen pegboard-bg">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link href="/library" className="text-xs tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors">
            ← BACK TO LIBRARY
          </Link>
        </div>
        
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-wider mb-2">LIBRARY ADMIN</h1>
          <p className="text-muted-foreground text-sm">
            Add educational videos to your study library
          </p>
        </div>
        
        {/* Add Video Form */}
        <form onSubmit={handleSubmit} className="mb-12 p-6 border border-border bg-card">
          <h2 className="text-xs tracking-[0.2em] text-muted-foreground mb-6">
            ADD VIDEO
          </h2>
          
          <div className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Video Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Organic Chemistry - Aldehydes & Ketones"
                className="w-full bg-secondary border border-border p-3 focus:outline-none focus:border-foreground"
              />
            </div>
            
            {/* YouTube URL */}
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">
                YouTube URL
              </label>
              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full bg-secondary border border-border p-3 focus:outline-none focus:border-foreground"
              />
            </div>
            
            {/* Subject */}
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as Subject)}
                className="w-full bg-secondary border border-border p-3 focus:outline-none focus:border-foreground"
              >
                {SUBJECTS.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            
            {error && (
              <p className="text-destructive text-sm">{error}</p>
            )}
            
            {success && (
              <p className="text-[#00ff88] text-sm">{success}</p>
            )}
            
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-foreground text-background font-bold uppercase tracking-wider hover:bg-foreground/90 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'ADDING...' : 'ADD VIDEO'}
            </button>
          </div>
        </form>
        
        {/* Current Videos */}
        <div>
          <h2 className="text-xs tracking-[0.2em] text-muted-foreground mb-4">
            LIBRARY ({videos?.length ?? 0} VIDEOS)
          </h2>
          
          <div className="space-y-2">
            {!videos || videos.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-border">
                <p className="text-muted-foreground">
                  No videos in library yet
                </p>
              </div>
            ) : (
              videos.map(video => (
                <div 
                  key={video.id}
                  className="p-4 border border-border bg-card"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs px-2 py-0.5 bg-secondary uppercase tracking-wider">
                      {video.subject}
                    </span>
                  </div>
                  <p className="font-medium">{video.title}</p>
                  <p className="text-xs text-muted-foreground mt-1 font-mono truncate">
                    {video.youtube_url}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
        
        {/* Footer */}
        <div className="mt-12 pt-4 border-t border-border">
          <p className="text-xs text-muted-foreground text-center tracking-wider">
            CURATE WISELY. LEARN DEEPLY.
          </p>
        </div>
      </div>
    </div>
  )
}
