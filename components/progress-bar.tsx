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
    if (position < 0.4) return '#ff6b6b'
    if (position < 0.7) return '#ffaa00'
    return '#00ff88'
  }
  
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
          Daily Progress
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">
          {completed}/{total}
        </span>
      </div>
      
      <div className="flex gap-[1px] h-4 w-full bg-secondary/30 p-0.5">
        {Array.from({ length: segments }).map((_, index) => (
          <div
            key={index}
            className="flex-1 transition-opacity duration-300"
            style={{
              backgroundColor: index < filledSegments ? getSegmentColor(index) : '#1a1a1a',
              opacity: index < filledSegments ? 1 : 0.2
            }}
          />
        ))}
      </div>
      
      <div className="flex items-center justify-between mt-1.5">
        <span 
          className="text-2xl font-bold font-mono"
          style={{ 
            color: percent >= 100 ? '#00ff88' : percent >= 70 ? '#ffaa00' : '#ff6b6b' 
          }}
        >
          {percent}%
        </span>
        <span className={`text-[9px] uppercase tracking-wider ${percent >= 70 ? 'text-[#00ff88]' : 'text-muted-foreground'}`}>
          {percent >= 100 ? 'COMPLETE' : percent >= 70 ? 'UNLOCKED' : 'IN PROGRESS'}
        </span>
      </div>
    </div>
  )
}
