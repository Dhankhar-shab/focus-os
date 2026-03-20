'use client'

import { useState } from 'react'
import { Task } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Trash2, Check, X, ChevronRight } from 'lucide-react'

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
  
  const handleComplete = async () => {
    setIsSubmitting(true)
    try {
      await onComplete(task.id)
    } catch (err) {
      console.error('Task completion error:', err)
    } finally {
      setIsSubmitting(false)
      setExpanded(false)
    }
  }
  
  const handleFail = async () => {
    if (failReason.length < 80) {
      setError(`Please write at least ${80 - failReason.length} more characters`)
      return
    }
    
    setIsSubmitting(true)
    setError('')
    try {
      await onFail(task.id, failReason)
    } catch (err) {
      console.error('Task fail error:', err)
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
      console.error('Task delete error:', err)
    } finally {
      setIsSubmitting(false)
      setShowDeleteConfirm(false)
    }
  }
  
  return (
    <div 
      className={cn(
        "rounded-2xl border transition-apple overflow-hidden",
        task.status === 'pending' ? "bg-card/50 border-border/50 hover:border-border hover:bg-card" : "",
        task.status === 'complete' && "bg-success/5 border-success/20",
        task.status === 'failed' && "bg-destructive/5 border-destructive/20",
        task.is_penalty_task && "border-l-4 border-l-destructive"
      )}
    >
      <div className="flex items-start">
        <button
          onClick={() => task.status === 'pending' && setExpanded(!expanded)}
          className="flex-1 p-4 text-left flex items-start gap-3 transition-apple-fast"
          disabled={task.status !== 'pending'}
        >
          {/* Status Indicator */}
          <div className={cn(
            "w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center mt-0.5 transition-apple",
            task.status === 'pending' && "bg-secondary border-2 border-border",
            task.status === 'complete' && "bg-success",
            task.status === 'failed' && "bg-destructive"
          )}>
            {task.status === 'complete' && <Check className="w-3.5 h-3.5 text-white" />}
            {task.status === 'failed' && <X className="w-3.5 h-3.5 text-white" />}
          </div>
          
          <div className="flex-1 min-w-0">
            {/* Tags */}
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                {task.subject}
              </span>
              {task.is_penalty_task && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-destructive/10 text-destructive font-medium">
                  Penalty
                </span>
              )}
            </div>
            
            {/* Title */}
            <p className={cn(
              "text-sm font-medium leading-snug",
              task.status !== 'pending' && "line-through opacity-60"
            )}>
              {task.chapter}
            </p>
            
            {/* Description */}
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
              {task.exact_outcome}
            </p>
            
            {/* Time Block */}
            {task.time_block_start && task.time_block_end && (
              <p className="text-[10px] text-muted-foreground mt-2 font-mono bg-muted/50 px-2 py-1 rounded-lg inline-block">
                {task.time_block_start} - {task.time_block_end}
              </p>
            )}
          </div>
          
          {/* Expand Arrow */}
          {task.status === 'pending' && (
            <ChevronRight className={cn(
              "w-5 h-5 text-muted-foreground transition-transform duration-300",
              expanded && "rotate-90"
            )} />
          )}
        </button>
        
        {/* Delete Button */}
        {onDelete && task.status === 'pending' && (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="p-4 text-muted-foreground hover:text-destructive transition-apple-fast"
            title="Delete task"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
      
      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="border-t border-border/50 p-4 bg-destructive/5 animate-slide-down">
          <p className="text-sm text-foreground mb-3">Delete this task?</p>
          <div className="flex gap-2">
            <button
              onClick={() => setShowDeleteConfirm(false)}
              className="flex-1 py-2.5 rounded-xl bg-secondary text-sm font-medium hover:bg-secondary/80 transition-apple-fast press-effect"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={isSubmitting}
              className="flex-1 py-2.5 rounded-xl bg-destructive text-white text-sm font-medium hover:bg-destructive/90 transition-apple-fast press-effect disabled:opacity-50"
            >
              {isSubmitting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      )}
      
      {/* Action Panel */}
      {expanded && task.status === 'pending' && !showDeleteConfirm && (
        <div className="border-t border-border/50 p-4 bg-muted/30 animate-slide-down">
          {!showFailForm ? (
            <div className="flex gap-2">
              <button
                onClick={handleComplete}
                disabled={isSubmitting}
                className="flex-1 py-3 rounded-xl bg-success text-white text-sm font-semibold hover:bg-success/90 transition-apple-fast press-effect disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                {isSubmitting ? 'Completing...' : 'Complete'}
              </button>
              <button
                onClick={() => setShowFailForm(true)}
                className="flex-1 py-3 rounded-xl bg-destructive/10 text-destructive text-sm font-semibold hover:bg-destructive/20 transition-apple-fast press-effect flex items-center justify-center gap-2"
              >
                <X className="w-4 h-4" />
                Failed
              </button>
            </div>
          ) : (
            <div className="space-y-3 animate-fade-in">
              <div>
                <label className="block text-xs font-medium text-foreground mb-2">
                  What happened? (min 80 characters)
                </label>
                <textarea
                  value={failReason}
                  onChange={(e) => setFailReason(e.target.value)}
                  className="w-full h-28 bg-background border border-border rounded-xl p-3 text-sm resize-none transition-apple focus:border-primary focus:ring-4 focus:ring-primary/10"
                  placeholder="Be honest with yourself. Understanding why helps you improve..."
                />
                <div className="flex items-center justify-between mt-1.5">
                  <span className={cn(
                    "text-[10px] font-medium",
                    failReason.length < 80 ? "text-destructive" : "text-success"
                  )}>
                    {failReason.length}/80 characters
                  </span>
                  {failReason.length >= 80 && (
                    <span className="text-[10px] text-success">Ready to submit</span>
                  )}
                </div>
              </div>
              
              {error && (
                <p className="text-destructive text-xs bg-destructive/10 px-3 py-2 rounded-lg">{error}</p>
              )}
              
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowFailForm(false)
                    setFailReason('')
                    setError('')
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-secondary text-sm font-medium hover:bg-secondary/80 transition-apple-fast press-effect"
                >
                  Cancel
                </button>
                <button
                  onClick={handleFail}
                  disabled={isSubmitting || failReason.length < 80}
                  className="flex-1 py-2.5 rounded-xl bg-destructive text-white text-sm font-medium hover:bg-destructive/90 transition-apple-fast press-effect disabled:opacity-50"
                >
                  {isSubmitting ? 'Submitting...' : 'Confirm'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Failure Reason Display */}
      {task.status === 'failed' && task.penalty_reason && (
        <div className="border-t border-destructive/10 p-4 bg-destructive/5">
          <p className="text-[10px] uppercase tracking-wider text-destructive font-semibold mb-1">Reason</p>
          <p className="text-xs text-muted-foreground leading-relaxed">{task.penalty_reason}</p>
        </div>
      )}
    </div>
  )
}
