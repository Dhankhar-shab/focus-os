'use client'

import { useState, useRef, useEffect, ReactNode, useCallback } from 'react'

interface Position {
  x: number
  y: number
}

interface DraggableModuleProps {
  id: string
  title: string
  children: ReactNode
  defaultPosition?: Position
  className?: string
  onDragStart?: (id: string, rect: DOMRect) => void
  onDrag?: (id: string, rect: DOMRect) => void
  onDragEnd?: (id: string) => void
  snapPosition?: { x: number | null; y: number | null }
}

export function DraggableModule({ 
  id, 
  title, 
  children, 
  defaultPosition = { x: 0, y: 0 },
  className = '',
  onDragStart,
  onDrag,
  onDragEnd,
  snapPosition
}: DraggableModuleProps) {
  const [position, setPosition] = useState<Position>(defaultPosition)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState<Position>({ x: 0, y: 0 })
  const moduleRef = useRef<HTMLDivElement>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  
  // Load saved position from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(`module-position-${id}`)
    if (saved) {
      try {
        setPosition(JSON.parse(saved))
      } catch {
        // Use default position if parsing fails
      }
    }
    setIsLoaded(true)
  }, [id])
  
  // Save position to localStorage when it changes
  useEffect(() => {
    if (isLoaded && (position.x !== defaultPosition.x || position.y !== defaultPosition.y)) {
      localStorage.setItem(`module-position-${id}`, JSON.stringify(position))
    }
  }, [position, id, defaultPosition, isLoaded])
  
  // Apply snap position
  useEffect(() => {
    if (isDragging && snapPosition) {
      if (snapPosition.x !== null || snapPosition.y !== null) {
        setPosition(prev => ({
          x: snapPosition.x !== null ? snapPosition.x : prev.x,
          y: snapPosition.y !== null ? snapPosition.y : prev.y
        }))
      }
    }
  }, [snapPosition, isDragging])
  
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (moduleRef.current) {
      const rect = moduleRef.current.getBoundingClientRect()
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      })
      setIsDragging(true)
      onDragStart?.(id, rect)
    }
  }, [id, onDragStart])
  
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (moduleRef.current && e.touches[0]) {
      const rect = moduleRef.current.getBoundingClientRect()
      setDragOffset({
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      })
      setIsDragging(true)
      onDragStart?.(id, rect)
    }
  }, [id, onDragStart])
  
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging && moduleRef.current) {
        const parent = moduleRef.current.parentElement
        if (parent) {
          const parentRect = parent.getBoundingClientRect()
          const moduleRect = moduleRef.current.getBoundingClientRect()
          
          let newX = e.clientX - parentRect.left - dragOffset.x
          let newY = e.clientY - parentRect.top - dragOffset.y
          
          // Constrain to parent bounds
          newX = Math.max(0, Math.min(newX, parentRect.width - moduleRect.width))
          newY = Math.max(0, Math.min(newY, parentRect.height - moduleRect.height))
          
          setPosition({ x: newX, y: newY })
          
          // Report drag position
          const updatedRect = new DOMRect(
            parentRect.left + newX,
            parentRect.top + newY,
            moduleRect.width,
            moduleRect.height
          )
          onDrag?.(id, updatedRect)
        }
      }
    }
    
    const handleTouchMove = (e: TouchEvent) => {
      if (isDragging && moduleRef.current && e.touches[0]) {
        const parent = moduleRef.current.parentElement
        if (parent) {
          const parentRect = parent.getBoundingClientRect()
          const moduleRect = moduleRef.current.getBoundingClientRect()
          
          let newX = e.touches[0].clientX - parentRect.left - dragOffset.x
          let newY = e.touches[0].clientY - parentRect.top - dragOffset.y
          
          // Constrain to parent bounds
          newX = Math.max(0, Math.min(newX, parentRect.width - moduleRect.width))
          newY = Math.max(0, Math.min(newY, parentRect.height - moduleRect.height))
          
          setPosition({ x: newX, y: newY })
          
          // Report drag position
          const updatedRect = new DOMRect(
            parentRect.left + newX,
            parentRect.top + newY,
            moduleRect.width,
            moduleRect.height
          )
          onDrag?.(id, updatedRect)
        }
      }
    }
    
    const handleEnd = () => {
      setIsDragging(false)
      onDragEnd?.(id)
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
  }, [isDragging, dragOffset, id, onDrag, onDragEnd])
  
  const handleReset = () => {
    setPosition(defaultPosition)
    localStorage.removeItem(`module-position-${id}`)
  }
  
  return (
    <div
      ref={moduleRef}
      data-module-id={id}
      className={`absolute bg-background/95 border border-border backdrop-blur-sm ${className} ${isDragging ? 'z-50 cursor-grabbing shadow-lg shadow-[#00ff88]/10' : 'z-10'}`}
      style={{
        left: position.x,
        top: position.y,
        transition: isDragging ? 'none' : 'box-shadow 0.2s ease'
      }}
    >
      {/* Header - Drag Handle */}
      <div 
        className="flex items-center justify-between px-3 py-2 border-b border-border bg-secondary/30 cursor-grab select-none"
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
      >
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <span className="w-1.5 h-1.5 bg-muted-foreground/40" />
            <span className="w-1.5 h-1.5 bg-muted-foreground/40" />
            <span className="w-1.5 h-1.5 bg-muted-foreground/40" />
          </div>
          <span className="text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
            {title}
          </span>
        </div>
        <button
          onClick={handleReset}
          className="text-[10px] text-muted-foreground hover:text-foreground transition-colors px-1"
          title="Reset position"
        >
          RESET
        </button>
      </div>
      
      {/* Content */}
      <div className="p-4">
        {children}
      </div>
    </div>
  )
}
