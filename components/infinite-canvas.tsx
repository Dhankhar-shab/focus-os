'use client'

import { useState, useRef, useCallback, useEffect, ReactNode } from 'react'
import { Minus, Plus, Maximize2, Grid3X3 } from 'lucide-react'

interface InfiniteCanvasProps {
  children: ReactNode
}

const MIN_ZOOM = 0.2
const MAX_ZOOM = 3
const ZOOM_SENSITIVITY = 0.002
const GRID_SIZE = 20

export function InfiniteCanvas({ children }: InfiniteCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const [targetZoom, setTargetZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [targetPan, setTargetPan] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const [panStart, setPanStart] = useState({ x: 0, y: 0 })
  const [isLoaded, setIsLoaded] = useState(false)
  const [showGrid, setShowGrid] = useState(true)
  const animationRef = useRef<number | null>(null)

  // Smooth animation loop
  useEffect(() => {
    const animate = () => {
      setZoom(prev => {
        const diff = targetZoom - prev
        if (Math.abs(diff) < 0.001) return targetZoom
        return prev + diff * 0.15
      })
      
      setPan(prev => {
        const diffX = targetPan.x - prev.x
        const diffY = targetPan.y - prev.y
        if (Math.abs(diffX) < 0.1 && Math.abs(diffY) < 0.1) return targetPan
        return {
          x: prev.x + diffX * 0.15,
          y: prev.y + diffY * 0.15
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
  }, [targetZoom, targetPan])

  // Load saved state from localStorage
  useEffect(() => {
    const savedZoom = localStorage.getItem('canvas-zoom')
    const savedPan = localStorage.getItem('canvas-pan')
    const savedGrid = localStorage.getItem('canvas-grid')
    
    if (savedZoom) {
      const z = parseFloat(savedZoom)
      setZoom(z)
      setTargetZoom(z)
    }
    if (savedPan) {
      try {
        const p = JSON.parse(savedPan)
        setPan(p)
        setTargetPan(p)
      } catch {
        // Use default
      }
    }
    if (savedGrid !== null) {
      setShowGrid(savedGrid === 'true')
    }
    setIsLoaded(true)
  }, [])

  // Save state to localStorage (debounced)
  useEffect(() => {
    if (!isLoaded) return
    
    const timeout = setTimeout(() => {
      localStorage.setItem('canvas-zoom', targetZoom.toString())
      localStorage.setItem('canvas-pan', JSON.stringify(targetPan))
      localStorage.setItem('canvas-grid', showGrid.toString())
    }, 100)
    
    return () => clearTimeout(timeout)
  }, [targetZoom, targetPan, showGrid, isLoaded])

  const handleZoomIn = useCallback(() => {
    setTargetZoom(prev => Math.min(prev * 1.2, MAX_ZOOM))
  }, [])

  const handleZoomOut = useCallback(() => {
    setTargetZoom(prev => Math.max(prev / 1.2, MIN_ZOOM))
  }, [])

  const handleResetView = useCallback(() => {
    setTargetZoom(1)
    setTargetPan({ x: 0, y: 0 })
  }, [])

  // Smooth mouse wheel zoom with cursor focus
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    
    const container = containerRef.current
    if (!container) return
    
    const rect = container.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top
    
    // Calculate zoom change
    const delta = -e.deltaY * ZOOM_SENSITIVITY
    const newZoom = Math.max(MIN_ZOOM, Math.min(targetZoom * (1 + delta), MAX_ZOOM))
    const zoomRatio = newZoom / targetZoom
    
    // Adjust pan to zoom towards cursor position
    const newPanX = mouseX - (mouseX - targetPan.x) * zoomRatio
    const newPanY = mouseY - (mouseY - targetPan.y) * zoomRatio
    
    setTargetZoom(newZoom)
    setTargetPan({ x: newPanX, y: newPanY })
  }, [targetZoom, targetPan])

  // Panning with any mouse button or touch
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Allow panning with middle mouse, or alt+left click, or right click
    if (e.button === 1 || (e.button === 0 && e.altKey) || e.button === 2) {
      e.preventDefault()
      setIsPanning(true)
      setPanStart({ x: e.clientX - targetPan.x, y: e.clientY - targetPan.y })
    }
  }, [targetPan])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning) {
      const newPan = {
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      }
      setTargetPan(newPan)
      setPan(newPan) // Immediate update for responsiveness
    }
  }, [isPanning, panStart])

  const handleMouseUp = useCallback(() => {
    setIsPanning(false)
  }, [])

  // Prevent context menu during panning
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    if (isPanning) {
      e.preventDefault()
    }
  }, [isPanning])

  // Touch support with pinch-to-zoom
  const touchStateRef = useRef<{
    startX: number
    startY: number
    startDistance?: number
    startZoom: number
    isPinching: boolean
  }>({ startX: 0, startY: 0, startZoom: 1, isPinching: false })

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      const distance = Math.hypot(
        touch2.clientX - touch1.clientX,
        touch2.clientY - touch1.clientY
      )
      touchStateRef.current = {
        startX: (touch1.clientX + touch2.clientX) / 2 - targetPan.x,
        startY: (touch1.clientY + touch2.clientY) / 2 - targetPan.y,
        startDistance: distance,
        startZoom: targetZoom,
        isPinching: true
      }
    } else if (e.touches.length === 1) {
      touchStateRef.current = {
        startX: e.touches[0].clientX - targetPan.x,
        startY: e.touches[0].clientY - targetPan.y,
        startZoom: targetZoom,
        isPinching: false
      }
      setIsPanning(true)
    }
  }, [targetPan, targetZoom])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault()
    
    if (e.touches.length === 2 && touchStateRef.current.startDistance) {
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      const distance = Math.hypot(
        touch2.clientX - touch1.clientX,
        touch2.clientY - touch1.clientY
      )
      
      const scale = distance / touchStateRef.current.startDistance
      const newZoom = Math.max(MIN_ZOOM, Math.min(touchStateRef.current.startZoom * scale, MAX_ZOOM))
      setTargetZoom(newZoom)
      
      const centerX = (touch1.clientX + touch2.clientX) / 2
      const centerY = (touch1.clientY + touch2.clientY) / 2
      setTargetPan({
        x: centerX - touchStateRef.current.startX,
        y: centerY - touchStateRef.current.startY
      })
    } else if (e.touches.length === 1 && isPanning) {
      setTargetPan({
        x: e.touches[0].clientX - touchStateRef.current.startX,
        y: e.touches[0].clientY - touchStateRef.current.startY
      })
    }
  }, [isPanning])

  const handleTouchEnd = useCallback(() => {
    setIsPanning(false)
    touchStateRef.current.isPinching = false
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return
      }
      
      if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '=')) {
        e.preventDefault()
        handleZoomIn()
      } else if ((e.ctrlKey || e.metaKey) && e.key === '-') {
        e.preventDefault()
        handleZoomOut()
      } else if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault()
        handleResetView()
      } else if (e.key === 'g' && !e.ctrlKey && !e.metaKey) {
        setShowGrid(prev => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleZoomIn, handleZoomOut, handleResetView])

  const gridOpacity = Math.min(0.5, zoom * 0.3)

  return (
    <div className="relative w-full h-full overflow-hidden bg-background">
      {/* Canvas Area */}
      <div
        ref={containerRef}
        className={`w-full h-full ${isPanning ? 'cursor-grabbing' : 'cursor-default'}`}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onContextMenu={handleContextMenu}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ touchAction: 'none' }}
      >
        {/* Infinite Canvas Surface */}
        <div
          className="absolute"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            width: '10000px',
            height: '10000px',
            left: '-5000px',
            top: '-5000px',
            willChange: 'transform'
          }}
        >
          {/* Grid Background */}
          {showGrid && (
            <div 
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: `
                  radial-gradient(circle, rgba(255,255,255,${gridOpacity * 0.15}) 1px, transparent 1px)
                `,
                backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
                opacity: gridOpacity
              }}
            />
          )}
          
          {/* Content positioned from center */}
          <div 
            className="absolute"
            style={{ left: '5000px', top: '5000px' }}
          >
            {children}
          </div>
        </div>
      </div>

      {/* Zoom Controls */}
      <div className="fixed bottom-16 right-4 z-50 flex flex-col gap-0.5 bg-background/95 backdrop-blur-sm border border-border">
        <button
          onClick={handleZoomIn}
          className="p-2.5 hover:bg-secondary transition-colors"
          title="Zoom In (Ctrl +)"
        >
          <Plus className="w-4 h-4" />
        </button>
        <div className="text-center text-[10px] text-muted-foreground py-1.5 border-y border-border font-mono">
          {Math.round(zoom * 100)}%
        </div>
        <button
          onClick={handleZoomOut}
          className="p-2.5 hover:bg-secondary transition-colors"
          title="Zoom Out (Ctrl -)"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          onClick={handleResetView}
          className="p-2.5 hover:bg-secondary transition-colors border-t border-border"
          title="Reset View (Ctrl 0)"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => setShowGrid(prev => !prev)}
          className={`p-2.5 hover:bg-secondary transition-colors border-t border-border ${showGrid ? 'text-[#00ff88]' : ''}`}
          title="Toggle Grid (G)"
        >
          <Grid3X3 className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Hint */}
      <div className="fixed bottom-16 left-4 z-50 text-[9px] text-muted-foreground bg-background/95 backdrop-blur-sm border border-border px-2 py-1.5 font-mono space-y-0.5">
        <div>SCROLL TO ZOOM</div>
        <div>ALT+DRAG TO PAN</div>
        <div>G TO TOGGLE GRID</div>
      </div>
    </div>
  )
}
