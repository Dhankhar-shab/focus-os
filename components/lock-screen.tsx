'use client'

import useSWR, { mutate } from 'swr'
import { Task, Progress } from '@/lib/types'
import { ProgressBar } from './progress-bar'
import { TaskItem } from './task-item'
import { TimeDisplay } from './time-display'
import Link from 'next/link'

const fetcher = (url: string) => fetch(url).then(res => res.json())

export function LockScreen() {
  const { data: tasks, error: tasksError } = useSWR<Task[]>('/api/tasks/today', fetcher, {
    refreshInterval: 5000
  })
  const { data: progress, error: progressError } = useSWR<Progress>('/api/progress/today', fetcher, {
    refreshInterval: 5000
  })
  const { data: planningWindow } = useSWR<{ open: boolean }>('/api/planning-window', fetcher, {
    refreshInterval: 60000
  })
  
  const handleComplete = async (id: string) => {
    await fetch(`/api/tasks/${id}/complete`, { method: 'PATCH' })
    mutate('/api/tasks/today')
    mutate('/api/progress/today')
  }
  
  const handleFail = async (id: string, reason: string) => {
    await fetch(`/api/tasks/${id}/fail`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason })
    })
    mutate('/api/tasks/today')
    mutate('/api/progress/today')
  }
  
  if (tasksError || progressError) {
    return (
      <div className="min-h-screen pegboard-bg flex items-center justify-center">
        <p className="text-destructive">SYSTEM ERROR: Failed to load data</p>
      </div>
    )
  }
  
  const isUnlocked = (progress?.percent ?? 0) >= 70
  const isComplete = (progress?.percent ?? 0) === 100
  
  return (
    <div className="min-h-screen pegboard-bg">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-xs tracking-[0.3em] text-muted-foreground mb-1">
            FOCUS OS v1.0
          </h1>
          <div className="h-[1px] bg-border" />
        </div>
        
        {/* Time Display */}
        <TimeDisplay />
        
        {/* Completion State */}
        {isComplete && (
          <div className="mb-8 p-6 border border-[#00ff88] bg-[#00ff88]/5 text-center">
            <p className="text-[#00ff88] text-2xl font-bold tracking-wider">
              ALL TASKS COMPLETE
            </p>
            <p className="text-muted-foreground text-sm mt-2">
              Day logged. Well done.
            </p>
          </div>
        )}
        
        {/* Progress Bar */}
        <div className="mb-8">
          <ProgressBar 
            percent={progress?.percent ?? 0}
            total={progress?.total ?? 0}
            completed={progress?.completed ?? 0}
          />
        </div>
        
        {/* Unlock Link */}
        {isUnlocked && !isComplete && (
          <div className="mb-8">
            <Link 
              href="/library"
              className="block w-full py-4 border border-[#00ff88] text-[#00ff88] text-center font-bold uppercase tracking-wider hover:bg-[#00ff88]/10 transition-colors"
            >
              → OPEN STUDY LIBRARY
            </Link>
          </div>
        )}
        
        {/* Planning Window Link */}
        {planningWindow?.open && (
          <div className="mb-8">
            <Link 
              href="/plan"
              className="block w-full py-4 border border-[#ffaa00] text-[#ffaa00] text-center font-bold uppercase tracking-wider hover:bg-[#ffaa00]/10 transition-colors"
            >
              → PLANNING WINDOW OPEN (9 PM - 11 PM)
            </Link>
          </div>
        )}
        
        {/* Task List */}
        <div className="mb-4">
          <h2 className="text-xs tracking-[0.2em] text-muted-foreground mb-4">
            TODAY&apos;S OBJECTIVES
          </h2>
        </div>
        
        <div className="space-y-2">
          {!tasks ? (
            <div className="p-8 text-center text-muted-foreground">
              LOADING...
            </div>
          ) : tasks.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-border">
              <p className="text-muted-foreground mb-2">NO TASKS FOR TODAY</p>
              <p className="text-xs text-muted-foreground">
                Use the planning window (9 PM - 11 PM) to add tasks for tomorrow
              </p>
            </div>
          ) : (
            tasks.map(task => (
              <TaskItem 
                key={task.id} 
                task={task}
                onComplete={handleComplete}
                onFail={handleFail}
              />
            ))
          )}
        </div>
        
        {/* Lock indicator */}
        {!isUnlocked && tasks && tasks.length > 0 && (
          <div className="mt-8 p-4 border border-destructive bg-destructive/5 text-center">
            <p className="text-destructive text-sm font-bold tracking-wider">
              SYSTEM LOCKED
            </p>
            <p className="text-muted-foreground text-xs mt-1">
              Complete at least 70% of tasks to unlock study library
            </p>
          </div>
        )}
        
        {/* Footer */}
        <div className="mt-12 pt-4 border-t border-border">
          <p className="text-xs text-muted-foreground text-center tracking-wider">
            NO SHORTCUTS. NO EXCUSES. ONLY RESULTS.
          </p>
        </div>
      </div>
    </div>
  )
}
