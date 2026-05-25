'use client'

interface ProgressBarProps {
  percent: number
  total: number
  completed: number
}

export function ProgressBar({ percent, total, completed }: ProgressBarProps) {
  const segments = 40
  const filledSegments = Math.round((percent / 100) * segments)
  
  const getSegmentColor = (index: number) => {
    const position = index / segments
    if (position < 0.4) return 'bg-destructive'
    if (position < 0.7) return 'bg-warning'
    return 'bg-accent'
  }
  
  const getStatusColor = () => {
    if (percent >= 100) return 'text-accent'
    if (percent >= 70) return 'text-warning'
    return 'text-destructive'
  }
  
  const getStatusText = () => {
    if (percent >= 100) return 'COMPLETE'
    if (percent >= 70) return 'UNLOCKED'
    return 'IN PROGRESS'
  }
  
  return (
    <div className="w-full space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">
          Daily Progress
        </span>
        <span className="font-mono text-[11px] text-muted-foreground font-medium">
          {completed}/{total}
        </span>
      </div>
      
      <div className="flex gap-[2px] h-5 w-full bg-secondary/30 p-1 rounded-sm">
        {Array.from({ length: segments }).map((_, index) => (
          <div
            key={index}
            className={`flex-1 rounded-sm transition-all duration-300 ${
              index < filledSegments ? getSegmentColor(index) : 'bg-muted opacity-20'
            }`}
            style={{
              opacity: index < filledSegments ? 1 : 0.15,
            }}
          />
        ))}
      </div>
      
      <div className="flex items-end justify-between gap-3">
        <div>
          <span className={`text-3xl font-bold font-mono ${getStatusColor()}`}>
            {percent}%
          </span>
        </div>
        <span className={`text-[10px] uppercase tracking-wider font-semibold pb-1 ${
          percent >= 70 ? 'text-accent' : 'text-muted-foreground'
        }`}>
          {getStatusText()}
        </span>
      </div>
    </div>
  )
}
