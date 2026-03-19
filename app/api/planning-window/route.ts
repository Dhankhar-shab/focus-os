import { NextResponse } from 'next/server'
import { isPlanningWindowOpen } from '@/lib/store'

export async function GET() {
  return NextResponse.json({ open: isPlanningWindowOpen() })
}
