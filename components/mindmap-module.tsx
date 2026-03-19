'use client'

import { useState, useRef, useEffect, useCallback, ReactNode } from 'react'
import { ChevronDown, ChevronRight, GripVertical, RotateCcw } from 'lucide-react'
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

const GRID_SIZE = 20
const SNAP_THRESHOLD = 10
const ALIGNMENT_THRESHOLD = 15

// Snap value to grid
const snapToGrid = (value: number): number => {
  return Math.round(value / GRID_SIZE) * GRID_SIZE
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
  const [targetPosition, setTargetPosition] = useState<Position>(defaultPosition)
  const [isExpanded, setIsExpanded] = useState(defaultExpanded)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState<Position>({ x: 0, y: 0 })
  const [showAlignmentGuides, setShowAlignmentGuides] = useState<{
    horizontal: number | null
    vertical: number | null
  }>({ horizontal: null, vertical: null })
  const moduleRef = useRef<HTMLDivElement>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const animationRef = useRef<number | null>(null)
  
  // Smooth position animation
  useEffect(() => {
    if (isDragging) return
    
    const animate = () => {
      setPosition(prev => {
        const diffX = targetPosition.x - prev.x
        const diffY = targetPosition.y - prev.y
        
        if (Math.abs(diffX) < 0.5 && Math.abs(diffY) < 0.5) {
          return targetPosition
        }
        
        return {
          x: prev.x + diffX * 0.2,
          y: prev.y + diffY * 0.2
        }
      })
      
      animationRef.current = requestAnimationFrame(animate)
    }
    
    animationRef.current = requestAnimationFrame(animate)
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [targetPosition, isDragging])

  // Load saved state from localStorage
  useEffect(() => {
    const savedPosition = localStorage.getItem(`mindmap-position-${id}`)
    const savedExpanded = localStorage.getItem(`mindmap-expanded-${id}`)
    
    if (savedPosition) {
      try {
        const pos = JSON.parse(savedPosition)
        setPosition(pos)
        setTargetPosition(pos)
      } catch {
        // Use default position
      }
    }
    
    if (savedExpanded !== null) {
      setIsExpanded(savedExpanded === 'true')
    }
    
    setIsLoaded(true)
  }, [id])
  
  // Save state to localStorage (debounced)
  useEffect(() => {
    if (!isLoaded) return
    
    const timeout = setTimeout(() => {
      localStorage.setItem(`mindmap-position-${id}`, JSON.stringify(targetPosition))
      localStorage.setItem(`mindmap-expanded-${id}`, isExpanded.toString())
    }, 100)
    
    return () => clearTimeout(timeout)
  }, [targetPosition, isExpanded, id, isLoaded])

  // Find alignment with other modules
  const findAlignments = useCallback((x: number, y: number) => {
    const modules = document.querySelectorAll('[data-module-id]')
    let horizontalAlign: number | null = null
    let verticalAlign: number | null = null
    
    modules.forEach(module => {
      const moduleId = module.getAttribute('data-module-id')
      if (moduleId === id) return
      
      const rect = module.getBoundingClientRect()
      const parentRect = module.parentElement?.getBoundingClientRect()
      if (!parentRect) return
      
      // Get the module's position relative to canvas
      const moduleX = rect.left - parentRect.left
      const moduleY = rect.top - parentRect.top
      
      // Check horizontal alignment (top edges)
      if (Math.abs(y - moduleY) < ALIGNMENT_THRESHOLD) {
        horizontalAlign = moduleY
      }
      
      // Check vertical alignment (left edges)
      if (Math.abs(x - moduleX) < ALIGNMENT_THRESHOLD) {
        verticalAlign = moduleX
      }
    })
    
    return { horizontal: horizontalAlign, vertical: verticalAlign }
  }, [id])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (moduleRef.current) {
      e.preventDefault()
      e.stopPropagation()
      
      const rect = moduleRef.current.getBoundingClientRect()
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      })
      setIsDragging(true)
    }
  }, [])
  
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (moduleRef.current && e.touches[0]) {
      e.stopPropagation()
      
      const rect = moduleRef.current.getBoundingClientRect()
      setDragOffset({
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      })
      setIsDragging(true)
    }
  }, [])
  
  useEffect(() => {
    if (!isDragging) return

    const handleMouseMove = (e: MouseEvent) => {
      const parent = moduleRef.current?.parentElement
      if (!parent) return
      
      const parentRect = parent.getBoundingClientRect()
      let newX = e.clientX - parentRect.left - dragOffset.x
      let newY = e.clientY - parentRect.top - dragOffset.y
      
      // Find alignments
      const alignments = findAlignments(newX, newY)
      setShowAlignmentGuides(alignments)
      
      // Apply alignment snapping
      if (alignments.horizontal !== null) {
        newY = alignments.horizontal
      }
      if (alignments.vertical !== null) {
        newX = alignments.vertical
      }
      
      // Direct update for smooth dragging
      setPosition({ x: newX, y: newY })
      setTargetPosition({ x: newX, y: newY })
    }
    
    const handleTouchMove = (e: TouchEvent) => {
      if (!e.touches[0]) return
      
      const parent = moduleRef.current?.parentElement
      if (!parent) return
      
      const parentRect = parent.getBoundingClientRect()
      let newX = e.touches[0].clientX - parentRect.left - dragOffset.x
      let newY = e.touches[0].clientY - parentRect.top - dragOffset.y
      
      // Find alignments
      const alignments = findAlignments(newX, newY)
      setShowAlignmentGuides(alignments)
      
      // Apply alignment snapping
      if (alignments.horizontal !== null) {
        newY = alignments.horizontal
      }
      if (alignments.vertical !== null) {
        newX = alignments.vertical
      }
      
      setPosition({ x: newX, y: newY })
      setTargetPosition({ x: newX, y: newY })
    }
    
    const handleEnd = () => {
      // Snap to grid on release
      const snappedX = snapToGrid(position.x)
      const snappedY = snapToGrid(position.y)
      setTargetPosition({ x: snappedX, y: snappedY })
      setIsDragging(false)
      setShowAlignmentGuides({ horizontal: null, vertical: null })
    }
    
    document.addEventListener('mousemove', handleMouseMove, { passive: true })
    document.addEventListener('mouseup', handleEnd)
    document.addEventListener('touchmove', handleTouchMove, { passive: false })
    document.addEventListener('touchend', handleEnd)
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleEnd)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleEnd)
    }
  }, [isDragging, dragOffset, findAlignments, position.x, position.y])
  
  const toggleExpanded = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    setIsExpanded(prev => !prev)
  }, [])
  
  const handleReset = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    setTargetPosition(defaultPosition)
    setIsExpanded(defaultExpanded)
    localStorage.removeItem(`mindmap-position-${id}`)
    localStorage.removeItem(`mindmap-expanded-${id}`)
  }, [defaultPosition, defaultExpanded, id])
  
  return (
    <>
      {/* Alignment Guides */}
      {isDragging && showAlignmentGuides.horizontal !== null && (
        <div 
          className="absolute left-0 right-0 h-px bg-[#00ff88]/50 pointer-events-none z-[100]"
          style={{ top: showAlignmentGuides.horizontal }}
        />
      )}
      {isDragging && showAlignmentGuides.vertical !== null && (
        <div 
          className="absolute top-0 bottom-0 w-px bg-[#00ff88]/50 pointer-events-none z-[100]"
          style={{ left: showAlignmentGuides.vertical }}
        />
      )}
      
      <div
        ref={moduleRef}
        data-module-id={id}
        className={cn(
          "absolute bg-background/98 border backdrop-blur-md select-none",
          isDragging ? 'z-[60] cursor-grabbing' : 'z-10 cursor-default',
          className
        )}
        style={{
          left: position.x,
          top: position.y,
          borderColor: accentColor,
          boxShadow: isDragging 
            ? `0 8px 32px ${accentColor}30, 0 0 0 1px ${accentColor}60` 
            : `0 2px 8px rgba(0,0,0,0.3)`,
          transform: isDragging ? 'scale(1.02)' : 'scale(1)',
          transition: isDragging ? 'box-shadow 0.15s ease, transform 0.15s ease' : 'box-shadow 0.2s ease, transform 0.2s ease'
        }}
      >
        {/* Header - Drag Handle */}
        <div 
          className="flex items-center gap-2 px-3 py-2 border-b cursor-grab active:cursor-grabbing"
          style={{ 
            borderColor: `${accentColor}40`, 
            backgroundColor: `${accentColor}08` 
          }}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
        >
          <GripVertical 
            className="w-3 h-3 text-muted-foreground/60 flex-shrink-0" 
          />
          
          <button
            onClick={toggleExpanded}
            className="flex items-center gap-2 flex-1 text-left hover:opacity-80 transition-opacity"
          >
            <span 
              className="transition-transform duration-200"
              style={{ 
                color: accentColor,
                transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)'
              }}
            >
              <ChevronDown className="w-3 h-3" />
            </span>
            
            {icon && (
              <span style={{ color: accentColor }} className="flex-shrink-0">
                {icon}
              </span>
            )}
            
            <span 
              className="text-[10px] tracking-[0.2em] uppercase font-medium truncate"
              style={{ color: accentColor }}
            >
              {title}
            </span>
          </button>
          
          <button
            onClick={handleReset}
            className="p-1 text-muted-foreground/50 hover:text-foreground transition-colors flex-shrink-0"
            title="Reset position"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
        
        {/* Content - Animated expand/collapse */}
        <div
          className="overflow-hidden"
          style={{
            maxHeight: isExpanded ? '800px' : '0px',
            opacity: isExpanded ? 1 : 0,
            transition: 'max-height 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s ease'
          }}
        >
          <div className="p-4">
            {children}
          </div>
        </div>
      </div>
    </>
  )
}
