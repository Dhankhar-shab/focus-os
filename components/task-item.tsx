'use client'

import { useState } from 'react'
import { Task } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Trash2, CheckCircle2, AlertCircle } from 'lucide-react'

interface TaskItemProps {
  task: Task
  onComplete: (id: string) => Promise<void>
  onFail: (id: string, reason: string) => Promise<void>
  onDelete?: (id: string) => Promise<void>
}

export function TaskItem({ task, onComplete, onFail, onDelete }: TaskItemProps) {
  const [expanded, setExpanded] = useState(false)
  const [showFailForm, setShowFailForm] = useState(false)
  const [failReason, setFailReason] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [completing, setCompleting] = useState(false)
  
  const statusIcon = {
    pending: '',
    complete: '',
    failed: ''
  }
  
  const handleComplete = async () => {
    setCompleting(true)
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
  
  const handleDelete = async () => {
    if (!onDelete) return
    setIsSubmitting(true)
    try {
      await onDelete(task.id)
    } catch (err) {
      console.error('[v0] Task delete error:', err)
    } finally {
      setIsSubmitting(false)
      setShowDeleteConfirm(false)
    }
  }
  
  return (
    <div 
      className={cn(
        "group border border-border rounded-md transition-all duration-300",
        task.is_penalty_task && "border-l-4 border-l-destructive",
        task.status === 'complete' && "opacity-50 scale-98",
        task.status === 'failed' && "opacity-50 bg-destructive/5 border-destructive/30",
        task.status === 'pending' && "hover:border-accent/50 hover:shadow-lg",
        completing && "task-complete"
      )}
    >
      <div className="flex items-start">
        <button
          onClick={() => task.status === 'pending' && setExpanded(!expanded)}
          className="flex-1 p-3 text-left flex items-start gap-3 hover:bg-secondary/20 transition-colors duration-200"
          disabled={task.status !== 'pending'}
        >
          <div className="flex items-center gap-2 mt-0.5">
            <span className={cn(
              "w-2 h-2 flex-shrink-0 rounded-full transition-all duration-300",
              task.status === 'pending' && "bg-muted-foreground group-hover:bg-accent",
              task.status === 'complete' && "bg-accent ring-2 ring-accent/30",
              task.status === 'failed' && "bg-destructive"
            )} />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-[11px] px-2 py-1 bg-secondary/60 text-muted-foreground uppercase tracking-wider font-medium rounded-sm">
                {task.subject}
              </span>
              {task.is_penalty_task && (
                <span className="text-[11px] px-2 py-1 bg-destructive/20 text-destructive uppercase tracking-wider font-semibold rounded-sm">
                  PENALTY
                </span>
              )}
            </div>
            
            <p className={cn(
              "text-sm font-medium truncate transition-colors duration-200",
              task.status === 'complete' && "line-through text-muted-foreground"
            )}>
              {task.chapter}
            </p>
            <p className="text-xs text-muted-foreground truncate mt-1">{task.exact_outcome}</p>
            
            {task.time_block_start && task.time_block_end && (
              <p className="text-[10px] text-muted-foreground/70 mt-2 font-mono">
                {task.time_block_start} → {task.time_block_end}
              </p>
            )}
          </div>
        </button>
        
        {/* Delete Button */}
        {onDelete && task.status === 'pending' && (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="p-3 text-muted-foreground hover:text-destructive transition-colors duration-200 hover:bg-destructive/5 rounded-r-md"
            title="Delete task"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
      
      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="border-t border-border/50 p-3 bg-destructive/5 rounded-b-md space-y-3 slide-up">
          <p className="text-xs text-muted-foreground font-medium">Confirm deletion of this task?</p>
          <div className="flex gap-2">
            <button
              onClick={() => setShowDeleteConfirm(false)}
              className="flex-1 py-2 px-3 bg-secondary/60 hover:bg-secondary text-xs font-semibold uppercase tracking-wider transition-colors duration-200 rounded-sm"
            >
              CANCEL
            </button>
            <button
              onClick={handleDelete}
              disabled={isSubmitting}
              className="flex-1 py-2 px-3 bg-destructive hover:bg-destructive/90 text-white text-xs font-semibold uppercase tracking-wider transition-colors duration-200 rounded-sm disabled:opacity-50"
            >
              {isSubmitting ? 'DELETING...' : 'DELETE'}
            </button>
          </div>
        </div>
      )}
      
      {expanded && task.status === 'pending' && !showDeleteConfirm && (
        <div className="border-t border-border/50 p-3 bg-card/50 rounded-b-md space-y-2 slide-up">
          {!showFailForm ? (
            <div className="flex gap-2">
              <button
                onClick={handleComplete}
                disabled={isSubmitting}
                className="flex-1 py-2.5 px-3 bg-accent hover:bg-accent/90 text-accent-foreground text-xs font-semibold uppercase tracking-wider transition-all duration-200 rounded-sm disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isSubmitting ? 'MARKING...' : 'COMPLETE'}
              </button>
              <button
                onClick={() => setShowFailForm(true)}
                className="flex-1 py-2.5 px-3 bg-destructive hover:bg-destructive/90 text-white text-xs font-semibold uppercase tracking-wider transition-all duration-200 rounded-sm flex items-center justify-center gap-2"
              >
                <AlertCircle className="w-3.5 h-3.5" />
                FAILED
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-2 font-semibold">
                    Why did you fail? (min 80 characters)
                  </span>
                  <textarea
                    value={failReason}
                    onChange={(e) => setFailReason(e.target.value)}
                    className="w-full h-24 bg-secondary/40 border border-border rounded-sm p-2.5 text-xs resize-none transition-colors duration-200 focus:bg-secondary/60 focus:border-destructive/50"
                    placeholder="Be honest. What happened?"
                  />
                  <div className={cn(
                    "text-[10px] mt-1.5 font-medium transition-colors duration-200",
                    failReason.length < 80 ? "text-destructive" : "text-muted-foreground"
                  )}>
                    {failReason.length}/80 characters
                  </div>
                </label>
              </div>
              
              {error && (
                <p className="text-destructive text-xs bg-destructive/10 p-2 rounded-sm">{error}</p>
              )}
              
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowFailForm(false)
                    setFailReason('')
                    setError('')
                  }}
                  className="flex-1 py-2 px-3 bg-secondary/60 hover:bg-secondary text-xs font-semibold uppercase tracking-wider transition-colors duration-200 rounded-sm"
                >
                  CANCEL
                </button>
                <button
                  onClick={handleFail}
                  disabled={isSubmitting || failReason.length < 80}
                  className="flex-1 py-2 px-3 bg-destructive hover:bg-destructive/90 text-white text-xs font-semibold uppercase tracking-wider transition-colors duration-200 rounded-sm disabled:opacity-50"
                >
                  {isSubmitting ? 'SUBMITTING...' : 'CONFIRM'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      
      {task.status === 'failed' && task.penalty_reason && (
        <div className="border-t border-border/50 p-3 bg-destructive/5 rounded-b-md">
          <p className="text-[10px] uppercase tracking-wider text-destructive mb-1.5 font-semibold">Failure Reason:</p>
          <p className="text-xs text-muted-foreground leading-relaxed">{task.penalty_reason}</p>
        </div>
      )}
    </div>
  )
}
