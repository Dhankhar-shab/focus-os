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
      if (!res.ok) throw new Error('Failed to complete task')
      await Promise.all([
        mutate('/api/tasks/today'),
        mutate('/api/progress/today'),
        mutate('/api/tasks/workload')
      ])
    } catch (err) {
      console.error('Complete task error:', err)
    }
  }
  
  const handleFail = async (id: string, reason: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}/fail`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      })
      if (!res.ok) throw new Error('Failed to fail task')
      await Promise.all([
        mutate('/api/tasks/today'),
        mutate('/api/progress/today'),
        mutate('/api/tasks/workload')
      ])
    } catch (err) {
      console.error('Fail task error:', err)
    }
  }
  
  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete task')
      await Promise.all([
        mutate('/api/tasks/today'),
        mutate('/api/progress/today'),
        mutate('/api/tasks/workload')
      ])
    } catch (err) {
      console.error('Delete task error:', err)
    }
  }
  
  const handlePomodoroComplete = useCallback((minutes: number) => {
    setPomodoroSessions(prev => prev + 1)
    setTotalMinutes(prev => prev + minutes)
  }, [])
  
  if (tasksError || progressError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-destructive text-sm">SYSTEM ERROR: Failed to load data</p>
      </div>
    )
  }
  
  const isComplete = (progress?.percent ?? 0) === 100
  
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Header Bar */}
      <header className="fixed top-0 left-0 right-0 z-[70] glass px-6 py-4 border-b border-border/50">
        <div className="max-w-full mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Zap className="w-5 h-5 text-accent" />
            <h1 className="text-sm tracking-widest text-foreground font-semibold uppercase">
              Focus OS
            </h1>
          </div>
          <nav className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="text-xs tracking-widest text-muted-foreground font-medium font-mono">
                {progress?.completed ?? 0}/{progress?.total ?? 0}
              </span>
              <span className="text-xs text-muted-foreground">COMPLETE</span>
            </div>
            {planningWindow?.open && (
              <Link 
                href="/plan"
                className="text-xs tracking-widest text-warning hover:text-warning/80 transition-colors duration-200 uppercase font-semibold"
              >
                PLAN TOMORROW
              </Link>
            )}
            <Link 
              href="/library"
              className="text-xs tracking-widest text-accent hover:text-accent/80 transition-colors duration-200 uppercase font-semibold"
            >
              LIBRARY
            </Link>
          </nav>
        </div>
      </header>

      {/* Infinite Canvas */}
      <main className="w-full h-screen pt-10 pb-8">
        <InfiniteCanvas>
          {/* Clock Module - Center Top */}
          <MindmapModule
            id="clock"
            title="System Time"
            icon={<Clock className="w-4 h-4" />}
            defaultPosition={{ x: -140, y: -200 }}
            defaultSize={{ width: 280, height: 160 }}
            accentColor="#10b981"
            minWidth={240}
            minHeight={120}
          >
            <TimeDisplay />
            {isComplete && (
              <div className="p-3 border border-accent/30 bg-accent/5 text-center rounded-md space-y-1.5 slide-up">
                <p className="text-accent text-sm font-bold tracking-widest uppercase">COMPLETE</p>
                <p className="text-muted-foreground text-xs">Outstanding work today.</p>
              </div>
            )}
          </MindmapModule>

          {/* Progress Module - Left */}
          <MindmapModule
            id="progress"
            title="Daily Progress"
            icon={<Target className="w-4 h-4" />}
            defaultPosition={{ x: -460, y: 0 }}
            defaultSize={{ width: 300, height: 180 }}
            accentColor="#10b981"
            minWidth={260}
            minHeight={140}
          >
            <ProgressBar 
              percent={progress?.percent ?? 0}
              total={progress?.total ?? 0}
              completed={progress?.completed ?? 0}
            />
          </MindmapModule>

          {/* Task List Module - Center */}
          <MindmapModule
            id="tasks"
            title="Today's Tasks"
            icon={<ListTodo className="w-4 h-4" />}
            defaultPosition={{ x: -180, y: 0 }}
            defaultSize={{ width: 360, height: 400 }}
            accentColor="#f8f7f5"
            minWidth={280}
            minHeight={200}
          >
            {/* Add Task Button */}
            <div className="mb-1">
              {showAddTask ? (
                <QuickTaskForm onClose={() => setShowAddTask(false)} />
              ) : (
                <button
                  onClick={() => setShowAddTask(true)}
                  className="w-full py-2.5 border border-dashed border-border/50 text-muted-foreground hover:text-foreground hover:border-border text-xs font-semibold tracking-wider uppercase transition-colors duration-200 rounded-md"
                >
                  + Add Task
                </button>
              )}
            </div>
            
            <div className="space-y-2">
              {!tasks ? (
                <div className="p-6 text-center text-muted-foreground text-xs font-medium">LOADING...</div>
              ) : tasks.length === 0 ? (
                <div className="p-6 text-center border border-dashed border-border/50 rounded-md space-y-1">
                  <p className="text-muted-foreground text-xs font-medium">NO TASKS</p>
                  <p className="text-xs text-muted-foreground">Add your first task above</p>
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

          {/* Pomodoro Timer Module - Right Top */}
          <MindmapModule
            id="pomodoro"
            title="Pomodoro Timer"
            icon={<Timer className="w-4 h-4" />}
            defaultPosition={{ x: 200, y: -200 }}
            defaultSize={{ width: 260, height: 280 }}
            accentColor="#ef4444"
            minWidth={220}
            minHeight={240}
          >
            <PomodoroTimer onSessionComplete={handlePomodoroComplete} />
          </MindmapModule>

          {/* Workload Panel Module - Right */}
          <MindmapModule
            id="workload"
            title="Workload"
            icon={<BarChart3 className="w-4 h-4" />}
            defaultPosition={{ x: 200, y: 100 }}
            defaultSize={{ width: 260, height: 200 }}
            accentColor="#f59e0b"
            minWidth={220}
            minHeight={160}
          >
            <WorkloadPanel />
          </MindmapModule>

          {/* Study Stats Module - Left Bottom */}
          <MindmapModule
            id="stats"
            title="Session Stats"
            icon={<BarChart3 className="w-4 h-4" />}
            defaultPosition={{ x: -460, y: 200 }}
            defaultSize={{ width: 300, height: 180 }}
            accentColor="#a78bfa"
            minWidth={260}
            minHeight={140}
          >
            <StudyStats sessions={pomodoroSessions} totalMinutes={totalMinutes} />
          </MindmapModule>

          {/* Quick Links Module - Right Bottom */}
          <MindmapModule
            id="links"
            title="Quick Access"
            icon={<Link2 className="w-4 h-4" />}
            defaultPosition={{ x: 200, y: 320 }}
            defaultSize={{ width: 260, height: 160 }}
            accentColor="#60a5fa"
            minWidth={220}
            minHeight={120}
          >
            <div className="space-y-2.5">
              {planningWindow?.open && (
                <Link 
                  href="/plan"
                  className="block w-full py-2.5 px-3 border border-warning/30 bg-warning/5 text-warning text-center text-xs font-semibold uppercase tracking-wider hover:bg-warning/10 transition-colors duration-200 rounded-md"
                >
                  PLAN TOMORROW
                </Link>
              )}
              <Link 
                href="/library"
                className="flex items-center justify-center gap-2 w-full py-2.5 px-3 border border-accent/30 bg-accent/5 text-accent text-center text-xs font-semibold uppercase tracking-wider hover:bg-accent/10 transition-colors duration-200 rounded-md"
              >
                <Book className="w-3.5 h-3.5" />
                STUDY LIBRARY
              </Link>
            </div>
          </MindmapModule>
        </InfiniteCanvas>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 z-[70] glass border-t border-border/50 px-6 py-3">
        <p className="text-[11px] text-muted-foreground text-center tracking-wider uppercase font-medium">
          No shortcuts. No excuses. Only results.
        </p>
      </footer>
    </div>
  )
}
