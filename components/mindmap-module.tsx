'use client'

import { useState, useRef, useEffect, useCallback, ReactNode } from 'react'
import { ChevronDown, GripVertical, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCanvas } from './infinite-canvas'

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
const ALIGNMENT_THRESHOLD = 8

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
  const { zoom, getCanvasPoint, getAllModulePositions, registerModule, unregisterModule } = useCanvas()
  
  const [position, setPosition] = useState<Position>(defaultPosition)
  const [isExpanded, setIsExpanded] = useState(defaultExpanded)
  const [isDragging, setIsDragging] = useState(false)
  const [alignmentGuides, setAlignmentGuides] = useState<{
    horizontal: number[]
    vertical: number[]
  }>({ horizontal: [], vertical: [] })
  
  const moduleRef = useRef<HTMLDivElement>(null)
  const dragStartRef = useRef<{ mouseX: number; mouseY: number; posX: number; posY: number } | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)

  // Register module for alignment detection
  useEffect(() => {
    registerModule(id, moduleRef.current)
    return () => unregisterModule(id)
  }, [id, registerModule, unregisterModule])

  // Load saved state
  useEffect(() => {
    const savedPosition = localStorage.getItem(`mindmap-position-${id}`)
    const savedExpanded = localStorage.getItem(`mindmap-expanded-${id}`)
    
    if (savedPosition) {
      try {
        setPosition(JSON.parse(savedPosition))
      } catch { /* use default */ }
    }
    if (savedExpanded !== null) {
      setIsExpanded(savedExpanded === 'true')
    }
    setIsLoaded(true)
  }, [id])
  
  // Save state (debounced)
  useEffect(() => {
    if (!isLoaded || isDragging) return
    const timeout = setTimeout(() => {
      localStorage.setItem(`mindmap-position-${id}`, JSON.stringify(position))
      localStorage.setItem(`mindmap-expanded-${id}`, isExpanded.toString())
    }, 200)
    return () => clearTimeout(timeout)
  }, [position, isExpanded, id, isLoaded, isDragging])

  // Find alignments with other modules
  const findAlignments = useCallback((x: number, y: number) => {
    const modules = getAllModulePositions()
    const horizontal: number[] = []
    const vertical: number[] = []
    const moduleRect = moduleRef.current?.getBoundingClientRect()
    const width = moduleRect ? moduleRect.width / zoom : 280
    const height = moduleRect ? moduleRect.height / zoom : 100
    
    modules.forEach(mod => {
      if (mod.id === id) return
      
      // Horizontal alignment (top-to-top, top-to-bottom, bottom-to-bottom, center)
      const alignments = [
        { source: y, target: mod.y },
        { source: y, target: mod.y + mod.height },
        { source: y + height, target: mod.y },
        { source: y + height, target: mod.y + mod.height },
        { source: y + height / 2, target: mod.y + mod.height / 2 }
      ]
      
      alignments.forEach(a => {
        if (Math.abs(a.source - a.target) < ALIGNMENT_THRESHOLD) {
          horizontal.push(a.target)
        }
      })
      
      // Vertical alignment (left-to-left, left-to-right, right-to-right, center)
      const vAlignments = [
        { source: x, target: mod.x },
        { source: x, target: mod.x + mod.width },
        { source: x + width, target: mod.x },
        { source: x + width, target: mod.x + mod.width },
        { source: x + width / 2, target: mod.x + mod.width / 2 }
      ]
      
      vAlignments.forEach(a => {
        if (Math.abs(a.source - a.target) < ALIGNMENT_THRESHOLD) {
          vertical.push(a.target)
        }
      })
    })
    
    return { horizontal: [...new Set(horizontal)], vertical: [...new Set(vertical)] }
  }, [id, zoom, getAllModulePositions])

  // Apply alignment snapping
  const applyAlignment = useCallback((x: number, y: number) => {
    const modules = getAllModulePositions()
    const moduleRect = moduleRef.current?.getBoundingClientRect()
    const width = moduleRect ? moduleRect.width / zoom : 280
    const height = moduleRect ? moduleRect.height / zoom : 100
    
    let snappedX = x
    let snappedY = y
    
    modules.forEach(mod => {
      if (mod.id === id) return
      
      // Snap Y (horizontal alignment)
      const yAligns = [
        { source: y, target: mod.y, offset: 0 },
        { source: y, target: mod.y + mod.height, offset: 0 },
        { source: y + height, target: mod.y, offset: -height },
        { source: y + height, target: mod.y + mod.height, offset: -height }
      ]
      
      yAligns.forEach(a => {
        if (Math.abs(a.source - a.target) < ALIGNMENT_THRESHOLD) {
          snappedY = a.target + a.offset
        }
      })
      
      // Snap X (vertical alignment)
      const xAligns = [
        { source: x, target: mod.x, offset: 0 },
        { source: x, target: mod.x + mod.width, offset: 0 },
        { source: x + width, target: mod.x, offset: -width },
        { source: x + width, target: mod.x + mod.width, offset: -width }
      ]
      
      xAligns.forEach(a => {
        if (Math.abs(a.source - a.target) < ALIGNMENT_THRESHOLD) {
          snappedX = a.target + a.offset
        }
      })
    })
    
    return { x: snappedX, y: snappedY }
  }, [id, zoom, getAllModulePositions])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    dragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      posX: position.x,
      posY: position.y
    }
    setIsDragging(true)
  }, [position])

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!e.touches[0]) return
    e.stopPropagation()
    
    dragStartRef.current = {
      mouseX: e.touches[0].clientX,
      mouseY: e.touches[0].clientY,
      posX: position.x,
      posY: position.y
    }
    setIsDragging(true)
  }, [position])

  useEffect(() => {
    if (!isDragging || !dragStartRef.current) return

    const handleMove = (clientX: number, clientY: number) => {
      const start = dragStartRef.current!
      
      // Calculate delta in screen space, then convert to canvas space
      const deltaX = (clientX - start.mouseX) / zoom
      const deltaY = (clientY - start.mouseY) / zoom
      
      let newX = start.posX + deltaX
      let newY = start.posY + deltaY
      
      // Apply alignment snapping
      const aligned = applyAlignment(newX, newY)
      newX = aligned.x
      newY = aligned.y
      
      // Find and show alignment guides
      const guides = findAlignments(newX, newY)
      setAlignmentGuides(guides)
      
      setPosition({ x: newX, y: newY })
    }
    
    const handleMouseMove = (e: MouseEvent) => {
      handleMove(e.clientX, e.clientY)
    }
    
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        e.preventDefault()
        handleMove(e.touches[0].clientX, e.touches[0].clientY)
      }
    }
    
    const handleEnd = () => {
      // Final snap to grid
      setPosition(prev => ({
        x: snapToGrid(prev.x),
        y: snapToGrid(prev.y)
      }))
      setIsDragging(false)
      setAlignmentGuides({ horizontal: [], vertical: [] })
      dragStartRef.current = null
    }
    
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleEnd)
    window.addEventListener('touchmove', handleTouchMove, { passive: false })
    window.addEventListener('touchend', handleEnd)
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleEnd)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleEnd)
    }
  }, [isDragging, zoom, findAlignments, applyAlignment])

  const toggleExpanded = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    setIsExpanded(prev => !prev)
  }, [])
  
  const handleReset = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    setPosition(defaultPosition)
    setIsExpanded(defaultExpanded)
    localStorage.removeItem(`mindmap-position-${id}`)
    localStorage.removeItem(`mindmap-expanded-${id}`)
  }, [defaultPosition, defaultExpanded, id])

  return (
    <>
      {/* Alignment Guides */}
      {isDragging && alignmentGuides.horizontal.map((y, i) => (
        <div 
          key={`h-${i}`}
          className="absolute pointer-events-none z-[100]"
          style={{
            left: -5000,
            width: 10000,
            top: y,
            height: 1,
            background: `linear-gradient(90deg, transparent, ${accentColor}80, transparent)`
          }}
        />
      ))}
      {isDragging && alignmentGuides.vertical.map((x, i) => (
        <div 
          key={`v-${i}`}
          className="absolute pointer-events-none z-[100]"
          style={{
            top: -5000,
            height: 10000,
            left: x,
            width: 1,
            background: `linear-gradient(180deg, transparent, ${accentColor}80, transparent)`
          }}
        />
      ))}
      
      <div
        ref={moduleRef}
        data-module-id={id}
        className={cn(
          "absolute bg-background/98 border backdrop-blur-md select-none rounded-sm",
          isDragging ? 'z-[60]' : 'z-10',
          className
        )}
        style={{
          left: position.x,
          top: position.y,
          borderColor: isDragging ? accentColor : `${accentColor}60`,
          boxShadow: isDragging 
            ? `0 8px 32px ${accentColor}25, 0 0 0 1px ${accentColor}` 
            : `0 2px 12px rgba(0,0,0,0.4)`,
          transform: isDragging ? 'scale(1.02)' : 'scale(1)',
          transition: isDragging ? 'none' : 'box-shadow 0.2s ease, transform 0.15s ease, border-color 0.2s ease'
        }}
      >
        {/* Header */}
        <div 
          className="flex items-center gap-2 px-3 py-2 border-b cursor-grab active:cursor-grabbing"
          style={{ 
            borderColor: `${accentColor}30`, 
            backgroundColor: `${accentColor}08` 
          }}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
        >
          <GripVertical className="w-3 h-3 text-muted-foreground/50 flex-shrink-0" />
          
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
            className="p-1 text-muted-foreground/40 hover:text-foreground transition-colors flex-shrink-0"
            title="Reset position"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
        
        {/* Content */}
        <div
          className="overflow-hidden"
          style={{
            maxHeight: isExpanded ? '600px' : '0px',
            opacity: isExpanded ? 1 : 0,
            transition: 'max-height 0.25s ease-out, opacity 0.2s ease'
          }}
        >
          <div className="p-3">
            {children}
          </div>
        </div>
      </div>
    </>
  )
}
