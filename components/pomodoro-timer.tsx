'use client'

import { useState, useEffect, useCallback } from 'react'
import { Play, Pause, RotateCcw, Settings } from 'lucide-react'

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
  work: { label: 'FOCUS', color: '#ff6b6b', key: 'work' },
  break: { label: 'BREAK', color: '#00ff88', key: 'break' },
  longBreak: { label: 'LONG', color: '#60a5fa', key: 'longBreak' }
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
  
  // Load saved settings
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
        new Notification('Pomodoro', {
          body: mode === 'work' ? 'Break time!' : 'Back to work!',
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
      <div className="space-y-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] tracking-wider text-muted-foreground uppercase">Timer Settings</span>
        </div>
        
        {/* Settings Inputs */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider">Focus (min)</label>
            <input
              type="number"
              min={1}
              max={120}
              value={tempSettings.work}
              onChange={(e) => setTempSettings(prev => ({ ...prev, work: Math.max(1, parseInt(e.target.value) || 1) }))}
              className="w-16 px-2 py-1 bg-secondary/50 border border-border text-center text-sm focus:outline-none focus:border-[#ff6b6b]"
            />
          </div>
          <div className="flex items-center justify-between">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider">Break (min)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={tempSettings.break}
              onChange={(e) => setTempSettings(prev => ({ ...prev, break: Math.max(1, parseInt(e.target.value) || 1) }))}
              className="w-16 px-2 py-1 bg-secondary/50 border border-border text-center text-sm focus:outline-none focus:border-[#00ff88]"
            />
          </div>
          <div className="flex items-center justify-between">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider">Long Break (min)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={tempSettings.longBreak}
              onChange={(e) => setTempSettings(prev => ({ ...prev, longBreak: Math.max(1, parseInt(e.target.value) || 1) }))}
              className="w-16 px-2 py-1 bg-secondary/50 border border-border text-center text-sm focus:outline-none focus:border-[#60a5fa]"
            />
          </div>
        </div>
        
        {/* Settings Actions */}
        <div className="flex gap-1.5 pt-2">
          <button
            onClick={handleSaveSettings}
            className="flex-1 py-2 bg-[#00ff88] text-background text-[10px] font-bold tracking-wider hover:opacity-90 transition-opacity"
          >
            SAVE
          </button>
          <button
            onClick={handleCancelSettings}
            className="flex-1 py-2 bg-secondary text-foreground text-[10px] font-bold tracking-wider hover:bg-secondary/80 transition-colors"
          >
            CANCEL
          </button>
        </div>
      </div>
    )
  }
  
  return (
    <div className="space-y-3">
      {/* Mode Selector */}
      <div className="flex gap-0.5">
        {(Object.keys(MODE_CONFIG) as TimerMode[]).map(m => (
          <button
            key={m}
            onClick={() => switchMode(m)}
            className={`flex-1 py-1 text-[9px] tracking-wider uppercase transition-colors ${
              mode === m 
                ? 'text-background' 
                : 'bg-secondary/30 text-muted-foreground hover:bg-secondary/50'
            }`}
            style={mode === m ? { backgroundColor: MODE_CONFIG[m].color } : undefined}
          >
            {MODE_CONFIG[m].label}
          </button>
        ))}
      </div>
      
      {/* Timer Display */}
      <div className="text-center py-2">
        <div 
          className="text-3xl font-bold tracking-wider mb-1"
          style={{ color: currentConfig.color }}
        >
          {formatTime(timeLeft)}
        </div>
        <div className="text-[9px] text-muted-foreground tracking-wider uppercase">
          {currentConfig.label} ({settings[currentConfig.key]} MIN)
        </div>
      </div>
      
      {/* Progress Bar */}
      <div className="h-0.5 bg-secondary overflow-hidden">
        <div 
          className="h-full transition-all duration-1000"
          style={{ width: `${progress}%`, backgroundColor: currentConfig.color }}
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
          style={!isRunning ? { backgroundColor: currentConfig.color } : undefined}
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
        <button
          onClick={() => setShowSettings(true)}
          className="px-3 py-2 bg-secondary/50 text-muted-foreground hover:bg-secondary transition-colors"
          title="Settings"
        >
          <Settings className="w-3 h-3" />
        </button>
      </div>
      
      {/* Session Count */}
      <div className="text-center text-[10px] text-muted-foreground">
        <span className="text-foreground font-bold">{sessions}</span> sessions today
      </div>
    </div>
  )
}
