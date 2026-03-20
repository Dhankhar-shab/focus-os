'use client'

import { useState } from 'react'
import { mutate } from 'swr'
import { X } from 'lucide-react'

interface QuickTaskFormProps {
  onClose?: () => void
}

export function QuickTaskForm({ onClose }: QuickTaskFormProps) {
  const [subject, setSubject] = useState('Physics')
  const [chapter, setChapter] = useState('')
  const [outcome, setOutcome] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [timeStart, setTimeStart] = useState('')
  const [timeEnd, setTimeEnd] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    if (!chapter.trim() || !outcome.trim()) {
      setError('Chapter and outcome are required')
      return
    }
    
    setIsSubmitting(true)
    
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date,
          subject,
          chapter: chapter.trim(),
          exact_outcome: outcome.trim(),
          time_block_start: timeStart,
          time_block_end: timeEnd,
          is_penalty_task: false,
          allowAnyTime: true
        })
      })
      
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to create task')
      }
      
      setChapter('')
      setOutcome('')
      setTimeStart('')
      setTimeEnd('')
      
      await Promise.all([
        mutate('/api/tasks/today'),
        mutate('/api/tasks/workload'),
        mutate('/api/progress/today')
      ])
      
      onClose?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task')
    } finally {
      setIsSubmitting(false)
    }
  }
  
  return (
    <form onSubmit={handleSubmit} className="space-y-3 p-4 rounded-2xl border border-border bg-card/50">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-foreground">New Task</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-apple-fast"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      
      {error && (
        <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
          {error}
        </div>
      )}
      
      <div className="flex gap-2">
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="flex-1 bg-secondary/50 border border-border rounded-xl py-2.5 px-3 text-xs font-medium transition-apple focus:border-primary focus:ring-2 focus:ring-primary/20"
        >
          <option value="Physics">Physics</option>
          <option value="Chemistry">Chemistry</option>
          <option value="Maths">Maths</option>
          <option value="Biology">Biology</option>
          <option value="Other">Other</option>
        </select>
        
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          min={new Date().toISOString().split('T')[0]}
          className="bg-secondary/50 border border-border rounded-xl py-2.5 px-3 text-xs transition-apple focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>
      
      <input
        type="text"
        value={chapter}
        onChange={(e) => setChapter(e.target.value)}
        placeholder="Chapter or topic"
        className="w-full bg-secondary/50 border border-border rounded-xl py-2.5 px-3 text-sm placeholder:text-muted-foreground/50 transition-apple focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
      
      <textarea
        value={outcome}
        onChange={(e) => setOutcome(e.target.value)}
        placeholder="What will you accomplish? Be specific..."
        rows={2}
        className="w-full bg-secondary/50 border border-border rounded-xl py-2.5 px-3 text-sm placeholder:text-muted-foreground/50 resize-none transition-apple focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
      
      <div className="flex gap-2 items-center">
        <input
          type="time"
          value={timeStart}
          onChange={(e) => setTimeStart(e.target.value)}
          className="flex-1 bg-secondary/50 border border-border rounded-xl py-2.5 px-3 text-xs transition-apple focus:border-primary focus:ring-2 focus:ring-primary/20"
          placeholder="Start"
        />
        <span className="text-muted-foreground text-sm">to</span>
        <input
          type="time"
          value={timeEnd}
          onChange={(e) => setTimeEnd(e.target.value)}
          className="flex-1 bg-secondary/50 border border-border rounded-xl py-2.5 px-3 text-xs transition-apple focus:border-primary focus:ring-2 focus:ring-primary/20"
          placeholder="End"
        />
      </div>
      
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-apple press-effect"
      >
        {isSubmitting ? 'Adding...' : 'Add Task'}
      </button>
    </form>
  )
}
