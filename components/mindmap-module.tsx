'use client'

import { useState, useRef, useEffect, useCallback, ReactNode } from 'react'
import { ChevronDown, ChevronRight, GripVertical } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Position {
  x: number
  y: number
}

interface MindmapModuleProps {
  id: string
  title: string
  icon?: ReactNode
  children: ReactNode
  defaultPosition?: Position
  defaultExpanded?: boolean
  accentColor?: string
  className?: string
}

export function MindmapModule({ 
  id, 
  title, 
  icon,
  children, 
  defaultPosition = { x: 0, y: 0 },
  defaultExpanded = true,
  accentColor = '#00ff88',
  className = ''
}: MindmapModuleProps) {
  const [position, setPosition] = useState<Position>(defaultPosition)
  const [isExpanded, setIsExpanded] = useState(defaultExpanded)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState<Position>({ x: 0, y: 0 })
  const moduleRef = useRef<HTMLDivElement>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  
  // Load saved state from localStorage
  useEffect(() => {
    const savedPosition = localStorage.getItem(`mindmap-position-${id}`)
    const savedExpanded = localStorage.getItem(`mindmap-expanded-${id}`)
    
    if (savedPosition) {
      try {
        setPosition(JSON.parse(savedPosition))
      } catch {
        // Use default position
      }
    }
    
    if (savedExpanded !== null) {
      setIsExpanded(savedExpanded === 'true')
    }
    
    setIsLoaded(true)
  }, [id])
  
  // Save state to localStorage
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(`mindmap-position-${id}`, JSON.stringify(position))
      localStorage.setItem(`mindmap-expanded-${id}`, isExpanded.toString())
    }
  }, [position, isExpanded, id, isLoaded])
  
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (moduleRef.current) {
      e.stopPropagation()
      setDragOffset({
        x: e.clientX - position.x,
        y: e.clientY - position.y
      })
      setIsDragging(true)
    }
  }, [position])
  
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (moduleRef.current && e.touches[0]) {
      e.stopPropagation()
      setDragOffset({
        x: e.touches[0].clientX - position.x,
        y: e.touches[0].clientY - position.y
      })
      setIsDragging(true)
    }
  }, [position])
  
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setPosition({
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y
        })
      }
    }
    
    const handleTouchMove = (e: TouchEvent) => {
      if (isDragging && e.touches[0]) {
        setPosition({
          x: e.touches[0].clientX - dragOffset.x,
          y: e.touches[0].clientY - dragOffset.y
        })
      }
    }
    
    const handleEnd = () => {
      setIsDragging(false)
    }
    
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleEnd)
      document.addEventListener('touchmove', handleTouchMove, { passive: false })
      document.addEventListener('touchend', handleEnd)
    }
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleEnd)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleEnd)
    }
  }, [isDragging, dragOffset])
  
  const toggleExpanded = () => {
    setIsExpanded(!isExpanded)
  }
  
  const handleReset = () => {
    setPosition(defaultPosition)
    setIsExpanded(defaultExpanded)
    localStorage.removeItem(`mindmap-position-${id}`)
    localStorage.removeItem(`mindmap-expanded-${id}`)
  }
  
  return (
    <div
      ref={moduleRef}
      data-module-id={id}
      className={cn(
        "absolute bg-background/95 border backdrop-blur-sm transition-all duration-200",
        isDragging ? 'z-50 cursor-grabbing shadow-lg' : 'z-10',
        className
      )}
      style={{
        left: position.x,
        top: position.y,
        borderColor: accentColor,
        boxShadow: isDragging ? `0 4px 20px ${accentColor}20` : 'none'
      }}
    >
      {/* Header - Drag Handle */}
      <div 
        className="flex items-center gap-2 px-3 py-2 border-b cursor-grab select-none"
        style={{ borderColor: `${accentColor}40`, backgroundColor: `${accentColor}08` }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
      >
        <GripVertical className="w-3 h-3 text-muted-foreground" />
        
        <button
          onClick={toggleExpanded}
          className="flex items-center gap-2 flex-1 text-left"
        >
          {isExpanded ? (
            <ChevronDown className="w-3 h-3" style={{ color: accentColor }} />
          ) : (
            <ChevronRight className="w-3 h-3" style={{ color: accentColor }} />
          )}
          
          {icon && (
            <span style={{ color: accentColor }}>{icon}</span>
          )}
          
          <span 
            className="text-[10px] tracking-[0.2em] uppercase font-medium"
            style={{ color: accentColor }}
          >
            {title}
          </span>
        </button>
        
        <button
          onClick={handleReset}
          className="text-[9px] text-muted-foreground hover:text-foreground transition-colors px-1 uppercase tracking-wider"
          title="Reset position"
        >
          RST
        </button>
      </div>
      
      {/* Content - Animated expand/collapse */}
      <div
        className={cn(
          "overflow-hidden transition-all duration-200",
          isExpanded ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"
        )}
      >
        <div className="p-4">
          {children}
        </div>
      </div>
    </div>
  )
}
