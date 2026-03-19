'use client'

import { useState } from 'react'
import { Task } from '@/lib/types'
import { cn } from '@/lib/utils'

interface TaskItemProps {
  task: Task
  onComplete: (id: string) => Promise<void>
  onFail: (id: string, reason: string) => Promise<void>
}

export function TaskItem({ task, onComplete, onFail }: TaskItemProps) {
  const [expanded, setExpanded] = useState(false)
  const [showFailForm, setShowFailForm] = useState(false)
  const [failReason, setFailReason] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  
  const statusIcon = {
    pending: '⬜',
    complete: '✅',
    failed: '❌'
  }
  
  const handleComplete = async () => {
    setIsSubmitting(true)
    try {
      await onComplete(task.id)
    } catch (err) {
      console.error('[v0] Task completion error:', err)
    } finally {
      setIsSubmitting(false)
      setExpanded(false)
    }
  }
  
  const handleFail = async () => {
    if (failReason.length < 80) {
      setError(`Reason must be at least 80 characters (${failReason.length}/80)`)
      return
    }
    
    setIsSubmitting(true)
    setError('')
    try {
      await onFail(task.id, failReason)
    } catch (err) {
      console.error('[v0] Task fail error:', err)
      setError('Failed to mark task as failed')
    } finally {
      setIsSubmitting(false)
      setExpanded(false)
      setShowFailForm(false)
    }
  }
  
  return (
    <div 
      className={cn(
        "border border-border transition-all",
        task.is_penalty_task && "border-l-4 border-l-destructive",
        task.status === 'complete' && "opacity-60",
        task.status === 'failed' && "opacity-60 bg-destructive/5"
      )}
    >
      <button
        onClick={() => task.status === 'pending' && setExpanded(!expanded)}
        className="w-full p-4 text-left flex items-start gap-4 hover:bg-secondary/30 transition-colors"
        disabled={task.status !== 'pending'}
      >
        <span className="text-xl mt-0.5">{statusIcon[task.status]}</span>
        
        <div className="flex-1 min-w-0">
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
          
          <p className="font-medium truncate">{task.chapter}</p>
          <p className="text-sm text-muted-foreground truncate">{task.exact_outcome}</p>
          
          {task.time_block_start && task.time_block_end && (
            <p className="text-xs text-muted-foreground mt-1 font-mono">
              {task.time_block_start} → {task.time_block_end}
            </p>
          )}
        </div>
      </button>
      
      {expanded && task.status === 'pending' && (
        <div className="border-t border-border p-4 bg-card">
          {!showFailForm ? (
            <div className="flex gap-2">
              <button
                onClick={handleComplete}
                disabled={isSubmitting}
                className="flex-1 py-3 bg-[#00ff88] text-black font-bold uppercase tracking-wider hover:bg-[#00ff88]/90 transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'MARKING...' : 'MARK COMPLETE'}
              </button>
              <button
                onClick={() => setShowFailForm(true)}
                className="flex-1 py-3 bg-destructive text-white font-bold uppercase tracking-wider hover:bg-destructive/90 transition-colors"
              >
                MARK FAILED
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="block">
                <span className="text-xs uppercase tracking-wider text-muted-foreground block mb-2">
                  Why did you fail this task? (min 80 chars)
                </span>
                <textarea
                  value={failReason}
                  onChange={(e) => setFailReason(e.target.value)}
                  className="w-full h-32 bg-secondary border border-border p-3 text-sm resize-none focus:outline-none focus:border-destructive"
                  placeholder="Be honest with yourself. What happened? What will you do differently?"
                />
                <span className={cn(
                  "text-xs mt-1 block",
                  failReason.length < 80 ? "text-destructive" : "text-muted-foreground"
                )}>
                  {failReason.length}/80 characters
                </span>
              </label>
              
              {error && (
                <p className="text-destructive text-sm">{error}</p>
              )}
              
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowFailForm(false)
                    setFailReason('')
                    setError('')
                  }}
                  className="flex-1 py-3 bg-secondary font-bold uppercase tracking-wider hover:bg-secondary/80 transition-colors"
                >
                  CANCEL
                </button>
                <button
                  onClick={handleFail}
                  disabled={isSubmitting || failReason.length < 80}
                  className="flex-1 py-3 bg-destructive text-white font-bold uppercase tracking-wider hover:bg-destructive/90 transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'SUBMITTING...' : 'CONFIRM FAILURE'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      
      {task.status === 'failed' && task.penalty_reason && (
        <div className="border-t border-border p-4 bg-destructive/5">
          <p className="text-xs uppercase tracking-wider text-destructive mb-1">Failure Reason:</p>
          <p className="text-sm text-muted-foreground">{task.penalty_reason}</p>
        </div>
      )}
    </div>
  )
}
