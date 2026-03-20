import { NextResponse } from 'next/server'
import { isPlanningWindowOpen } from '@/lib/store'

// Force rebuild - JSON-based storage
export async function GET() {
  return NextResponse.json({ open: isPlanningWindowOpen() })
}
