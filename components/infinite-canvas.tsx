'use client'

import { useState, useRef, useCallback, useEffect, ReactNode } from 'react'
import { Minus, Plus, Maximize2 } from 'lucide-react'

interface InfiniteCanvasProps {
  children: ReactNode
}

const MIN_ZOOM = 0.25
const MAX_ZOOM = 2
const ZOOM_STEP = 0.1

export function InfiniteCanvas({ children }: InfiniteCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const [panStart, setPanStart] = useState({ x: 0, y: 0 })
  const [isLoaded, setIsLoaded] = useState(false)

  // Load saved state from localStorage
  useEffect(() => {
    const savedZoom = localStorage.getItem('canvas-zoom')
    const savedPan = localStorage.getItem('canvas-pan')
    
    if (savedZoom) {
      setZoom(parseFloat(savedZoom))
    }
    if (savedPan) {
      try {
        setPan(JSON.parse(savedPan))
      } catch {
        // Use default
      }
    }
    setIsLoaded(true)
  }, [])

  // Save state to localStorage
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('canvas-zoom', zoom.toString())
      localStorage.setItem('canvas-pan', JSON.stringify(pan))
    }
  }, [zoom, pan, isLoaded])

  const handleZoomIn = useCallback(() => {
    setZoom(prev => Math.min(prev + ZOOM_STEP, MAX_ZOOM))
  }, [])

  const handleZoomOut = useCallback(() => {
    setZoom(prev => Math.max(prev - ZOOM_STEP, MIN_ZOOM))
  }, [])

  const handleResetView = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [])

  // Mouse wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP
      setZoom(prev => Math.max(MIN_ZOOM, Math.min(prev + delta, MAX_ZOOM)))
    }
  }, [])

  // Panning with middle mouse or space + left click
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      e.preventDefault()
      setIsPanning(true)
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y })
    }
  }, [pan])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      })
    }
  }, [isPanning, panStart])

  const handleMouseUp = useCallback(() => {
    setIsPanning(false)
  }, [])

  // Touch support
  const touchStartRef = useRef<{ x: number; y: number; distance?: number }>({ x: 0, y: 0 })

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      const distance = Math.hypot(touch2.clientX - touch1.clientX, touch2.clientY - touch1.clientY)
      touchStartRef.current = {
        x: (touch1.clientX + touch2.clientX) / 2 - pan.x,
        y: (touch1.clientY + touch2.clientY) / 2 - pan.y,
        distance
      }
    } else if (e.touches.length === 1) {
      touchStartRef.current = {
        x: e.touches[0].clientX - pan.x,
        y: e.touches[0].clientY - pan.y
      }
    }
  }, [pan])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      const distance = Math.hypot(touch2.clientX - touch1.clientX, touch2.clientY - touch1.clientY)
      
      if (touchStartRef.current.distance) {
        const scale = distance / touchStartRef.current.distance
        setZoom(prev => Math.max(MIN_ZOOM, Math.min(prev * scale, MAX_ZOOM)))
        touchStartRef.current.distance = distance
      }
      
      const centerX = (touch1.clientX + touch2.clientX) / 2
      const centerY = (touch1.clientY + touch2.clientY) / 2
      setPan({
        x: centerX - touchStartRef.current.x,
        y: centerY - touchStartRef.current.y
      })
    }
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '+' || e.key === '=') {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault()
          handleZoomIn()
        }
      } else if (e.key === '-') {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault()
          handleZoomOut()
        }
      } else if (e.key === '0') {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault()
          handleResetView()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleZoomIn, handleZoomOut, handleResetView])

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Canvas Area */}
      <div
        ref={containerRef}
        className={`w-full h-full ${isPanning ? 'cursor-grabbing' : 'cursor-default'}`}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
      >
        <div
          className="origin-top-left w-[4000px] h-[4000px] relative"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: isPanning ? 'none' : 'transform 0.1s ease-out'
          }}
        >
          {/* Grid Background */}
          <div 
            className="absolute inset-0 pegboard-bg opacity-50"
            style={{
              backgroundSize: `${24 / zoom}px ${24 / zoom}px`
            }}
          />
          {children}
        </div>
      </div>

      {/* Zoom Controls */}
      <div className="fixed bottom-16 right-4 z-50 flex flex-col gap-1 bg-background/90 backdrop-blur-sm border border-border p-1">
        <button
          onClick={handleZoomIn}
          className="p-2 hover:bg-secondary transition-colors"
          title="Zoom In (Ctrl +)"
        >
          <Plus className="w-4 h-4" />
        </button>
        <div className="text-center text-xs text-muted-foreground py-1 border-y border-border">
          {Math.round(zoom * 100)}%
        </div>
        <button
          onClick={handleZoomOut}
          className="p-2 hover:bg-secondary transition-colors"
          title="Zoom Out (Ctrl -)"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          onClick={handleResetView}
          className="p-2 hover:bg-secondary transition-colors border-t border-border"
          title="Reset View (Ctrl 0)"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Pan Hint */}
      <div className="fixed bottom-16 left-4 z-50 text-[10px] text-muted-foreground bg-background/90 backdrop-blur-sm border border-border px-2 py-1">
        ALT + DRAG TO PAN
      </div>
    </div>
  )
}
