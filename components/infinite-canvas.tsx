'use client'

import { useState, useRef, useCallback, useEffect, ReactNode, createContext, useContext } from 'react'
import { Minus, Plus, Maximize2, Grid3X3 } from 'lucide-react'

interface ModuleRect {
  id: string
  x: number
  y: number
  width: number
  height: number
}

interface CanvasContextType {
  zoom: number
  pan: { x: number; y: number }
  getCanvasPoint: (clientX: number, clientY: number) => { x: number; y: number }
  getAllModulePositions: () => ModuleRect[]
  registerModule: (id: string, element: HTMLElement | null) => void
  unregisterModule: (id: string) => void
  setZoomEnabled: (enabled: boolean) => void
}

const CanvasContext = createContext<CanvasContextType | null>(null)

export function useCanvas() {
  const context = useContext(CanvasContext)
  if (!context) {
    throw new Error('useCanvas must be used within InfiniteCanvas')
  }
  return context
}

interface InfiniteCanvasProps {
  children: ReactNode
}

const MIN_ZOOM = 0.25
const MAX_ZOOM = 2.5
const ZOOM_SENSITIVITY = 0.0015
const GRID_SIZE = 20

export function InfiniteCanvas({ children }: InfiniteCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const modulesRef = useRef<Map<string, HTMLElement>>(new Map())
  
  const [zoom, setZoom] = useState(1)
  const [targetZoom, setTargetZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [targetPan, setTargetPan] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const [panStart, setPanStart] = useState({ x: 0, y: 0 })
  const [isLoaded, setIsLoaded] = useState(false)
  const [showGrid, setShowGrid] = useState(true)
  const [zoomEnabled, setZoomEnabled] = useState(true)
  
  const animationRef = useRef<number | null>(null)

  // Smooth animation loop
  useEffect(() => {
    const animate = () => {
      const zoomDiff = targetZoom - zoom
      const panXDiff = targetPan.x - pan.x
      const panYDiff = targetPan.y - pan.y
      
      const threshold = 0.001
      const smoothing = 0.15
      
      if (Math.abs(zoomDiff) > threshold || Math.abs(panXDiff) > 0.5 || Math.abs(panYDiff) > 0.5) {
        setZoom(prev => prev + zoomDiff * smoothing)
        setPan(prev => ({
          x: prev.x + panXDiff * smoothing,
          y: prev.y + panYDiff * smoothing
        }))
        animationRef.current = requestAnimationFrame(animate)
      } else {
        setZoom(targetZoom)
        setPan(targetPan)
      }
    }
    
    animationRef.current = requestAnimationFrame(animate)
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
    }
  }, [targetZoom, targetPan, zoom, pan])

  // Load saved state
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
      } catch { /* ignore */ }
    }
    if (savedGrid !== null) setShowGrid(savedGrid === 'true')
    setIsLoaded(true)
  }, [])

  // Save state (debounced)
  useEffect(() => {
    if (!isLoaded) return
    const timeout = setTimeout(() => {
      localStorage.setItem('canvas-zoom', targetZoom.toString())
      localStorage.setItem('canvas-pan', JSON.stringify(targetPan))
      localStorage.setItem('canvas-grid', showGrid.toString())
    }, 300)
    return () => clearTimeout(timeout)
  }, [targetZoom, targetPan, showGrid, isLoaded])

  // Convert client coordinates to canvas coordinates
  const getCanvasPoint = useCallback((clientX: number, clientY: number) => {
    const container = containerRef.current
    if (!container) return { x: 0, y: 0 }
    
    const rect = container.getBoundingClientRect()
    const x = (clientX - rect.left - pan.x) / zoom
    const y = (clientY - rect.top - pan.y) / zoom
    return { x, y }
  }, [zoom, pan])

  // Get all module positions for alignment
  const getAllModulePositions = useCallback((): ModuleRect[] => {
    const positions: ModuleRect[] = []
    modulesRef.current.forEach((element, id) => {
      const style = element.style
      const x = parseFloat(style.left) || 0
      const y = parseFloat(style.top) || 0
      positions.push({
        id,
        x,
        y,
        width: element.offsetWidth,
        height: element.offsetHeight
      })
    })
    return positions
  }, [])

  const registerModule = useCallback((id: string, element: HTMLElement | null) => {
    if (element) {
      modulesRef.current.set(id, element)
    }
  }, [])

  const unregisterModule = useCallback((id: string) => {
    modulesRef.current.delete(id)
  }, [])

  // Smooth zoom with cursor focus - fixed to prevent shifting
  const handleWheel = useCallback((e: React.WheelEvent) => {
    // Skip if zoom is disabled (hovering over scrollable content)
    if (!zoomEnabled) return
    
    e.preventDefault()
    e.stopPropagation()
    
    const container = containerRef.current
    if (!container) return
    
    const rect = container.getBoundingClientRect()
    
    // Mouse position relative to container
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top
    
    // Current point under cursor in canvas space
    const pointX = (mouseX - targetPan.x) / targetZoom
    const pointY = (mouseY - targetPan.y) / targetZoom
    
    // Calculate new zoom with smooth factor
    const delta = -e.deltaY * ZOOM_SENSITIVITY
    const newZoom = Math.max(MIN_ZOOM, Math.min(targetZoom * (1 + delta), MAX_ZOOM))
    
    if (newZoom === targetZoom) return
    
    // Calculate new pan to keep the point under cursor fixed
    const newPanX = mouseX - pointX * newZoom
    const newPanY = mouseY - pointY * newZoom
    
    setTargetZoom(newZoom)
    setTargetPan({ x: newPanX, y: newPanY })
  }, [targetZoom, targetPan, zoomEnabled])

  // Panning
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Middle mouse, or alt+left click for panning
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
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
      setPan(newPan)
      setTargetPan(newPan)
    }
  }, [isPanning, panStart])

  const handleMouseUp = useCallback(() => {
    setIsPanning(false)
  }, [])

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
  }, [])

  // Touch support for pinch zoom
  const touchRef = useRef<{ 
    startX: number
    startY: number
    startDist?: number
    startZoom: number
    startPan: { x: number; y: number }
  }>({
    startX: 0, 
    startY: 0, 
    startZoom: 1,
    startPan: { x: 0, y: 0 }
  })

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[1].clientX - e.touches[0].clientX
      const dy = e.touches[1].clientY - e.touches[0].clientY
      touchRef.current = {
        startX: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        startY: (e.touches[0].clientY + e.touches[1].clientY) / 2,
        startDist: Math.hypot(dx, dy),
        startZoom: targetZoom,
        startPan: { ...targetPan }
      }
    } else if (e.touches.length === 1) {
      touchRef.current = {
        startX: e.touches[0].clientX - targetPan.x,
        startY: e.touches[0].clientY - targetPan.y,
        startZoom: targetZoom,
        startPan: { ...targetPan }
      }
      setIsPanning(true)
    }
  }, [targetPan, targetZoom])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!zoomEnabled && e.touches.length === 2) return
    
    e.preventDefault()
    
    if (e.touches.length === 2 && touchRef.current.startDist) {
      const dx = e.touches[1].clientX - e.touches[0].clientX
      const dy = e.touches[1].clientY - e.touches[0].clientY
      const dist = Math.hypot(dx, dy)
      const scale = dist / touchRef.current.startDist
      const newZoom = Math.max(MIN_ZOOM, Math.min(touchRef.current.startZoom * scale, MAX_ZOOM))
      
      const centerX = (e.touches[0].clientX + e.touches[1].clientX) / 2
      const centerY = (e.touches[0].clientY + e.touches[1].clientY) / 2
      
      const container = containerRef.current
      if (!container) return
      const rect = container.getBoundingClientRect()
      
      const pointX = (touchRef.current.startX - rect.left - touchRef.current.startPan.x) / touchRef.current.startZoom
      const pointY = (touchRef.current.startY - rect.top - touchRef.current.startPan.y) / touchRef.current.startZoom
      
      const newPanX = centerX - rect.left - pointX * newZoom
      const newPanY = centerY - rect.top - pointY * newZoom
      
      setZoom(newZoom)
      setTargetZoom(newZoom)
      setPan({ x: newPanX, y: newPanY })
      setTargetPan({ x: newPanX, y: newPanY })
    } else if (e.touches.length === 1 && isPanning) {
      const newPan = {
        x: e.touches[0].clientX - touchRef.current.startX,
        y: e.touches[0].clientY - touchRef.current.startY
      }
      setPan(newPan)
      setTargetPan(newPan)
    }
  }, [isPanning, zoomEnabled])

  const handleTouchEnd = useCallback(() => {
    setIsPanning(false)
    touchRef.current.startDist = undefined
  }, [])

  // Zoom controls
  const handleZoomIn = useCallback(() => {
    const container = containerRef.current
    if (!container) return
    
    const rect = container.getBoundingClientRect()
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    
    const newZoom = Math.min(targetZoom * 1.25, MAX_ZOOM)
    const pointX = (centerX - targetPan.x) / targetZoom
    const pointY = (centerY - targetPan.y) / targetZoom
    
    setTargetZoom(newZoom)
    setTargetPan({
      x: centerX - pointX * newZoom,
      y: centerY - pointY * newZoom
    })
  }, [targetZoom, targetPan])

  const handleZoomOut = useCallback(() => {
    const container = containerRef.current
    if (!container) return
    
    const rect = container.getBoundingClientRect()
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    
    const newZoom = Math.max(targetZoom / 1.25, MIN_ZOOM)
    const pointX = (centerX - targetPan.x) / targetZoom
    const pointY = (centerY - targetPan.y) / targetZoom
    
    setTargetZoom(newZoom)
    setTargetPan({
      x: centerX - pointX * newZoom,
      y: centerY - pointY * newZoom
    })
  }, [targetZoom, targetPan])

  const handleResetView = useCallback(() => {
    setTargetZoom(1)
    setTargetPan({ x: 0, y: 0 })
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      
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

  const contextValue: CanvasContextType = {
    zoom,
    pan,
    getCanvasPoint,
    getAllModulePositions,
    registerModule,
    unregisterModule,
    setZoomEnabled
  }

  return (
    <CanvasContext.Provider value={contextValue}>
      <div className="relative w-full h-full overflow-hidden bg-background">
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
          {/* Grid Background - Moves with pan/zoom */}
          {showGrid && (
            <div 
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px)`,
                backgroundSize: `${GRID_SIZE * zoom}px ${GRID_SIZE * zoom}px`,
                backgroundPosition: `${pan.x % (GRID_SIZE * zoom)}px ${pan.y % (GRID_SIZE * zoom)}px`
              }}
            />
          )}
          
          {/* Canvas Content */}
          <div
            ref={contentRef}
            className="absolute origin-top-left canvas-transform"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`
            }}
          >
            {/* Center reference */}
            <div className="absolute w-1 h-1 -translate-x-0.5 -translate-y-0.5 rounded-full bg-muted-foreground/20" />
            {children}
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="fixed bottom-16 right-4 z-50 flex flex-col bg-background/95 backdrop-blur-sm border border-border rounded-sm overflow-hidden shadow-lg">
          <button
            onClick={handleZoomIn}
            className="p-2.5 hover:bg-secondary transition-colors border-b border-border"
            title="Zoom In (Ctrl +)"
          >
            <Plus className="w-4 h-4" />
          </button>
          <div className="text-center text-[10px] text-muted-foreground py-1.5 border-b border-border font-mono bg-secondary/30">
            {Math.round(zoom * 100)}%
          </div>
          <button
            onClick={handleZoomOut}
            className="p-2.5 hover:bg-secondary transition-colors border-b border-border"
            title="Zoom Out (Ctrl -)"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            onClick={handleResetView}
            className="p-2.5 hover:bg-secondary transition-colors border-b border-border"
            title="Reset View (Ctrl 0)"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowGrid(prev => !prev)}
            className={`p-2.5 hover:bg-secondary transition-colors ${showGrid ? 'text-[#00ff88]' : ''}`}
            title="Toggle Grid (G)"
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Hint */}
        <div className="fixed bottom-16 left-4 z-50 text-[9px] text-muted-foreground/70 bg-background/95 backdrop-blur-sm border border-border px-2.5 py-2 space-y-0.5 rounded-sm shadow-lg">
          <div>SCROLL: ZOOM</div>
          <div>ALT+DRAG: PAN</div>
          <div>G: TOGGLE GRID</div>
        </div>
      </div>
    </CanvasContext.Provider>
  )
}
