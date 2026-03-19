'use client'

import { ModulePosition } from '@/lib/types'

interface AlignGuidesProps {
  guides: {
    horizontal: number[]
    vertical: number[]
  }
  containerRect: DOMRect | null
}

export function AlignGuides({ guides, containerRect }: AlignGuidesProps) {
  if (!containerRect) return null
  
  return (
    <>
      {/* Horizontal guides */}
      {guides.horizontal.map((y, i) => (
        <div
          key={`h-${i}`}
          className="absolute left-0 right-0 h-px bg-[#00ff88] pointer-events-none z-[100]"
          style={{ top: y }}
        />
      ))}
      
      {/* Vertical guides */}
      {guides.vertical.map((x, i) => (
        <div
          key={`v-${i}`}
          className="absolute top-0 bottom-0 w-px bg-[#00ff88] pointer-events-none z-[100]"
          style={{ left: x }}
        />
      ))}
    </>
  )
}

// Utility function to calculate snap guides
export function calculateSnapGuides(
  draggingModule: { id: string; rect: DOMRect } | null,
  otherModules: { id: string; rect: DOMRect }[],
  threshold: number = 8
): { horizontal: number[]; vertical: number[]; snapX: number | null; snapY: number | null } {
  if (!draggingModule) {
    return { horizontal: [], vertical: [], snapX: null, snapY: null }
  }
  
  const guides: { horizontal: number[]; vertical: number[] } = {
    horizontal: [],
    vertical: []
  }
  
  let snapX: number | null = null
  let snapY: number | null = null
  
  const dragging = draggingModule.rect
  
  for (const other of otherModules) {
    if (other.id === draggingModule.id) continue
    
    const o = other.rect
    
    // Check horizontal alignment (top edges)
    if (Math.abs(dragging.top - o.top) < threshold) {
      guides.horizontal.push(o.top)
      snapY = o.top
    }
    
    // Check horizontal alignment (bottom edges)
    if (Math.abs(dragging.bottom - o.bottom) < threshold) {
      guides.horizontal.push(o.bottom)
      snapY = o.bottom - dragging.height
    }
    
    // Check horizontal alignment (center)
    const dragCenterY = dragging.top + dragging.height / 2
    const otherCenterY = o.top + o.height / 2
    if (Math.abs(dragCenterY - otherCenterY) < threshold) {
      guides.horizontal.push(otherCenterY)
      snapY = otherCenterY - dragging.height / 2
    }
    
    // Check vertical alignment (left edges)
    if (Math.abs(dragging.left - o.left) < threshold) {
      guides.vertical.push(o.left)
      snapX = o.left
    }
    
    // Check vertical alignment (right edges)
    if (Math.abs(dragging.right - o.right) < threshold) {
      guides.vertical.push(o.right)
      snapX = o.right - dragging.width
    }
    
    // Check vertical alignment (center)
    const dragCenterX = dragging.left + dragging.width / 2
    const otherCenterX = o.left + o.width / 2
    if (Math.abs(dragCenterX - otherCenterX) < threshold) {
      guides.vertical.push(otherCenterX)
      snapX = otherCenterX - dragging.width / 2
    }
  }
  
  return { ...guides, snapX, snapY }
}
