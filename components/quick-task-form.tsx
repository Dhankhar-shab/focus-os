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
    <form onSubmit={handleSubmit} className="space-y-2 p-3 border border-border bg-secondary/10">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] text-muted-foreground uppercase tracking-wider">New Task</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      
      {error && (
        <div className="p-1.5 bg-destructive/10 border border-destructive text-destructive text-[10px]">
          {error}
        </div>
      )}
      
      <div className="flex gap-1.5">
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="flex-1 bg-secondary/30 border border-border py-1.5 px-2 text-[10px] tracking-wider"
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
          className="bg-secondary/30 border border-border py-1.5 px-2 text-[10px]"
        />
      </div>
      
      <input
        type="text"
        value={chapter}
        onChange={(e) => setChapter(e.target.value)}
        placeholder="Chapter / Topic"
        className="w-full bg-secondary/30 border border-border py-1.5 px-2 text-xs placeholder:text-muted-foreground/50"
      />
      
      <textarea
        value={outcome}
        onChange={(e) => setOutcome(e.target.value)}
        placeholder="Exact outcome (be specific)"
        rows={2}
        className="w-full bg-secondary/30 border border-border py-1.5 px-2 text-xs placeholder:text-muted-foreground/50 resize-none"
      />
      
      <div className="flex gap-1.5">
        <input
          type="time"
          value={timeStart}
          onChange={(e) => setTimeStart(e.target.value)}
          className="flex-1 bg-secondary/30 border border-border py-1.5 px-2 text-[10px]"
          placeholder="Start"
        />
        <span className="text-muted-foreground self-center text-[10px]">-</span>
        <input
          type="time"
          value={timeEnd}
          onChange={(e) => setTimeEnd(e.target.value)}
          className="flex-1 bg-secondary/30 border border-border py-1.5 px-2 text-[10px]"
          placeholder="End"
        />
      </div>
      
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-2 bg-[#00ff88] text-background text-[10px] font-bold tracking-wider hover:opacity-90 disabled:opacity-50 transition-opacity"
      >
        {isSubmitting ? 'ADDING...' : 'ADD TASK'}
      </button>
    </form>
  )
}
