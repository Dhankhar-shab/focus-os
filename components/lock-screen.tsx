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
import { Clock, Target, ListTodo, Timer, BarChart3, Book, Link2, Sparkles, Plus } from 'lucide-react'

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
        <div className="text-center animate-fade-in">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-destructive/10 flex items-center justify-center">
            <span className="text-destructive text-xl">!</span>
          </div>
          <p className="text-foreground font-medium mb-1">Connection Error</p>
          <p className="text-muted-foreground text-sm">Unable to load your data</p>
        </div>
      </div>
    )
  }
  
  const isComplete = (progress?.percent ?? 0) === 100
  
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Header Bar - Glass Effect */}
      <header className="fixed top-0 left-0 right-0 z-[70] glass border-b border-border/50 px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-foreground tracking-tight">
                Focus
              </h1>
              <p className="text-[10px] text-muted-foreground">
                {progress?.completed ?? 0} of {progress?.total ?? 0} completed
              </p>
            </div>
          </div>
          <nav className="flex items-center gap-2">
            {planningWindow?.open && (
              <Link 
                href="/plan"
                className="px-4 py-2 rounded-full text-xs font-medium bg-warning/10 text-warning hover:bg-warning/20 transition-apple-fast press-effect"
              >
                Plan Tomorrow
              </Link>
            )}
            <Link 
              href="/library"
              className="px-4 py-2 rounded-full text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-apple-fast press-effect"
            >
              Library
            </Link>
          </nav>
        </div>
      </header>

      {/* Infinite Canvas */}
      <main className="w-full h-screen pt-14 pb-12">
        <InfiniteCanvas>
          {/* Clock Module - Center Top */}
          <MindmapModule
            id="clock"
            title="Time"
            icon={<Clock className="w-3.5 h-3.5" />}
            defaultPosition={{ x: -160, y: -220 }}
            defaultSize={{ width: 320, height: 180 }}
            accentColor="var(--primary)"
            minWidth={280}
            minHeight={140}
          >
            <TimeDisplay />
            {isComplete && (
              <div className="mt-4 p-4 rounded-2xl bg-success/10 border border-success/20 text-center animate-spring-in">
                <p className="text-success text-base font-semibold">All Tasks Complete</p>
                <p className="text-muted-foreground text-xs mt-1">Great work today!</p>
              </div>
            )}
          </MindmapModule>

          {/* Progress Module - Left */}
          <MindmapModule
            id="progress"
            title="Progress"
            icon={<Target className="w-3.5 h-3.5" />}
            defaultPosition={{ x: -520, y: -20 }}
            defaultSize={{ width: 340, height: 200 }}
            accentColor="var(--success)"
            minWidth={300}
            minHeight={160}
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
            title="Today"
            icon={<ListTodo className="w-3.5 h-3.5" />}
            defaultPosition={{ x: -160, y: -20 }}
            defaultSize={{ width: 380, height: 440 }}
            accentColor="var(--foreground)"
            minWidth={320}
            minHeight={240}
          >
            {/* Add Task Button */}
            <div className="mb-4">
              {showAddTask ? (
                <div className="animate-spring-in">
                  <QuickTaskForm onClose={() => setShowAddTask(false)} />
                </div>
              ) : (
                <button
                  onClick={() => setShowAddTask(true)}
                  className="w-full py-3 rounded-2xl border-2 border-dashed border-border text-muted-foreground text-sm font-medium hover:border-primary hover:text-primary hover:bg-primary/5 transition-apple flex items-center justify-center gap-2 press-effect"
                >
                  <Plus className="w-4 h-4" />
                  Add Task
                </button>
              )}
            </div>
            
            <div className="space-y-2 stagger-children">
              {!tasks ? (
                <div className="py-12 text-center">
                  <div className="w-8 h-8 mx-auto mb-3 rounded-full bg-muted animate-pulse" />
                  <p className="text-muted-foreground text-sm">Loading tasks...</p>
                </div>
              ) : tasks.length === 0 ? (
                <div className="py-12 text-center animate-fade-in">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-3xl bg-muted/50 flex items-center justify-center">
                    <ListTodo className="w-7 h-7 text-muted-foreground" />
                  </div>
                  <p className="text-foreground font-medium mb-1">No tasks yet</p>
                  <p className="text-muted-foreground text-sm">Add your first task to get started</p>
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
            title="Focus Timer"
            icon={<Timer className="w-3.5 h-3.5" />}
            defaultPosition={{ x: 240, y: -220 }}
            defaultSize={{ width: 300, height: 320 }}
            accentColor="#ff6b6b"
            minWidth={260}
            minHeight={280}
          >
            <PomodoroTimer onSessionComplete={handlePomodoroComplete} />
          </MindmapModule>

          {/* Workload Panel Module - Right */}
          <MindmapModule
            id="workload"
            title="Workload"
            icon={<BarChart3 className="w-3.5 h-3.5" />}
            defaultPosition={{ x: 240, y: 120 }}
            defaultSize={{ width: 300, height: 220 }}
            accentColor="var(--warning)"
            minWidth={260}
            minHeight={180}
          >
            <WorkloadPanel />
          </MindmapModule>

          {/* Study Stats Module - Left Bottom */}
          <MindmapModule
            id="stats"
            title="Session Stats"
            icon={<BarChart3 className="w-3.5 h-3.5" />}
            defaultPosition={{ x: -520, y: 200 }}
            defaultSize={{ width: 340, height: 200 }}
            accentColor="#a78bfa"
            minWidth={300}
            minHeight={160}
          >
            <StudyStats sessions={pomodoroSessions} totalMinutes={totalMinutes} />
          </MindmapModule>

          {/* Quick Links Module - Right Bottom */}
          <MindmapModule
            id="links"
            title="Quick Access"
            icon={<Link2 className="w-3.5 h-3.5" />}
            defaultPosition={{ x: 240, y: 360 }}
            defaultSize={{ width: 300, height: 180 }}
            accentColor="var(--primary)"
            minWidth={260}
            minHeight={140}
          >
            <div className="space-y-3">
              {planningWindow?.open && (
                <Link 
                  href="/plan"
                  className="block w-full py-3.5 rounded-2xl bg-warning/10 text-warning text-center text-sm font-semibold hover:bg-warning/20 transition-apple press-effect"
                >
                  Plan Tomorrow
                </Link>
              )}
              <Link 
                href="/library"
                className="flex items-center justify-center gap-2.5 w-full py-3.5 rounded-2xl bg-primary/10 text-primary text-center text-sm font-semibold hover:bg-primary/20 transition-apple press-effect"
              >
                <Book className="w-4 h-4" />
                Study Library
              </Link>
            </div>
          </MindmapModule>
        </InfiniteCanvas>
      </main>

      {/* Footer - Glass Effect */}
      <footer className="fixed bottom-0 left-0 right-0 z-[70] glass border-t border-border/50 px-6 py-2.5">
        <p className="text-xs text-muted-foreground text-center font-medium">
          Stay focused. Make progress. Achieve greatness.
        </p>
      </footer>
    </div>
  )
}
