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
    <div className="space-y-3">
      {/* Quote */}
      <div className="p-2 border border-border bg-secondary/10 text-center">
        <p className="text-[10px] text-muted-foreground italic leading-relaxed">
          &ldquo;{quote}&rdquo;
        </p>
      </div>
      
      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-1.5">
        <div className="p-2 border border-border text-center">
          <Flame className="w-4 h-4 mx-auto mb-1 text-[#ff6b6b]" />
          <div className="text-lg font-bold text-[#ff6b6b]">{streakDays}</div>
          <div className="text-[8px] text-muted-foreground tracking-wider uppercase">
            Streak
          </div>
        </div>
        
        <div className="p-2 border border-border text-center">
          <Zap className="w-4 h-4 mx-auto mb-1 text-[#00ff88]" />
          <div className="text-lg font-bold text-foreground">{sessions}</div>
          <div className="text-[8px] text-muted-foreground tracking-wider uppercase">
            Sessions
          </div>
        </div>
        
        <div className="p-2 border border-border text-center">
          <Clock className="w-4 h-4 mx-auto mb-1 text-[#ffaa00]" />
          <div className="text-lg font-bold text-[#ffaa00]">{formatMinutes(totalMinutes)}</div>
          <div className="text-[8px] text-muted-foreground tracking-wider uppercase">
            Focus
          </div>
        </div>
      </div>
      
      {/* Progress toward goal */}
      <div className="space-y-1">
        <div className="flex justify-between text-[9px] text-muted-foreground">
          <span>Daily Goal: 6h</span>
          <span>{goalProgress}%</span>
        </div>
        <div className="h-1.5 bg-secondary overflow-hidden">
          <div 
            className="h-full bg-[#00ff88] transition-all duration-500"
            style={{ width: `${goalProgress}%` }}
          />
        </div>
      </div>
    </div>
  )
}
