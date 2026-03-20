'use client'

import { useState, useEffect, useCallback } from 'react'
import { Play, Pause, RotateCcw, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PomodoroTimerProps {
  onSessionComplete?: (minutes: number, subject?: string) => void
}

type TimerMode = 'work' | 'break' | 'longBreak'

interface TimerSettings {
  work: number
  break: number
  longBreak: number
}

const DEFAULT_SETTINGS: TimerSettings = {
  work: 25,
  break: 5,
  longBreak: 15
}

const MODE_CONFIG: Record<TimerMode, { label: string; color: string; key: keyof TimerSettings }> = {
  work: { label: 'Focus', color: '#ff6b6b', key: 'work' },
  break: { label: 'Break', color: 'var(--success)', key: 'break' },
  longBreak: { label: 'Long Break', color: 'var(--primary)', key: 'longBreak' }
}

export function PomodoroTimer({ onSessionComplete }: PomodoroTimerProps) {
  const [mode, setMode] = useState<TimerMode>('work')
  const [settings, setSettings] = useState<TimerSettings>(DEFAULT_SETTINGS)
  const [timeLeft, setTimeLeft] = useState(DEFAULT_SETTINGS.work * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [sessions, setSessions] = useState(0)
  const [showSettings, setShowSettings] = useState(false)
  const [tempSettings, setTempSettings] = useState<TimerSettings>(DEFAULT_SETTINGS)
  
  const currentConfig = MODE_CONFIG[mode]
  const currentDuration = settings[currentConfig.key] * 60
  
  useEffect(() => {
    const saved = localStorage.getItem('pomodoro-settings')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setSettings(parsed)
        setTempSettings(parsed)
        setTimeLeft(parsed.work * 60)
      } catch { /* use defaults */ }
    }
  }, [])
  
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
      onSessionComplete?.(settings.work)
      
      if (newSessions % 4 === 0) {
        setMode('longBreak')
        setTimeLeft(settings.longBreak * 60)
      } else {
        setMode('break')
        setTimeLeft(settings.break * 60)
      }
    } else {
      setMode('work')
      setTimeLeft(settings.work * 60)
    }
    
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('Focus Timer', {
          body: mode === 'work' ? 'Time for a break!' : 'Ready to focus?',
        })
      }
    }
  }, [mode, sessions, onSessionComplete, settings])
  
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null
    
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1)
      }, 1000)
    } else if (timeLeft === 0 && isRunning) {
      handleComplete()
    }
    
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isRunning, timeLeft, handleComplete])
  
  const toggleTimer = () => setIsRunning(!isRunning)
  
  const resetTimer = () => {
    setIsRunning(false)
    setTimeLeft(settings[currentConfig.key] * 60)
  }
  
  const switchMode = (newMode: TimerMode) => {
    setIsRunning(false)
    setMode(newMode)
    setTimeLeft(settings[MODE_CONFIG[newMode].key] * 60)
  }
  
  const handleSaveSettings = () => {
    setSettings(tempSettings)
    localStorage.setItem('pomodoro-settings', JSON.stringify(tempSettings))
    setTimeLeft(tempSettings[currentConfig.key] * 60)
    setShowSettings(false)
    setIsRunning(false)
  }
  
  const handleCancelSettings = () => {
    setTempSettings(settings)
    setShowSettings(false)
  }
  
  const progress = ((currentDuration - timeLeft) / currentDuration) * 100
  
  if (showSettings) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-foreground">Timer Settings</span>
        </div>
        
        <div className="space-y-3">
          {[
            { key: 'work', label: 'Focus Duration', color: MODE_CONFIG.work.color },
            { key: 'break', label: 'Break Duration', color: MODE_CONFIG.break.color },
            { key: 'longBreak', label: 'Long Break', color: MODE_CONFIG.longBreak.color }
          ].map(({ key, label, color }) => (
            <div key={key} className="flex items-center justify-between">
              <label className="text-xs text-muted-foreground">{label}</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={tempSettings[key as keyof TimerSettings]}
                  onChange={(e) => setTempSettings(prev => ({ 
                    ...prev, 
                    [key]: Math.max(1, parseInt(e.target.value) || 1) 
                  }))}
                  className="w-16 px-3 py-2 bg-secondary border border-border rounded-xl text-center text-sm font-medium focus:border-primary focus:ring-2 focus:ring-primary/20 transition-apple"
                  style={{ borderColor: `color-mix(in srgb, ${color} 30%, var(--border))` }}
                />
                <span className="text-xs text-muted-foreground">min</span>
              </div>
            </div>
          ))}
        </div>
        
        <div className="flex gap-2 pt-2">
          <button
            onClick={handleCancelSettings}
            className="flex-1 py-2.5 rounded-xl bg-secondary text-sm font-medium hover:bg-secondary/80 transition-apple-fast press-effect"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveSettings}
            className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-apple-fast press-effect"
          >
            Save
          </button>
        </div>
      </div>
    )
  }
  
  return (
    <div className="space-y-4">
      {/* Mode Selector */}
      <div className="flex gap-1 p-1 bg-secondary/50 rounded-2xl">
        {(Object.keys(MODE_CONFIG) as TimerMode[]).map(m => (
          <button
            key={m}
            onClick={() => switchMode(m)}
            className={cn(
              "flex-1 py-2 rounded-xl text-xs font-medium transition-apple press-effect",
              mode === m 
                ? "text-white shadow-sm" 
                : "text-muted-foreground hover:text-foreground"
            )}
            style={mode === m ? { backgroundColor: MODE_CONFIG[m].color } : undefined}
          >
            {MODE_CONFIG[m].label}
          </button>
        ))}
      </div>
      
      {/* Timer Display */}
      <div className="text-center py-6">
        <div 
          className="text-5xl font-bold tracking-tighter mb-2 transition-apple font-mono"
          style={{ color: currentConfig.color }}
        >
          {formatTime(timeLeft)}
        </div>
        <div className="text-xs text-muted-foreground">
          {settings[currentConfig.key]} minute {currentConfig.label.toLowerCase()}
        </div>
      </div>
      
      {/* Circular Progress */}
      <div className="relative mx-auto w-full max-w-[200px] aspect-square">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          {/* Background circle */}
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="var(--secondary)"
            strokeWidth="6"
          />
          {/* Progress circle */}
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke={currentConfig.color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${2 * Math.PI * 45}`}
            strokeDashoffset={`${2 * Math.PI * 45 * (1 - progress / 100)}`}
            className="transition-all duration-1000 ease-linear"
            style={{
              filter: `drop-shadow(0 0 8px ${currentConfig.color}40)`
            }}
          />
        </svg>
        
        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-muted-foreground mb-1">{Math.round(progress)}%</span>
          <span className="text-lg font-semibold" style={{ color: currentConfig.color }}>
            {sessions}
          </span>
          <span className="text-[10px] text-muted-foreground">sessions</span>
        </div>
      </div>
      
      {/* Controls */}
      <div className="flex gap-2">
        <button
          onClick={toggleTimer}
          className={cn(
            "flex-1 py-3.5 rounded-2xl text-sm font-semibold transition-apple press-effect flex items-center justify-center gap-2",
            isRunning 
              ? "bg-secondary text-foreground hover:bg-secondary/80" 
              : "text-white hover:opacity-90"
          )}
          style={!isRunning ? { backgroundColor: currentConfig.color } : undefined}
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4" />
              Pause
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              Start
            </>
          )}
        </button>
        <button
          onClick={resetTimer}
          className="p-3.5 rounded-2xl bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground transition-apple-fast press-effect"
          title="Reset"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          onClick={() => setShowSettings(true)}
          className="p-3.5 rounded-2xl bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground transition-apple-fast press-effect"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
