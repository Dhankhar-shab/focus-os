'use client'

import { useState, useCallback } from 'react'
import useSWR, { mutate } from 'swr'
import { Task, Progress } from '@/lib/types'
import { ProgressBar } from './progress-bar'
import { TaskItem } from './task-item'
import { TimeDisplay } from './time-display'
import { MindmapModule } from './mindmap-module'
import { InfiniteCanvas } from './infinite-canvas'
import { PomodoroTimer } from './pomodoro-timer'
import { QuickTaskForm } from './quick-task-form'
import { WorkloadPanel } from './workload-panel'
import { StudyStats } from './study-stats'
import Link from 'next/link'
import { Clock, Target, ListTodo, Timer, BarChart3, Book, Link2, Zap } from 'lucide-react'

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
  
  const [showAddTask, setShowAddTask] = useState(false)
  const [pomodoroSessions, setPomodoroSessions] = useState(0)
  const [totalMinutes, setTotalMinutes] = useState(0)
  
  const handleComplete = async (id: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}/complete`, { method: 'PATCH' })
      if (!res.ok) {
        throw new Error('Failed to complete task')
      }
      await Promise.all([
        mutate('/api/tasks/today'),
        mutate('/api/progress/today'),
        mutate('/api/tasks/workload')
      ])
    } catch (err) {
      console.error('[v0] Complete task error:', err)
    }
  }
  
  const handleFail = async (id: string, reason: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}/fail`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      })
      if (!res.ok) {
        throw new Error('Failed to fail task')
      }
      await Promise.all([
        mutate('/api/tasks/today'),
        mutate('/api/progress/today'),
        mutate('/api/tasks/workload')
      ])
    } catch (err) {
      console.error('[v0] Fail task error:', err)
    }
  }
  
  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        throw new Error('Failed to delete task')
      }
      await Promise.all([
        mutate('/api/tasks/today'),
        mutate('/api/progress/today'),
        mutate('/api/tasks/workload')
      ])
    } catch (err) {
      console.error('[v0] Delete task error:', err)
    }
  }
  
  const handlePomodoroComplete = useCallback((minutes: number) => {
    setPomodoroSessions(prev => prev + 1)
    setTotalMinutes(prev => prev + minutes)
  }, [])
  
  if (tasksError || progressError) {
    return (
      <div className="min-h-screen pegboard-bg flex items-center justify-center">
        <p className="text-destructive">SYSTEM ERROR: Failed to load data</p>
      </div>
    )
  }
  
  const isComplete = (progress?.percent ?? 0) === 100
  
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Header Bar */}
      <div className="fixed top-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border px-4 py-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Zap className="w-4 h-4 text-[#00ff88]" />
            <h1 className="text-[10px] tracking-[0.3em] text-muted-foreground uppercase">
              Focus OS
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] tracking-wider text-muted-foreground">
              {progress?.completed ?? 0}/{progress?.total ?? 0} DONE
            </span>
            {planningWindow?.open && (
              <Link 
                href="/plan"
                className="text-[10px] tracking-wider text-[#ffaa00] hover:text-[#ffaa00]/80 transition-colors uppercase"
              >
                [PLANNING]
              </Link>
            )}
            <Link 
              href="/library"
              className="text-[10px] tracking-wider text-[#00ff88] hover:text-[#00ff88]/80 transition-colors uppercase"
            >
              [LIBRARY]
            </Link>
          </div>
        </div>
      </div>

      {/* Infinite Canvas with Mindmap Modules */}
      <div className="w-full h-screen pt-10 pb-8">
        <InfiniteCanvas>
          {/* Clock Module */}
          <MindmapModule
            id="clock"
            title="System Time"
            icon={<Clock className="w-3 h-3" />}
            defaultPosition={{ x: 60, y: 60 }}
            accentColor="#00ff88"
            className="w-72"
          >
            <TimeDisplay />
            
            {isComplete && (
              <div className="mt-3 p-3 border border-[#00ff88] bg-[#00ff88]/5 text-center">
                <p className="text-[#00ff88] text-sm font-bold tracking-wider">
                  ALL COMPLETE
                </p>
                <p className="text-muted-foreground text-[10px] mt-0.5">
                  Well done.
                </p>
              </div>
            )}
          </MindmapModule>

          {/* Progress Module */}
          <MindmapModule
            id="progress"
            title="Progress"
            icon={<Target className="w-3 h-3" />}
            defaultPosition={{ x: 60, y: 280 }}
            accentColor="#00ff88"
            className="w-80"
          >
            <ProgressBar 
              percent={progress?.percent ?? 0}
              total={progress?.total ?? 0}
              completed={progress?.completed ?? 0}
            />
          </MindmapModule>

          {/* Task List Module */}
          <MindmapModule
            id="tasks"
            title="Today's Tasks"
            icon={<ListTodo className="w-3 h-3" />}
            defaultPosition={{ x: 380, y: 60 }}
            accentColor="#ffffff"
            className="w-[400px]"
          >
            {/* Add Task Button */}
            <div className="mb-3">
              {showAddTask ? (
                <QuickTaskForm onClose={() => setShowAddTask(false)} />
              ) : (
                <button
                  onClick={() => setShowAddTask(true)}
                  className="w-full py-2 border border-dashed border-border text-muted-foreground text-[10px] tracking-wider hover:border-foreground hover:text-foreground transition-colors"
                >
                  + ADD TASK
                </button>
              )}
            </div>
            
            <div className="max-h-[400px] overflow-y-auto space-y-1.5 pr-1">
              {!tasks ? (
                <div className="p-6 text-center text-muted-foreground text-xs">
                  LOADING...
                </div>
              ) : tasks.length === 0 ? (
                <div className="p-6 text-center border border-dashed border-border">
                  <p className="text-muted-foreground text-xs mb-1">NO TASKS</p>
                  <p className="text-[10px] text-muted-foreground">
                    Add your first task above
                  </p>
                </div>
              ) : (
                tasks.map(task => (
                  <TaskItem 
                    key={task.id} 
                    task={task}
                    onComplete={handleComplete}
                    onFail={handleFail}
                    onDelete={handleDelete}
                  />
                ))
              )}
            </div>
          </MindmapModule>

          {/* Pomodoro Timer Module */}
          <MindmapModule
            id="pomodoro"
            title="Pomodoro"
            icon={<Timer className="w-3 h-3" />}
            defaultPosition={{ x: 820, y: 60 }}
            accentColor="#ff6b6b"
            className="w-64"
          >
            <PomodoroTimer onSessionComplete={handlePomodoroComplete} />
          </MindmapModule>

          {/* Workload Panel Module */}
          <MindmapModule
            id="workload"
            title="Workload"
            icon={<BarChart3 className="w-3 h-3" />}
            defaultPosition={{ x: 820, y: 340 }}
            accentColor="#ffaa00"
            className="w-64"
          >
            <WorkloadPanel />
          </MindmapModule>

          {/* Study Stats Module */}
          <MindmapModule
            id="stats"
            title="Stats"
            icon={<BarChart3 className="w-3 h-3" />}
            defaultPosition={{ x: 60, y: 450 }}
            accentColor="#a78bfa"
            className="w-80"
          >
            <StudyStats sessions={pomodoroSessions} totalMinutes={totalMinutes} />
          </MindmapModule>

          {/* Quick Links Module */}
          <MindmapModule
            id="links"
            title="Quick Access"
            icon={<Link2 className="w-3 h-3" />}
            defaultPosition={{ x: 380, y: 520 }}
            accentColor="#60a5fa"
            className="w-72"
          >
            <div className="space-y-2">
              {planningWindow?.open && (
                <Link 
                  href="/plan"
                  className="block w-full py-2 border border-[#ffaa00] text-[#ffaa00] text-center text-[10px] font-bold uppercase tracking-wider hover:bg-[#ffaa00]/10 transition-colors"
                >
                  PLAN TOMORROW
                </Link>
              )}
              <Link 
                href="/library"
                className="flex items-center justify-center gap-2 w-full py-2 border border-[#00ff88] text-[#00ff88] text-center text-[10px] font-bold uppercase tracking-wider hover:bg-[#00ff88]/10 transition-colors"
              >
                <Book className="w-3 h-3" />
                STUDY LIBRARY
              </Link>
            </div>
          </MindmapModule>
        </InfiniteCanvas>
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-sm border-t border-border px-4 py-1.5">
        <p className="text-[9px] text-muted-foreground text-center tracking-[0.2em] uppercase">
          No shortcuts. No excuses. Only results.
        </p>
      </div>
    </div>
  )
}
