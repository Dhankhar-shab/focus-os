'use client'

import { useState, useEffect } from 'react'
import useSWR, { mutate } from 'swr'
import { Task, Subject } from '@/lib/types'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

const fetcher = (url: string) => fetch(url).then(res => res.json())

const SUBJECTS: Subject[] = ['Physics', 'Chemistry', 'Maths', 'Biology', 'Other']

export default function PlanPage() {
  const router = useRouter()
  const { data: planningWindow, isLoading } = useSWR<{ open: boolean }>('/api/planning-window', fetcher)
  const { data: tasks } = useSWR<Task[]>('/api/tasks/tomorrow', fetcher)
  
  const [subject, setSubject] = useState<Subject>('Physics')
  const [chapter, setChapter] = useState('')
  const [exactOutcome, setExactOutcome] = useState('')
  const [timeStart, setTimeStart] = useState('')
  const [timeEnd, setTimeEnd] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  
  useEffect(() => {
    if (!isLoading && planningWindow && !planningWindow.open) {
      router.push('/')
    }
  }, [planningWindow, isLoading, router])
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    if (!chapter.trim() || !exactOutcome.trim()) {
      setError('Chapter and Exact Outcome are required')
      return
    }
    
    setIsSubmitting(true)
    
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          chapter: chapter.trim(),
          exact_outcome: exactOutcome.trim(),
          time_block_start: timeStart,
          time_block_end: timeEnd
        })
      })
      
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to create task')
      }
      
      // Reset form
      setChapter('')
      setExactOutcome('')
      setTimeStart('')
      setTimeEnd('')
      
      // Refresh task list
      mutate('/api/tasks/tomorrow')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task')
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
            PLANNING WINDOW IS CLOSED
          </p>
          <p className="text-muted-foreground text-sm mb-6">
            Tasks can only be created between 9 PM and 11 PM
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
          <h1 className="text-2xl font-bold tracking-wider mb-2">PLANNING MODE</h1>
          <p className="text-muted-foreground text-sm">
            Add tasks for tomorrow. Once added, tasks cannot be deleted.
          </p>
        </div>
        
        {/* Add Task Form */}
        <form onSubmit={handleSubmit} className="mb-12 p-6 border border-border bg-card">
          <h2 className="text-xs tracking-[0.2em] text-muted-foreground mb-6">
            NEW TASK
          </h2>
          
          <div className="space-y-4">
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
            
            {/* Chapter */}
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Chapter
              </label>
              <input
                type="text"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="e.g., Aldehydes & Ketones"
                className="w-full bg-secondary border border-border p-3 focus:outline-none focus:border-foreground"
              />
            </div>
            
            {/* Exact Outcome */}
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Exact Outcome (What does DONE look like?)
              </label>
              <textarea
                value={exactOutcome}
                onChange={(e) => setExactOutcome(e.target.value)}
                placeholder="e.g., Complete PYQs 1-30 from Chapter 12"
                rows={3}
                className="w-full bg-secondary border border-border p-3 resize-none focus:outline-none focus:border-foreground"
              />
            </div>
            
            {/* Time Block */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">
                  Start Time
                </label>
                <input
                  type="time"
                  value={timeStart}
                  onChange={(e) => setTimeStart(e.target.value)}
                  className="w-full bg-secondary border border-border p-3 focus:outline-none focus:border-foreground"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">
                  End Time
                </label>
                <input
                  type="time"
                  value={timeEnd}
                  onChange={(e) => setTimeEnd(e.target.value)}
                  className="w-full bg-secondary border border-border p-3 focus:outline-none focus:border-foreground"
                />
              </div>
            </div>
            
            {error && (
              <p className="text-destructive text-sm">{error}</p>
            )}
            
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-foreground text-background font-bold uppercase tracking-wider hover:bg-foreground/90 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'ADDING...' : 'ADD TASK'}
            </button>
          </div>
        </form>
        
        {/* Tomorrow's Tasks */}
        <div>
          <h2 className="text-xs tracking-[0.2em] text-muted-foreground mb-4">
            TOMORROW&apos;S TASKS ({tasks?.length ?? 0})
          </h2>
          
          <div className="space-y-2">
            {!tasks || tasks.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-border">
                <p className="text-muted-foreground">
                  No tasks added for tomorrow yet
                </p>
              </div>
            ) : (
              tasks.map(task => (
                <div 
                  key={task.id}
                  className="p-4 border border-border bg-card"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs px-2 py-0.5 bg-secondary uppercase tracking-wider">
                      {task.subject}
                    </span>
                    {task.is_penalty_task && (
                      <span className="text-xs px-2 py-0.5 bg-destructive/20 text-destructive uppercase tracking-wider">
                        PENALTY
                      </span>
                    )}
                  </div>
                  <p className="font-medium">{task.chapter}</p>
                  <p className="text-sm text-muted-foreground">{task.exact_outcome}</p>
                  {task.time_block_start && task.time_block_end && (
                    <p className="text-xs text-muted-foreground mt-1 font-mono">
                      {task.time_block_start} → {task.time_block_end}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
        
        {/* Footer */}
        <div className="mt-12 pt-4 border-t border-border">
          <p className="text-xs text-muted-foreground text-center tracking-wider">
            PLAN REALISTICALLY. EXECUTE RUTHLESSLY.
          </p>
        </div>
      </div>
    </div>
  )
}
