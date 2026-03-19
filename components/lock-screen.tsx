'use client'

import { useState, useRef, useCallback } from 'react'
import useSWR, { mutate } from 'swr'
import { Task, Progress } from '@/lib/types'
import { ProgressBar } from './progress-bar'
import { TaskItem } from './task-item'
import { TimeDisplay } from './time-display'
import { DraggableModule } from './draggable-module'
import { AlignGuides, calculateSnapGuides } from './align-guides'
import { PomodoroTimer } from './pomodoro-timer'
import { QuickTaskForm } from './quick-task-form'
import { WorkloadPanel } from './workload-panel'
import { StudyStats } from './study-stats'
import Link from 'next/link'

const fetcher = (url: string) => fetch(url).then(res => res.json())

interface ModuleRect {
  id: string
  rect: DOMRect
}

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
  const [draggingModule, setDraggingModule] = useState<ModuleRect | null>(null)
  const [moduleRects, setModuleRects] = useState<ModuleRect[]>([])
  const [guides, setGuides] = useState<{ horizontal: number[]; vertical: number[] }>({ horizontal: [], vertical: [] })
  const [snapPosition, setSnapPosition] = useState<{ x: number | null; y: number | null }>({ x: null, y: null })
  const [pomodoroSessions, setPomodoroSessions] = useState(0)
  const [totalMinutes, setTotalMinutes] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  
  const handleComplete = async (id: string) => {
    await fetch(`/api/tasks/${id}/complete`, { method: 'PATCH' })
    mutate('/api/tasks/today')
    mutate('/api/progress/today')
    mutate('/api/tasks/workload')
  }
  
  const handleFail = async (id: string, reason: string) => {
    await fetch(`/api/tasks/${id}/fail`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason })
    })
    mutate('/api/tasks/today')
    mutate('/api/progress/today')
    mutate('/api/tasks/workload')
  }
  
  const handlePomodoroComplete = useCallback((minutes: number) => {
    setPomodoroSessions(prev => prev + 1)
    setTotalMinutes(prev => prev + minutes)
  }, [])
  
  // Drag handlers for alignment
  const handleDragStart = useCallback((id: string, rect: DOMRect) => {
    setDraggingModule({ id, rect })
    
    // Collect all module rects
    if (containerRef.current) {
      const modules = containerRef.current.querySelectorAll('[data-module-id]')
      const rects: ModuleRect[] = []
      modules.forEach((m) => {
        const moduleId = m.getAttribute('data-module-id')
        if (moduleId) {
          rects.push({ id: moduleId, rect: m.getBoundingClientRect() })
        }
      })
      setModuleRects(rects)
    }
  }, [])
  
  const handleDrag = useCallback((id: string, rect: DOMRect) => {
    const updated = { id, rect }
    setDraggingModule(updated)
    
    const result = calculateSnapGuides(updated, moduleRects, 12)
    setGuides({ horizontal: result.horizontal, vertical: result.vertical })
    setSnapPosition({ x: result.snapX, y: result.snapY })
  }, [moduleRects])
  
  const handleDragEnd = useCallback(() => {
    setDraggingModule(null)
    setGuides({ horizontal: [], vertical: [] })
    setSnapPosition({ x: null, y: null })
  }, [])
  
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
    <div className="min-h-screen pegboard-bg relative overflow-hidden">
      {/* Header Bar */}
      <div className="fixed top-0 left-0 right-0 z-40 bg-background/90 backdrop-blur-sm border-b border-border px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <h1 className="text-xs tracking-[0.3em] text-muted-foreground">
            FOCUS OS v1.0
          </h1>
          <div className="flex items-center gap-4">
            {planningWindow?.open && (
              <Link 
                href="/plan"
                className="text-[10px] tracking-wider text-[#ffaa00] hover:text-[#ffaa00]/80 transition-colors uppercase"
              >
                [PLANNING OPEN]
              </Link>
            )}
            {isUnlocked && !isComplete && (
              <Link 
                href="/library"
                className="text-[10px] tracking-wider text-[#00ff88] hover:text-[#00ff88]/80 transition-colors uppercase"
              >
                [LIBRARY UNLOCKED]
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Draggable Modules Container */}
      <div ref={containerRef} className="relative w-full h-screen pt-12">
        {/* Alignment Guides */}
        <AlignGuides 
          guides={guides} 
          containerRect={containerRef.current?.getBoundingClientRect() ?? null} 
        />
        
        {/* Clock Module */}
        <DraggableModule
          id="clock"
          title="SYSTEM CLOCK"
          defaultPosition={{ x: 40, y: 80 }}
          className="w-80"
          onDragStart={handleDragStart}
          onDrag={handleDrag}
          onDragEnd={handleDragEnd}
          snapPosition={draggingModule?.id === 'clock' ? snapPosition : undefined}
        >
          <TimeDisplay />
          
          {/* Completion State */}
          {isComplete && (
            <div className="mt-4 p-4 border border-[#00ff88] bg-[#00ff88]/5 text-center">
              <p className="text-[#00ff88] text-lg font-bold tracking-wider">
                ALL TASKS COMPLETE
              </p>
              <p className="text-muted-foreground text-xs mt-1">
                Day logged. Well done.
              </p>
            </div>
          )}
          
          {/* Lock indicator */}
          {!isUnlocked && tasks && tasks.length > 0 && (
            <div className="mt-4 p-3 border border-destructive bg-destructive/5 text-center">
              <p className="text-destructive text-xs font-bold tracking-wider">
                SYSTEM LOCKED
              </p>
              <p className="text-muted-foreground text-[10px] mt-1">
                Complete 70% to unlock library
              </p>
            </div>
          )}
        </DraggableModule>

        {/* Progress Module */}
        <DraggableModule
          id="progress"
          title="PROGRESS TRACKER"
          defaultPosition={{ x: 40, y: 340 }}
          className="w-96"
          onDragStart={handleDragStart}
          onDrag={handleDrag}
          onDragEnd={handleDragEnd}
          snapPosition={draggingModule?.id === 'progress' ? snapPosition : undefined}
        >
          <ProgressBar 
            percent={progress?.percent ?? 0}
            total={progress?.total ?? 0}
            completed={progress?.completed ?? 0}
          />
        </DraggableModule>

        {/* Task List Module */}
        <DraggableModule
          id="tasks"
          title="TODAY'S OBJECTIVES"
          defaultPosition={{ x: 460, y: 80 }}
          className="w-[480px] max-h-[calc(100vh-140px)] overflow-hidden flex flex-col"
          onDragStart={handleDragStart}
          onDrag={handleDrag}
          onDragEnd={handleDragEnd}
          snapPosition={draggingModule?.id === 'tasks' ? snapPosition : undefined}
        >
          {/* Add Task Button */}
          <div className="mb-3">
            {showAddTask ? (
              <QuickTaskForm onClose={() => setShowAddTask(false)} />
            ) : (
              <button
                onClick={() => setShowAddTask(true)}
                className="w-full py-2 border border-dashed border-border text-muted-foreground text-xs tracking-wider hover:border-foreground hover:text-foreground transition-colors"
              >
                + ADD TASK
              </button>
            )}
          </div>
          
          <div className="overflow-y-auto max-h-[calc(100vh-280px)] space-y-2 pr-1">
            {!tasks ? (
              <div className="p-8 text-center text-muted-foreground">
                LOADING...
              </div>
            ) : tasks.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-border">
                <p className="text-muted-foreground mb-2">NO TASKS FOR TODAY</p>
                <p className="text-xs text-muted-foreground">
                  Click &quot;+ ADD TASK&quot; above to create one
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
        </DraggableModule>

        {/* Pomodoro Timer Module */}
        <DraggableModule
          id="pomodoro"
          title="POMODORO TIMER"
          defaultPosition={{ x: 970, y: 80 }}
          className="w-72"
          onDragStart={handleDragStart}
          onDrag={handleDrag}
          onDragEnd={handleDragEnd}
          snapPosition={draggingModule?.id === 'pomodoro' ? snapPosition : undefined}
        >
          <PomodoroTimer onSessionComplete={handlePomodoroComplete} />
        </DraggableModule>

        {/* Workload Panel Module */}
        <DraggableModule
          id="workload"
          title="WORKLOAD"
          defaultPosition={{ x: 970, y: 420 }}
          className="w-72"
          onDragStart={handleDragStart}
          onDrag={handleDrag}
          onDragEnd={handleDragEnd}
          snapPosition={draggingModule?.id === 'workload' ? snapPosition : undefined}
        >
          <WorkloadPanel />
        </DraggableModule>

        {/* Study Stats Module */}
        <DraggableModule
          id="stats"
          title="STUDY STATS"
          defaultPosition={{ x: 40, y: 520 }}
          className="w-96"
          onDragStart={handleDragStart}
          onDrag={handleDrag}
          onDragEnd={handleDragEnd}
          snapPosition={draggingModule?.id === 'stats' ? snapPosition : undefined}
        >
          <StudyStats sessions={pomodoroSessions} totalMinutes={totalMinutes} />
        </DraggableModule>

        {/* Quick Links Module */}
        <DraggableModule
          id="links"
          title="QUICK ACCESS"
          defaultPosition={{ x: 460, y: 520 }}
          className="w-80"
          onDragStart={handleDragStart}
          onDrag={handleDrag}
          onDragEnd={handleDragEnd}
          snapPosition={draggingModule?.id === 'links' ? snapPosition : undefined}
        >
          <div className="space-y-2">
            {planningWindow?.open && (
              <Link 
                href="/plan"
                className="block w-full py-3 border border-[#ffaa00] text-[#ffaa00] text-center text-sm font-bold uppercase tracking-wider hover:bg-[#ffaa00]/10 transition-colors"
              >
                OPEN PLANNING
              </Link>
            )}
            {isUnlocked && (
              <Link 
                href="/library"
                className="block w-full py-3 border border-[#00ff88] text-[#00ff88] text-center text-sm font-bold uppercase tracking-wider hover:bg-[#00ff88]/10 transition-colors"
              >
                STUDY LIBRARY
              </Link>
            )}
            {!planningWindow?.open && !isUnlocked && (
              <div className="p-4 text-center border border-dashed border-border">
                <p className="text-muted-foreground text-xs">
                  NO ACTIONS AVAILABLE
                </p>
              </div>
            )}
          </div>
        </DraggableModule>
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-background/90 backdrop-blur-sm border-t border-border px-4 py-2">
        <p className="text-[10px] text-muted-foreground text-center tracking-[0.2em]">
          NO SHORTCUTS. NO EXCUSES. ONLY RESULTS.
        </p>
      </div>
    </div>
  )
}
