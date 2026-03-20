'use client'

import { useState, useEffect } from 'react'
import { Flame, Clock, Zap } from 'lucide-react'

const MOTIVATIONAL_QUOTES = [
  "Discipline is choosing between what you want now and what you want most.",
  "The pain of discipline is nothing like the pain of disappointment.",
  "Success is the sum of small efforts repeated day in and day out.",
  "Hard work beats talent when talent doesn't work hard.",
  "Today's pain is tomorrow's power.",
  "Excellence is not a skill, it's an attitude.",
  "Your only limit is your mind."
]

interface StudyStatsProps {
  sessions?: number
  totalMinutes?: number
}

export function StudyStats({ sessions = 0, totalMinutes = 0 }: StudyStatsProps) {
  const [quote, setQuote] = useState('')
  const [streakDays, setStreakDays] = useState(0)
  
  useEffect(() => {
    setQuote(MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)])
    
    const savedStreak = localStorage.getItem('focus-os-streak')
    const lastActive = localStorage.getItem('focus-os-last-active')
    const today = new Date().toISOString().split('T')[0]
    
    if (lastActive === today && savedStreak) {
      setStreakDays(parseInt(savedStreak))
    } else if (lastActive) {
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      const yesterdayStr = yesterday.toISOString().split('T')[0]
      
      if (lastActive === yesterdayStr && savedStreak) {
        const newStreak = parseInt(savedStreak) + 1
        setStreakDays(newStreak)
        localStorage.setItem('focus-os-streak', newStreak.toString())
        localStorage.setItem('focus-os-last-active', today)
      } else {
        setStreakDays(1)
        localStorage.setItem('focus-os-streak', '1')
        localStorage.setItem('focus-os-last-active', today)
      }
    } else {
      setStreakDays(1)
      localStorage.setItem('focus-os-streak', '1')
      localStorage.setItem('focus-os-last-active', today)
    }
  }, [])
  
  const formatMinutes = (mins: number) => {
    if (mins < 60) return `${mins}m`
    const hours = Math.floor(mins / 60)
    const remaining = mins % 60
    return remaining > 0 ? `${hours}h ${remaining}m` : `${hours}h`
  }
  
  const goalProgress = Math.min(100, Math.round((totalMinutes / 360) * 100))
  
  return (
    <div className="space-y-4">
      {/* Quote */}
      <div className="p-4 rounded-2xl bg-muted/30 text-center">
        <p className="text-xs text-muted-foreground italic leading-relaxed">
          &ldquo;{quote}&rdquo;
        </p>
      </div>
      
      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 rounded-2xl bg-[#ff6b6b]/10 text-center animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <div className="w-8 h-8 rounded-xl bg-[#ff6b6b]/20 flex items-center justify-center mx-auto mb-2">
            <Flame className="w-4 h-4 text-[#ff6b6b]" />
          </div>
          <div className="text-xl font-bold text-foreground">{streakDays}</div>
          <div className="text-[10px] text-muted-foreground font-medium">
            Day Streak
          </div>
        </div>
        
        <div className="p-3 rounded-2xl bg-success/10 text-center animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <div className="w-8 h-8 rounded-xl bg-success/20 flex items-center justify-center mx-auto mb-2">
            <Zap className="w-4 h-4 text-success" />
          </div>
          <div className="text-xl font-bold text-foreground">{sessions}</div>
          <div className="text-[10px] text-muted-foreground font-medium">
            Sessions
          </div>
        </div>
        
        <div className="p-3 rounded-2xl bg-warning/10 text-center animate-fade-in" style={{ animationDelay: '0.3s' }}>
          <div className="w-8 h-8 rounded-xl bg-warning/20 flex items-center justify-center mx-auto mb-2">
            <Clock className="w-4 h-4 text-warning" />
          </div>
          <div className="text-xl font-bold text-foreground">{formatMinutes(totalMinutes)}</div>
          <div className="text-[10px] text-muted-foreground font-medium">
            Focus Time
          </div>
        </div>
      </div>
      
      {/* Progress toward goal */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Daily Goal: 6 hours</span>
          <span className="font-medium text-foreground">{goalProgress}%</span>
        </div>
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary rounded-full transition-all duration-700 ease-out"
            style={{ 
              width: `${goalProgress}%`,
              boxShadow: goalProgress > 0 ? '0 0 12px var(--primary)' : 'none'
            }}
          />
        </div>
      </div>
    </div>
  )
}
