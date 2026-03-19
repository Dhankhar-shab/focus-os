'use client'

import { useState, useEffect, useCallback } from 'react'

interface PomodoroTimerProps {
  onSessionComplete?: (minutes: number, subject: string) => void
}

type TimerMode = 'work' | 'break' | 'longBreak'

const MODES: Record<TimerMode, { duration: number; label: string; color: string }> = {
  work: { duration: 25 * 60, label: 'FOCUS', color: '#ff4444' },
  break: { duration: 5 * 60, label: 'SHORT BREAK', color: '#00ff88' },
  longBreak: { duration: 15 * 60, label: 'LONG BREAK', color: '#00aaff' }
}

export function PomodoroTimer({ onSessionComplete }: PomodoroTimerProps) {
  const [mode, setMode] = useState<TimerMode>('work')
  const [timeLeft, setTimeLeft] = useState(MODES.work.duration)
  const [isRunning, setIsRunning] = useState(false)
  const [sessions, setSessions] = useState(0)
  const [subject, setSubject] = useState('General')
  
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
      onSessionComplete?.(25, subject)
      
      // Every 4 sessions, take a long break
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
    
    // Play notification sound
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('Pomodoro Timer', {
          body: mode === 'work' ? 'Time for a break!' : 'Back to work!',
          icon: '/favicon.ico'
        })
      }
    }
  }, [mode, sessions, subject, onSessionComplete])
  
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
  
  const toggleTimer = () => {
    setIsRunning(!isRunning)
  }
  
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
    <div className="space-y-4">
      {/* Mode Selector */}
      <div className="flex gap-1">
        {(Object.keys(MODES) as TimerMode[]).map(m => (
          <button
            key={m}
            onClick={() => switchMode(m)}
            className={`flex-1 py-1 text-[10px] tracking-wider uppercase transition-colors ${
              mode === m 
                ? 'bg-foreground text-background' 
                : 'bg-secondary/50 text-muted-foreground hover:bg-secondary'
            }`}
          >
            {MODES[m].label}
          </button>
        ))}
      </div>
      
      {/* Timer Display */}
      <div className="text-center py-4">
        <div 
          className="text-4xl font-bold tracking-wider mb-2"
          style={{ color: currentMode.color }}
        >
          {formatTime(timeLeft)}
        </div>
        <div className="text-xs text-muted-foreground tracking-wider">
          {currentMode.label}
        </div>
      </div>
      
      {/* Progress Bar */}
      <div className="h-1 bg-secondary overflow-hidden">
        <div 
          className="h-full transition-all duration-1000"
          style={{ 
            width: `${progress}%`,
            backgroundColor: currentMode.color 
          }}
        />
      </div>
      
      {/* Subject Selector */}
      <select
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        disabled={isRunning}
        className="w-full bg-secondary/30 border border-border py-2 px-3 text-xs tracking-wider appearance-none cursor-pointer disabled:opacity-50"
      >
        <option value="Physics">PHYSICS</option>
        <option value="Chemistry">CHEMISTRY</option>
        <option value="Maths">MATHS</option>
        <option value="Biology">BIOLOGY</option>
        <option value="General">GENERAL</option>
      </select>
      
      {/* Controls */}
      <div className="flex gap-2">
        <button
          onClick={toggleTimer}
          className={`flex-1 py-3 text-sm font-bold tracking-wider transition-colors ${
            isRunning 
              ? 'bg-secondary text-foreground hover:bg-secondary/80' 
              : 'bg-foreground text-background hover:opacity-90'
          }`}
        >
          {isRunning ? 'PAUSE' : 'START'}
        </button>
        <button
          onClick={resetTimer}
          className="px-4 py-3 bg-secondary/50 text-muted-foreground hover:bg-secondary transition-colors"
        >
          RESET
        </button>
      </div>
      
      {/* Session Count */}
      <div className="text-center text-xs text-muted-foreground">
        Sessions today: <span className="text-foreground font-bold">{sessions}</span>
      </div>
    </div>
  )
}
