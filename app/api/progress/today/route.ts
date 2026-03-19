import { NextResponse } from 'next/server'
import { calculateProgress, getTodayDate, seedDemoData } from '@/lib/store'

export async function GET() {
  // Seed demo data on first load
  seedDemoData()
  
  const progress = calculateProgress(getTodayDate())
  return NextResponse.json(progress)
}
