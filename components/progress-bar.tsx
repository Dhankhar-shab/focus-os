'use client'

interface ProgressBarProps {
  percent: number
  total: number
  completed: number
}

export function ProgressBar({ percent, total, completed }: ProgressBarProps) {
  const getProgressColor = () => {
    if (percent >= 100) return 'var(--success)'
    if (percent >= 70) return 'var(--warning)'
    return 'var(--primary)'
  }

  const getStatusText = () => {
    if (percent >= 100) return 'Complete'
    if (percent >= 70) return 'Almost there'
    if (percent >= 50) return 'Halfway'
    if (percent > 0) return 'In progress'
    return 'Not started'
  }
  
  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-medium text-muted-foreground">
          Daily Progress
        </span>
        <span className="text-xs font-mono text-muted-foreground bg-muted/50 px-2 py-1 rounded-lg">
          {completed}/{total}
        </span>
      </div>
      
      {/* Progress Bar */}
      <div className="relative h-3 bg-secondary rounded-full overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all duration-700 ease-out"
          style={{
            width: `${Math.min(percent, 100)}%`,
            backgroundColor: getProgressColor(),
            boxShadow: percent > 0 ? `0 0 20px ${getProgressColor()}40` : 'none'
          }}
        />
        {/* Shimmer effect on active progress */}
        {percent > 0 && percent < 100 && (
          <div
            className="absolute inset-y-0 left-0 rounded-full animate-shimmer"
            style={{ width: `${Math.min(percent, 100)}%` }}
          />
        )}
      </div>
      
      {/* Stats */}
      <div className="flex items-end justify-between mt-4">
        <div>
          <div 
            className="text-4xl font-bold tracking-tight transition-apple"
            style={{ color: getProgressColor() }}
          >
            {percent}%
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {getStatusText()}
          </div>
        </div>
        
        {/* Mini Progress Dots */}
        <div className="flex gap-1">
          {Array.from({ length: total || 5 }).map((_, i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full transition-apple"
              style={{
                backgroundColor: i < completed ? getProgressColor() : 'var(--secondary)',
                opacity: i < completed ? 1 : 0.5
              }}
            />
          ))}
        </div>
      </div>
      
      {/* Achievement Badge */}
      {percent >= 70 && (
        <div 
          className="mt-4 px-4 py-3 rounded-2xl text-center animate-spring-in"
          style={{ 
            backgroundColor: `color-mix(in srgb, ${getProgressColor()} 10%, transparent)`,
            border: `1px solid color-mix(in srgb, ${getProgressColor()} 20%, transparent)`
          }}
        >
          <span 
            className="text-xs font-semibold"
            style={{ color: getProgressColor() }}
          >
            {percent >= 100 ? 'All tasks completed!' : 'Library unlocked!'}
          </span>
        </div>
      )}
    </div>
  )
}
