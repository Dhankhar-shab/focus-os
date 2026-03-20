'use client'

import { useState } from 'react'
import { Task } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Trash2 } from 'lucide-react'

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
  
  const statusIcon = {
    pending: '',
    complete: '',
    failed: ''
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
        "border border-border transition-all",
        task.is_penalty_task && "border-l-2 border-l-destructive",
        task.status === 'complete' && "opacity-60",
        task.status === 'failed' && "opacity-60 bg-destructive/5"
      )}
    >
      <div className="flex items-start">
        <button
          onClick={() => task.status === 'pending' && setExpanded(!expanded)}
          className="flex-1 p-3 text-left flex items-start gap-3 hover:bg-secondary/30 transition-colors"
          disabled={task.status !== 'pending'}
        >
          <span className={cn(
            "w-2 h-2 mt-1.5 flex-shrink-0",
            task.status === 'pending' && "bg-muted-foreground",
            task.status === 'complete' && "bg-[#00ff88]",
            task.status === 'failed' && "bg-destructive"
          )} />
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-[10px] px-1.5 py-0.5 bg-secondary uppercase tracking-wider">
                {task.subject}
              </span>
              {task.is_penalty_task && (
                <span className="text-[10px] px-1.5 py-0.5 bg-destructive/20 text-destructive uppercase tracking-wider">
                  PENALTY
                </span>
              )}
            </div>
            
            <p className="text-sm font-medium truncate">{task.chapter}</p>
            <p className="text-xs text-muted-foreground truncate">{task.exact_outcome}</p>
            
            {task.time_block_start && task.time_block_end && (
              <p className="text-[10px] text-muted-foreground mt-1 font-mono">
                {task.time_block_start} - {task.time_block_end}
              </p>
            )}
          </div>
        </button>
        
        {/* Delete Button */}
        {onDelete && task.status === 'pending' && (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="p-3 text-muted-foreground hover:text-destructive transition-colors"
            title="Delete task"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      
      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="border-t border-border p-3 bg-destructive/5">
          <p className="text-xs text-muted-foreground mb-2">Delete this task?</p>
          <div className="flex gap-2">
            <button
              onClick={() => setShowDeleteConfirm(false)}
              className="flex-1 py-2 bg-secondary text-xs font-bold uppercase tracking-wider hover:bg-secondary/80 transition-colors"
            >
              CANCEL
            </button>
            <button
              onClick={handleDelete}
              disabled={isSubmitting}
              className="flex-1 py-2 bg-destructive text-white text-xs font-bold uppercase tracking-wider hover:bg-destructive/90 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'DELETING...' : 'DELETE'}
            </button>
          </div>
        </div>
      )}
      
      {expanded && task.status === 'pending' && !showDeleteConfirm && (
        <div className="border-t border-border p-3 bg-card">
          {!showFailForm ? (
            <div className="flex gap-2">
              <button
                onClick={handleComplete}
                disabled={isSubmitting}
                className="flex-1 py-2 bg-[#00ff88] text-black text-xs font-bold uppercase tracking-wider hover:bg-[#00ff88]/90 transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'MARKING...' : 'COMPLETE'}
              </button>
              <button
                onClick={() => setShowFailForm(true)}
                className="flex-1 py-2 bg-destructive text-white text-xs font-bold uppercase tracking-wider hover:bg-destructive/90 transition-colors"
              >
                FAILED
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-1">
                  Why did you fail? (min 80 chars)
                </span>
                <textarea
                  value={failReason}
                  onChange={(e) => setFailReason(e.target.value)}
                  className="w-full h-24 bg-secondary border border-border p-2 text-xs resize-none focus:outline-none focus:border-destructive"
                  placeholder="Be honest. What happened?"
                />
                <span className={cn(
                  "text-[10px] mt-0.5 block",
                  failReason.length < 80 ? "text-destructive" : "text-muted-foreground"
                )}>
                  {failReason.length}/80
                </span>
              </label>
              
              {error && (
                <p className="text-destructive text-xs">{error}</p>
              )}
              
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowFailForm(false)
                    setFailReason('')
                    setError('')
                  }}
                  className="flex-1 py-2 bg-secondary text-xs font-bold uppercase tracking-wider hover:bg-secondary/80 transition-colors"
                >
                  CANCEL
                </button>
                <button
                  onClick={handleFail}
                  disabled={isSubmitting || failReason.length < 80}
                  className="flex-1 py-2 bg-destructive text-white text-xs font-bold uppercase tracking-wider hover:bg-destructive/90 transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'SUBMITTING...' : 'CONFIRM'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      
      {task.status === 'failed' && task.penalty_reason && (
        <div className="border-t border-border p-3 bg-destructive/5">
          <p className="text-[10px] uppercase tracking-wider text-destructive mb-0.5">Failure Reason:</p>
          <p className="text-xs text-muted-foreground">{task.penalty_reason}</p>
        </div>
      )}
    </div>
  )
}
