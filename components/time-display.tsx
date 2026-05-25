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
      <div className="text-center space-y-2">
        <div className="h-4 w-48 bg-secondary/50 animate-pulse mx-auto rounded-sm" />
        <div className="h-12 w-40 bg-secondary/50 animate-pulse mx-auto rounded-sm" />
      </div>
    )
  }
  
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).toUpperCase()
  }
  
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }
  
  return (
    <div className="text-center space-y-2">
      <p className="text-muted-foreground text-xs tracking-widest font-medium">
        {formatDate(time)}
      </p>
      <p className="text-5xl font-mono font-bold tracking-widest text-foreground tabular-nums">
        {formatTime(time)}
      </p>
    </div>
  )
}
