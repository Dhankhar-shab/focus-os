'use client'

interface ProgressBarProps {
  percent: number
  total: number
  completed: number
}

export function ProgressBar({ percent, total, completed }: ProgressBarProps) {
  const segments = 50
  const filledSegments = Math.round((percent / 100) * segments)
  
  const getSegmentColor = (index: number) => {
    const position = index / segments
    if (position < 0.4) return '#ff2d2d' // Red
    if (position < 0.7) return '#ffaa00' // Amber/Yellow
    return '#00ff88' // Green
  }
  
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">
          Progress
        </span>
        <span className="font-mono text-sm">
          {completed}/{total} TASKS
        </span>
      </div>
      
      <div className="flex gap-[2px] h-6 w-full bg-secondary/50 p-1">
        {Array.from({ length: segments }).map((_, index) => (
          <div
            key={index}
            className="flex-1 transition-opacity duration-300"
            style={{
              backgroundColor: index < filledSegments ? getSegmentColor(index) : '#1a1a1a',
              opacity: index < filledSegments ? 1 : 0.3
            }}
          />
        ))}
      </div>
      
      <div className="flex items-center justify-between mt-2">
        <span 
          className="text-3xl font-bold font-mono"
          style={{ 
            color: percent >= 100 ? '#00ff88' : percent >= 70 ? '#ffaa00' : '#ff2d2d' 
          }}
        >
          {percent}%
        </span>
        <span className="text-xs text-muted-foreground">
          {percent >= 70 ? 'UNLOCKED' : 'LOCKED'}
        </span>
      </div>
    </div>
  )
}
