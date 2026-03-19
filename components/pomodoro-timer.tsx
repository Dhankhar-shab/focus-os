'use client'

import { useState, useEffect, useCallback } from 'react'
import { Play, Pause, RotateCcw } from 'lucide-react'

interface PomodoroTimerProps {
  onSessionComplete?: (minutes: number, subject?: string) => void
}

type TimerMode = 'work' | 'break' | 'longBreak'

const MODES: Record<TimerMode, { duration: number; label: string; color: string }> = {
  work: { duration: 25 * 60, label: 'FOCUS', color: '#ff6b6b' },
  break: { duration: 5 * 60, label: 'BREAK', color: '#00ff88' },
  longBreak: { duration: 15 * 60, label: 'LONG', color: '#60a5fa' }
}

export function PomodoroTimer({ onSessionComplete }: PomodoroTimerProps) {
  const [mode, setMode] = useState<TimerMode>('work')
  const [timeLeft, setTimeLeft] = useState(MODES.work.duration)
  const [isRunning, setIsRunning] = useState(false)
  const [sessions, setSessions] = useState(0)
  
  const currentMode = MODES[mode]
  
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }
  
  const handleComplete = useCallback(() => {
    setIsRunning(false)
    
    if (mode === 'work') {
      const newSessions = sessions + 1
      setSessions(newSessions)
      onSessionComplete?.(25)
      
      if (newSessions % 4 === 0) {
        setMode('longBreak')
        setTimeLeft(MODES.longBreak.duration)
      } else {
        setMode('break')
        setTimeLeft(MODES.break.duration)
      }
    } else {
      setMode('work')
      setTimeLeft(MODES.work.duration)
    }
    
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('Pomodoro', {
          body: mode === 'work' ? 'Break time!' : 'Back to work!',
        })
      }
    }
  }, [mode, sessions, onSessionComplete])
  
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null
    
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1)
      }, 1000)
    } else if (timeLeft === 0) {
      handleComplete()
    }
    
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isRunning, timeLeft, handleComplete])
  
  const toggleTimer = () => setIsRunning(!isRunning)
  
  const resetTimer = () => {
    setIsRunning(false)
    setTimeLeft(currentMode.duration)
  }
  
  const switchMode = (newMode: TimerMode) => {
    setIsRunning(false)
    setMode(newMode)
    setTimeLeft(MODES[newMode].duration)
  }
  
  const progress = ((currentMode.duration - timeLeft) / currentMode.duration) * 100
  
  return (
    <div className="space-y-3">
      {/* Mode Selector */}
      <div className="flex gap-0.5">
        {(Object.keys(MODES) as TimerMode[]).map(m => (
          <button
            key={m}
            onClick={() => switchMode(m)}
            className={`flex-1 py-1 text-[9px] tracking-wider uppercase transition-colors ${
              mode === m 
                ? 'text-background' 
                : 'bg-secondary/30 text-muted-foreground hover:bg-secondary/50'
            }`}
            style={mode === m ? { backgroundColor: MODES[m].color } : undefined}
          >
            {MODES[m].label}
          </button>
        ))}
      </div>
      
      {/* Timer Display */}
      <div className="text-center py-2">
        <div 
          className="text-3xl font-bold tracking-wider mb-1"
          style={{ color: currentMode.color }}
        >
          {formatTime(timeLeft)}
        </div>
        <div className="text-[9px] text-muted-foreground tracking-wider uppercase">
          {currentMode.label} MODE
        </div>
      </div>
      
      {/* Progress Bar */}
      <div className="h-0.5 bg-secondary overflow-hidden">
        <div 
          className="h-full transition-all duration-1000"
          style={{ width: `${progress}%`, backgroundColor: currentMode.color }}
        />
      </div>
      
      {/* Controls */}
      <div className="flex gap-1.5">
        <button
          onClick={toggleTimer}
          className={`flex-1 py-2 text-xs font-bold tracking-wider transition-colors flex items-center justify-center gap-1.5 ${
            isRunning 
              ? 'bg-secondary text-foreground hover:bg-secondary/80' 
              : 'text-background hover:opacity-90'
          }`}
          style={!isRunning ? { backgroundColor: currentMode.color } : undefined}
        >
          {isRunning ? (
            <>
              <Pause className="w-3 h-3" />
              PAUSE
            </>
          ) : (
            <>
              <Play className="w-3 h-3" />
              START
            </>
          )}
        </button>
        <button
          onClick={resetTimer}
          className="px-3 py-2 bg-secondary/50 text-muted-foreground hover:bg-secondary transition-colors"
          title="Reset"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      </div>
      
      {/* Session Count */}
      <div className="text-center text-[10px] text-muted-foreground">
        <span className="text-foreground font-bold">{sessions}</span> sessions today
      </div>
    </div>
  )
}
