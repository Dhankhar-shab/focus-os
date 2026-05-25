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
    <form onSubmit={handleSubmit} className="space-y-2.5 p-4 border border-border/50 bg-secondary/30 rounded-md">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">New Task</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors duration-200 hover:bg-secondary/30 p-1 rounded-sm"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      
      {error && (
        <div className="p-2 bg-destructive/10 border border-destructive/30 text-destructive text-xs rounded-sm">
          {error}
        </div>
      )}
      
      <div className="flex gap-2">
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="flex-1 bg-secondary/40 border border-border rounded-sm py-2 px-2.5 text-xs font-medium tracking-wider focus:outline-none focus:border-accent/50 focus:bg-secondary/60 transition-colors duration-200"
        >
          <option value="Physics">PHYSICS</option>
          <option value="Chemistry">CHEMISTRY</option>
          <option value="Maths">MATHS</option>
          <option value="Biology">BIOLOGY</option>
          <option value="Other">OTHER</option>
        </select>
        
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          min={new Date().toISOString().split('T')[0]}
          className="bg-secondary/40 border border-border rounded-sm py-2 px-2.5 text-xs font-mono focus:outline-none focus:border-accent/50 focus:bg-secondary/60 transition-colors duration-200"
        />
      </div>
      
      <input
        type="text"
        value={chapter}
        onChange={(e) => setChapter(e.target.value)}
        placeholder="Chapter / Topic"
        className="w-full bg-secondary/40 border border-border rounded-sm py-2 px-2.5 text-xs placeholder:text-muted-foreground/40 focus:outline-none focus:border-accent/50 focus:bg-secondary/60 transition-colors duration-200"
      />
      
      <textarea
        value={outcome}
        onChange={(e) => setOutcome(e.target.value)}
        placeholder="Exact outcome (be specific)"
        rows={2}
        className="w-full bg-secondary/40 border border-border rounded-sm py-2 px-2.5 text-xs placeholder:text-muted-foreground/40 resize-none focus:outline-none focus:border-accent/50 focus:bg-secondary/60 transition-colors duration-200"
      />
      
      <div className="flex gap-2">
        <input
          type="time"
          value={timeStart}
          onChange={(e) => setTimeStart(e.target.value)}
          className="flex-1 bg-secondary/40 border border-border rounded-sm py-2 px-2.5 text-xs font-mono focus:outline-none focus:border-accent/50 focus:bg-secondary/60 transition-colors duration-200"
          placeholder="Start"
        />
        <span className="text-muted-foreground/40 self-center text-xs font-semibold">→</span>
        <input
          type="time"
          value={timeEnd}
          onChange={(e) => setTimeEnd(e.target.value)}
          className="flex-1 bg-secondary/40 border border-border rounded-sm py-2 px-2.5 text-xs font-mono focus:outline-none focus:border-accent/50 focus:bg-secondary/60 transition-colors duration-200"
          placeholder="End"
        />
      </div>
      
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-2.5 px-3 bg-accent hover:bg-accent/90 text-accent-foreground text-xs font-semibold tracking-wider uppercase transition-all duration-200 rounded-md disabled:opacity-50"
      >
        {isSubmitting ? 'ADDING...' : 'ADD TASK'}
      </button>
    </form>
  )
}
