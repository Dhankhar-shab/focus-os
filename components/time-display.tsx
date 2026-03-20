'use client'

import { useState, useEffect } from 'react'

export function TimeDisplay() {
  const [time, setTime] = useState<Date | null>(null)
  
  useEffect(() => {
    setTime(new Date())
    const interval = setInterval(() => {
      setTime(new Date())
    }, 1000)
    
    return () => clearInterval(interval)
  }, [])
  
  if (!time) {
    return (
      <div className="text-center animate-pulse">
        <div className="h-4 w-48 bg-secondary rounded-lg mx-auto mb-3" />
        <div className="h-14 w-48 bg-secondary rounded-2xl mx-auto" />
      </div>
    )
  }
  
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }
  
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  const getGreeting = () => {
    const hour = time.getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  }
  
  return (
    <div className="text-center">
      <p className="text-muted-foreground text-xs font-medium mb-2">
        {getGreeting()}
      </p>
      <p className="text-5xl font-bold tracking-tight mb-2 tabular-nums transition-apple">
        {formatTime(time)}
      </p>
      <p className="text-sm text-muted-foreground">
        {formatDate(time)}
      </p>
    </div>
  )
}
