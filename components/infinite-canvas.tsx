'use client'

import { useState, useRef, useCallback, useEffect, ReactNode, createContext, useContext } from 'react'
import { Minus, Plus, Maximize2, Grid3X3 } from 'lucide-react'

interface CanvasContextType {
  zoom: number
  pan: { x: number; y: number }
  getCanvasPoint: (clientX: number, clientY: number) => { x: number; y: number }
  getAllModulePositions: () => Array<{ id: string; x: number; y: number; width: number; height: number }>
  registerModule: (id: string, element: HTMLElement | null) => void
  unregisterModule: (id: string) => void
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
const ZOOM_FACTOR = 0.08
const GRID_SIZE = 20

export function InfiniteCanvas({ children }: InfiniteCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const modulesRef = useRef<Map<string, HTMLElement>>(new Map())
  
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const [panStart, setPanStart] = useState({ x: 0, y: 0 })
  const [isLoaded, setIsLoaded] = useState(false)
  const [showGrid, setShowGrid] = useState(true)

  // Load saved state
  useEffect(() => {
    const savedZoom = localStorage.getItem('canvas-zoom')
    const savedPan = localStorage.getItem('canvas-pan')
    const savedGrid = localStorage.getItem('canvas-grid')
    
    if (savedZoom) setZoom(parseFloat(savedZoom))
    if (savedPan) {
      try {
        setPan(JSON.parse(savedPan))
      } catch { /* ignore */ }
    }
    if (savedGrid !== null) setShowGrid(savedGrid === 'true')
    setIsLoaded(true)
  }, [])

  // Save state (debounced)
  useEffect(() => {
    if (!isLoaded) return
    const timeout = setTimeout(() => {
      localStorage.setItem('canvas-zoom', zoom.toString())
      localStorage.setItem('canvas-pan', JSON.stringify(pan))
      localStorage.setItem('canvas-grid', showGrid.toString())
    }, 200)
    return () => clearTimeout(timeout)
  }, [zoom, pan, showGrid, isLoaded])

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
  const getAllModulePositions = useCallback(() => {
    const positions: Array<{ id: string; x: number; y: number; width: number; height: number }> = []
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

  // Smooth zoom with cursor focus
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    
    const container = containerRef.current
    if (!container) return
    
    const rect = container.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top
    
    // Calculate new zoom
    const direction = e.deltaY > 0 ? -1 : 1
    const newZoom = Math.max(MIN_ZOOM, Math.min(zoom * (1 + direction * ZOOM_FACTOR), MAX_ZOOM))
    
    if (newZoom === zoom) return
    
    // Calculate the point under the cursor before zoom
    const pointBeforeX = (mouseX - pan.x) / zoom
    const pointBeforeY = (mouseY - pan.y) / zoom
    
    // Calculate where that point would be after zoom
    const pointAfterX = pointBeforeX * newZoom
    const pointAfterY = pointBeforeY * newZoom
    
    // Adjust pan to keep the point under the cursor
    const newPanX = mouseX - pointAfterX
    const newPanY = mouseY - pointAfterY
    
    setZoom(newZoom)
    setPan({ x: newPanX, y: newPanY })
  }, [zoom, pan])

  // Panning
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Middle mouse, right click, or alt+left click
    if (e.button === 1 || e.button === 2 || (e.button === 0 && e.altKey)) {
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

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
  }, [])

  // Touch support
  const touchRef = useRef<{ startX: number; startY: number; startDist?: number; startZoom: number }>({
    startX: 0, startY: 0, startZoom: 1
  })

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[1].clientX - e.touches[0].clientX
      const dy = e.touches[1].clientY - e.touches[0].clientY
      touchRef.current = {
        startX: (e.touches[0].clientX + e.touches[1].clientX) / 2 - pan.x,
        startY: (e.touches[0].clientY + e.touches[1].clientY) / 2 - pan.y,
        startDist: Math.hypot(dx, dy),
        startZoom: zoom
      }
    } else if (e.touches.length === 1) {
      touchRef.current = {
        startX: e.touches[0].clientX - pan.x,
        startY: e.touches[0].clientY - pan.y,
        startZoom: zoom
      }
      setIsPanning(true)
    }
  }, [pan, zoom])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault()
    
    if (e.touches.length === 2 && touchRef.current.startDist) {
      const dx = e.touches[1].clientX - e.touches[0].clientX
      const dy = e.touches[1].clientY - e.touches[0].clientY
      const dist = Math.hypot(dx, dy)
      const scale = dist / touchRef.current.startDist
      const newZoom = Math.max(MIN_ZOOM, Math.min(touchRef.current.startZoom * scale, MAX_ZOOM))
      
      setZoom(newZoom)
      setPan({
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2 - touchRef.current.startX,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2 - touchRef.current.startY
      })
    } else if (e.touches.length === 1 && isPanning) {
      setPan({
        x: e.touches[0].clientX - touchRef.current.startX,
        y: e.touches[0].clientY - touchRef.current.startY
      })
    }
  }, [isPanning])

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
    
    const newZoom = Math.min(zoom * 1.25, MAX_ZOOM)
    const pointX = (centerX - pan.x) / zoom
    const pointY = (centerY - pan.y) / zoom
    
    setZoom(newZoom)
    setPan({
      x: centerX - pointX * newZoom,
      y: centerY - pointY * newZoom
    })
  }, [zoom, pan])

  const handleZoomOut = useCallback(() => {
    const container = containerRef.current
    if (!container) return
    
    const rect = container.getBoundingClientRect()
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    
    const newZoom = Math.max(zoom / 1.25, MIN_ZOOM)
    const pointX = (centerX - pan.x) / zoom
    const pointY = (centerY - pan.y) / zoom
    
    setZoom(newZoom)
    setPan({
      x: centerX - pointX * newZoom,
      y: centerY - pointY * newZoom
    })
  }, [zoom, pan])

  const handleResetView = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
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
    unregisterModule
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
          {/* Grid Background - Fixed to viewport */}
          {showGrid && (
            <div 
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)`,
                backgroundSize: `${GRID_SIZE * zoom}px ${GRID_SIZE * zoom}px`,
                backgroundPosition: `${pan.x % (GRID_SIZE * zoom)}px ${pan.y % (GRID_SIZE * zoom)}px`
              }}
            />
          )}
          
          {/* Canvas Content */}
          <div
            ref={contentRef}
            className="absolute origin-top-left"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              willChange: 'transform'
            }}
          >
            {/* Center point marker for reference */}
            <div className="absolute w-2 h-2 -translate-x-1 -translate-y-1 rounded-full bg-muted-foreground/20" />
            {children}
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="fixed bottom-16 right-4 z-50 flex flex-col bg-background/95 backdrop-blur-sm border border-border rounded-sm overflow-hidden">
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
        <div className="fixed bottom-16 left-4 z-50 text-[9px] text-muted-foreground/70 bg-background/95 backdrop-blur-sm border border-border px-2.5 py-2 font-mono space-y-0.5 rounded-sm">
          <div>SCROLL: ZOOM</div>
          <div>ALT+DRAG: PAN</div>
          <div>G: TOGGLE GRID</div>
        </div>
      </div>
    </CanvasContext.Provider>
  )
}
