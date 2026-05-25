'use client'

import { useState, useRef, useEffect, useCallback, ReactNode } from 'react'
import { ChevronDown, GripVertical, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCanvas } from './infinite-canvas'

interface Position {
  x: number
  y: number
}

interface Size {
  width: number
  height: number
}

interface MindmapModuleProps {
  id: string
  title: string
  icon?: ReactNode
  children: ReactNode
  defaultPosition?: Position
  defaultExpanded?: boolean
  defaultSize?: Size
  accentColor?: string
  className?: string
  minWidth?: number
  minHeight?: number
}

const GRID_SIZE = 20
const ALIGNMENT_THRESHOLD = 12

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
  defaultSize,
  accentColor = '#00ff88',
  className = '',
  minWidth = 200,
  minHeight = 100
}: MindmapModuleProps) {
  const { zoom, getAllModulePositions, registerModule, unregisterModule, setZoomEnabled } = useCanvas()
  
  const [position, setPosition] = useState<Position>(defaultPosition)
  const [size, setSize] = useState<Size | undefined>(defaultSize)
  const [isExpanded, setIsExpanded] = useState(defaultExpanded)
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [alignmentGuides, setAlignmentGuides] = useState<{
    horizontal: number[]
    vertical: number[]
  }>({ horizontal: [], vertical: [] })
  
  const moduleRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const dragStartRef = useRef<{ mouseX: number; mouseY: number; posX: number; posY: number } | null>(null)
  const resizeStartRef = useRef<{ mouseX: number; mouseY: number; width: number; height: number } | null>(null)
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
    const savedSize = localStorage.getItem(`mindmap-size-${id}`)
    
    if (savedPosition) {
      try {
        setPosition(JSON.parse(savedPosition))
      } catch { /* use default */ }
    }
    if (savedExpanded !== null) {
      setIsExpanded(savedExpanded === 'true')
    }
    if (savedSize) {
      try {
        setSize(JSON.parse(savedSize))
      } catch { /* use default */ }
    }
    setIsLoaded(true)
  }, [id])
  
  // Save state (debounced)
  useEffect(() => {
    if (!isLoaded || isDragging || isResizing) return
    const timeout = setTimeout(() => {
      localStorage.setItem(`mindmap-position-${id}`, JSON.stringify(position))
      localStorage.setItem(`mindmap-expanded-${id}`, isExpanded.toString())
      if (size) {
        localStorage.setItem(`mindmap-size-${id}`, JSON.stringify(size))
      }
    }, 200)
    return () => clearTimeout(timeout)
  }, [position, isExpanded, size, id, isLoaded, isDragging, isResizing])

  // Find alignments with other modules
  const findAlignments = useCallback((x: number, y: number, width: number, height: number) => {
    const modules = getAllModulePositions()
    const horizontal: number[] = []
    const vertical: number[] = []
    
    modules.forEach(mod => {
      if (mod.id === id) return
      
      // Horizontal alignments
      const hAligns = [
        { diff: Math.abs(y - mod.y), val: mod.y },
        { diff: Math.abs(y - (mod.y + mod.height)), val: mod.y + mod.height },
        { diff: Math.abs((y + height) - mod.y), val: mod.y },
        { diff: Math.abs((y + height) - (mod.y + mod.height)), val: mod.y + mod.height },
        { diff: Math.abs((y + height / 2) - (mod.y + mod.height / 2)), val: mod.y + mod.height / 2 }
      ]
      
      hAligns.forEach(a => {
        if (a.diff < ALIGNMENT_THRESHOLD) horizontal.push(a.val)
      })
      
      // Vertical alignments
      const vAligns = [
        { diff: Math.abs(x - mod.x), val: mod.x },
        { diff: Math.abs(x - (mod.x + mod.width)), val: mod.x + mod.width },
        { diff: Math.abs((x + width) - mod.x), val: mod.x },
        { diff: Math.abs((x + width) - (mod.x + mod.width)), val: mod.x + mod.width },
        { diff: Math.abs((x + width / 2) - (mod.x + mod.width / 2)), val: mod.x + mod.width / 2 }
      ]
      
      vAligns.forEach(a => {
        if (a.diff < ALIGNMENT_THRESHOLD) vertical.push(a.val)
      })
    })
    
    return { horizontal: [...new Set(horizontal)], vertical: [...new Set(vertical)] }
  }, [id, getAllModulePositions])

  // Apply alignment snapping
  const applyAlignment = useCallback((x: number, y: number, width: number, height: number) => {
    const modules = getAllModulePositions()
    let snappedX = x
    let snappedY = y
    
    modules.forEach(mod => {
      if (mod.id === id) return
      
      // Y snapping
      const ySnaps = [
        { source: y, target: mod.y, offset: 0 },
        { source: y, target: mod.y + mod.height, offset: 0 },
        { source: y + height, target: mod.y, offset: -height },
        { source: y + height, target: mod.y + mod.height, offset: -height },
        { source: y + height / 2, target: mod.y + mod.height / 2, offset: -height / 2 }
      ]
      
      ySnaps.forEach(s => {
        if (Math.abs(s.source - s.target) < ALIGNMENT_THRESHOLD) {
          snappedY = s.target + s.offset
        }
      })
      
      // X snapping
      const xSnaps = [
        { source: x, target: mod.x, offset: 0 },
        { source: x, target: mod.x + mod.width, offset: 0 },
        { source: x + width, target: mod.x, offset: -width },
        { source: x + width, target: mod.x + mod.width, offset: -width },
        { source: x + width / 2, target: mod.x + mod.width / 2, offset: -width / 2 }
      ]
      
      xSnaps.forEach(s => {
        if (Math.abs(s.source - s.target) < ALIGNMENT_THRESHOLD) {
          snappedX = s.target + s.offset
        }
      })
    })
    
    return { x: snappedX, y: snappedY }
  }, [id, getAllModulePositions])

  // Dragging handlers
  const handleDragStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    
    dragStartRef.current = {
      mouseX: clientX,
      mouseY: clientY,
      posX: position.x,
      posY: position.y
    }
    setIsDragging(true)
  }, [position])

  // Resize handlers
  const handleResizeStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    
    const rect = moduleRef.current?.getBoundingClientRect()
    resizeStartRef.current = {
      mouseX: clientX,
      mouseY: clientY,
      width: rect ? rect.width / zoom : size?.width || 280,
      height: rect ? rect.height / zoom : size?.height || 200
    }
    setIsResizing(true)
  }, [zoom, size])

  // Handle drag/resize movement
  useEffect(() => {
    if (!isDragging && !isResizing) return

    const handleMove = (clientX: number, clientY: number) => {
      if (isDragging && dragStartRef.current) {
        const start = dragStartRef.current
        const deltaX = (clientX - start.mouseX) / zoom
        const deltaY = (clientY - start.mouseY) / zoom
        
        let newX = start.posX + deltaX
        let newY = start.posY + deltaY
        
        const rect = moduleRef.current?.getBoundingClientRect()
        const width = rect ? rect.width / zoom : 280
        const height = rect ? rect.height / zoom : 200
        
        // Apply alignment
        const aligned = applyAlignment(newX, newY, width, height)
        newX = aligned.x
        newY = aligned.y
        
        // Show guides
        const guides = findAlignments(newX, newY, width, height)
        setAlignmentGuides(guides)
        
        setPosition({ x: newX, y: newY })
      }
      
      if (isResizing && resizeStartRef.current) {
        const start = resizeStartRef.current
        const deltaX = (clientX - start.mouseX) / zoom
        const deltaY = (clientY - start.mouseY) / zoom
        
        const newWidth = Math.max(minWidth, start.width + deltaX)
        const newHeight = Math.max(minHeight, start.height + deltaY)
        
        setSize({ width: snapToGrid(newWidth), height: snapToGrid(newHeight) })
      }
    }
    
    const handleMouseMove = (e: MouseEvent) => handleMove(e.clientX, e.clientY)
    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault()
      if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY)
    }
    
    const handleEnd = () => {
      if (isDragging) {
        // Final grid snap
        setPosition(prev => ({
          x: snapToGrid(prev.x),
          y: snapToGrid(prev.y)
        }))
      }
      setIsDragging(false)
      setIsResizing(false)
      setAlignmentGuides({ horizontal: [], vertical: [] })
      dragStartRef.current = null
      resizeStartRef.current = null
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
  }, [isDragging, isResizing, zoom, findAlignments, applyAlignment, minWidth, minHeight])

  const toggleExpanded = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    setIsExpanded(prev => !prev)
  }, [])
  
  const handleReset = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    setPosition(defaultPosition)
    setSize(defaultSize)
    setIsExpanded(defaultExpanded)
    localStorage.removeItem(`mindmap-position-${id}`)
    localStorage.removeItem(`mindmap-expanded-${id}`)
    localStorage.removeItem(`mindmap-size-${id}`)
  }, [defaultPosition, defaultExpanded, defaultSize, id])

  // Disable zoom when hovering over scrollable content
  const handleContentMouseEnter = useCallback(() => {
    if (contentRef.current) {
      const el = contentRef.current
      if (el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth) {
        setZoomEnabled(false)
      }
    }
  }, [setZoomEnabled])

  const handleContentMouseLeave = useCallback(() => {
    setZoomEnabled(true)
  }, [setZoomEnabled])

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
            background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`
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
            background: `linear-gradient(180deg, transparent, ${accentColor}, transparent)`
          }}
        />
      ))}
      
      <div
        ref={moduleRef}
        data-module-id={id}
        className={cn(
          "absolute bg-card/95 border border-border backdrop-blur-md select-none rounded-lg shadow-md transition-all duration-300",
          isDragging ? 'z-[60]' : 'z-10',
          isResizing ? 'z-[60]' : '',
          className
        )}
        style={{
          left: position.x,
          top: position.y,
          width: size?.width,
          minWidth: minWidth,
          borderColor: isDragging || isResizing ? accentColor : `${accentColor}30`,
          boxShadow: isDragging || isResizing 
            ? `var(--shadow-xl), 0 0 0 2px ${accentColor}20` 
            : 'var(--shadow-md)',
          transform: isDragging || isResizing ? 'scale(1.02)' : 'scale(1)',
        }}
      >
        {/* Header */}
        <div 
          className="flex items-center gap-2.5 px-4 py-3 border-b cursor-grab active:cursor-grabbing transition-colors duration-200 hover:bg-secondary/10"
          style={{ 
            borderColor: `${accentColor}20`, 
            backgroundColor: `${accentColor}08` 
          }}
          onMouseDown={handleDragStart}
          onTouchStart={handleDragStart}
        >
          <GripVertical className="w-3.5 h-3.5 text-muted-foreground/30 flex-shrink-0" />
          
          <button
            onClick={toggleExpanded}
            className="flex items-center gap-2 flex-1 text-left hover:opacity-70 transition-opacity"
          >
            <span 
              className="transition-transform duration-300"
              style={{ 
                color: accentColor,
              }}
            >
              <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${!isExpanded ? '-rotate-90' : ''}`} />
            </span>
            
            {icon && (
              <span style={{ color: accentColor }} className="flex-shrink-0 w-4 h-4">
                {icon}
              </span>
            )}
            
            <span 
              className="text-xs tracking-wider uppercase font-semibold truncate"
              style={{ color: accentColor }}
            >
              {title}
            </span>
          </button>
          
          <button
            onClick={handleReset}
            className="p-1.5 text-muted-foreground/40 hover:text-muted-foreground hover:bg-secondary/30 transition-colors flex-shrink-0 rounded-sm"
            title="Reset position & size"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
        
        {/* Content */}
        <div
          className="overflow-hidden transition-all duration-300"
          style={{
            maxHeight: isExpanded ? (size?.height ? `${size.height - 48}px` : '500px') : '0px',
            opacity: isExpanded ? 1 : 0,
          }}
        >
          <div 
            ref={contentRef}
            className="p-4 overflow-auto space-y-3"
            style={{ maxHeight: size?.height ? `${size.height - 48}px` : '460px' }}
            onMouseEnter={handleContentMouseEnter}
            onMouseLeave={handleContentMouseLeave}
          >
            {children}
          </div>
        </div>
        
        {/* Resize Handle */}
        {isExpanded && (
          <div
            className="absolute bottom-0 right-0 w-5 h-5 cursor-se-resize group"
            onMouseDown={handleResizeStart}
            onTouchStart={handleResizeStart}
          >
            <div 
              className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-r-2 border-b-2 transition-colors duration-200 opacity-30 group-hover:opacity-100"
              style={{ borderColor: accentColor }}
            />
          </div>
        )}
      </div>
    </>
  )
}
