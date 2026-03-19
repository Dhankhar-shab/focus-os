'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Video, Progress } from '@/lib/types'
import Link from 'next/link'
import { ArrowLeft, Plus, Play, Trash2, X } from 'lucide-react'

const fetcher = (url: string) => fetch(url).then(res => res.json())

function getYouTubeEmbedUrl(url: string): string {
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
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  
  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    if (!newVideo.title.trim() || !newVideo.youtube_url.trim()) {
      setError('Please fill in all fields')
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
      
      setNewVideo({ title: '', youtube_url: '', subject: 'Physics' })
      setShowAddForm(false)
      mutateVideos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add video')
    } finally {
      setIsSubmitting(false)
    }
  }
  
  const handleDeleteVideo = async (id: string) => {
    setIsSubmitting(true)
    try {
      const res = await fetch(`/api/videos/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        throw new Error('Failed to delete video')
      }
      mutateVideos()
      setDeleteConfirmId(null)
    } catch (err) {
      console.error('[v0] Delete video error:', err)
    } finally {
      setIsSubmitting(false)
    }
  }
  
  // Video Player View
  if (selectedVideo) {
    return (
      <div className="min-h-screen bg-black">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <button
            onClick={() => setSelectedVideo(null)}
            className="flex items-center gap-2 text-[10px] tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors mb-4 uppercase"
          >
            <ArrowLeft className="w-3 h-3" />
            Back to Library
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
            <span className="text-[10px] px-2 py-0.5 bg-secondary uppercase tracking-wider">
              {selectedVideo.subject}
            </span>
          </div>
          <h1 className="text-lg font-bold">{selectedVideo.title}</h1>
        </div>
      </div>
    )
  }
  
  // Library View
  return (
    <div className="min-h-screen pegboard-bg">
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <Link 
            href="/" 
            className="flex items-center gap-2 text-[10px] tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors uppercase"
          >
            <ArrowLeft className="w-3 h-3" />
            Back to Dashboard
          </Link>
        </div>
        
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold tracking-wider mb-1">STUDY LIBRARY</h1>
            <p className="text-muted-foreground text-xs">
              Curated educational content
            </p>
          </div>
          
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-foreground text-background text-[10px] font-bold tracking-wider hover:opacity-90 transition-opacity"
          >
            {showAddForm ? (
              <>
                <X className="w-3 h-3" />
                CANCEL
              </>
            ) : (
              <>
                <Plus className="w-3 h-3" />
                ADD VIDEO
              </>
            )}
          </button>
        </div>
        
        {/* Add Video Form */}
        {showAddForm && (
          <div className="mb-6 p-4 border border-border bg-card">
            <h2 className="text-xs font-bold tracking-wider mb-3">ADD NEW VIDEO</h2>
            
            {error && (
              <div className="mb-3 p-2 bg-destructive/10 border border-destructive text-destructive text-[10px]">
                {error}
              </div>
            )}
            
            <form onSubmit={handleAddVideo} className="space-y-3">
              <div>
                <label className="block text-[10px] text-muted-foreground mb-1 tracking-wider uppercase">
                  Video Title
                </label>
                <input
                  type="text"
                  value={newVideo.title}
                  onChange={(e) => setNewVideo({ ...newVideo, title: e.target.value })}
                  placeholder="e.g., Organic Chemistry - Aldehydes"
                  className="w-full bg-secondary/30 border border-border py-2 px-3 text-xs placeholder:text-muted-foreground/50"
                />
              </div>
              
              <div>
                <label className="block text-[10px] text-muted-foreground mb-1 tracking-wider uppercase">
                  YouTube URL
                </label>
                <input
                  type="url"
                  value={newVideo.youtube_url}
                  onChange={(e) => setNewVideo({ ...newVideo, youtube_url: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full bg-secondary/30 border border-border py-2 px-3 text-xs placeholder:text-muted-foreground/50"
                />
              </div>
              
              <div>
                <label className="block text-[10px] text-muted-foreground mb-1 tracking-wider uppercase">
                  Subject
                </label>
                <select
                  value={newVideo.subject}
                  onChange={(e) => setNewVideo({ ...newVideo, subject: e.target.value })}
                  className="w-full bg-secondary/30 border border-border py-2 px-3 text-xs"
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
                className="w-full py-2 bg-[#00ff88] text-background text-xs font-bold tracking-wider hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {isSubmitting ? 'ADDING...' : 'ADD TO LIBRARY'}
              </button>
            </form>
          </div>
        )}
        
        {/* Status Banner */}
        <div className="mb-6 p-3 border border-[#00ff88] bg-[#00ff88]/5">
          <p className="text-[#00ff88] text-xs font-bold tracking-wider">
            {progress?.percent ?? 0}% TODAY | {videos?.length ?? 0} VIDEOS
          </p>
        </div>
        
        {/* Video Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {!videos || videos.length === 0 ? (
            <div className="col-span-full p-8 text-center border border-dashed border-border">
              <p className="text-muted-foreground mb-1 text-sm">
                No videos in library
              </p>
              <p className="text-[10px] text-muted-foreground">
                Click &quot;+ ADD VIDEO&quot; to add your first video
              </p>
            </div>
          ) : (
            videos.map(video => {
              const thumbnail = getYouTubeThumbnail(video.youtube_url)
              return (
                <div
                  key={video.id}
                  className="border border-border bg-card overflow-hidden group"
                >
                  {/* Video Thumbnail */}
                  <button
                    onClick={() => setSelectedVideo(video)}
                    className="relative aspect-video w-full bg-secondary overflow-hidden"
                  >
                    {thumbnail && (
                      <img 
                        src={thumbnail} 
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-10 h-10 border border-foreground flex items-center justify-center">
                        <Play className="w-4 h-4 text-foreground ml-0.5" />
                      </div>
                    </div>
                  </button>
                  
                  {/* Video Info */}
                  <div className="p-3">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] px-1.5 py-0.5 bg-secondary uppercase tracking-wider">
                          {video.subject}
                        </span>
                        <span className="text-[9px] text-muted-foreground">
                          {video.added_date}
                        </span>
                      </div>
                      
                      {/* Delete Button */}
                      <button
                        onClick={() => setDeleteConfirmId(video.id)}
                        className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                        title="Delete video"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    
                    <button
                      onClick={() => setSelectedVideo(video)}
                      className="text-left w-full"
                    >
                      <p className="text-sm font-medium line-clamp-2 hover:text-[#00ff88] transition-colors">
                        {video.title}
                      </p>
                    </button>
                    
                    {/* Delete Confirmation */}
                    {deleteConfirmId === video.id && (
                      <div className="mt-2 pt-2 border-t border-border">
                        <p className="text-[10px] text-muted-foreground mb-2">Delete this video?</p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setDeleteConfirmId(null)}
                            className="flex-1 py-1.5 bg-secondary text-[10px] font-bold uppercase tracking-wider hover:bg-secondary/80 transition-colors"
                          >
                            CANCEL
                          </button>
                          <button
                            onClick={() => handleDeleteVideo(video.id)}
                            disabled={isSubmitting}
                            className="flex-1 py-1.5 bg-destructive text-white text-[10px] font-bold uppercase tracking-wider hover:bg-destructive/90 transition-colors disabled:opacity-50"
                          >
                            DELETE
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
        
        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-border">
          <p className="text-[10px] text-muted-foreground text-center tracking-wider uppercase">
            Learn. Apply. Repeat.
          </p>
        </div>
      </div>
    </div>
  )
}
