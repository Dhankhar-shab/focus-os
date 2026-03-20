'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Task } from '@/lib/types'
import { CheckCircle2, Calendar } from 'lucide-react'

const fetcher = (url: string) => fetch(url).then(res => res.json())

interface WorkloadData {
  completed: Task[]
  future: Task[]
  futureDates: string[]
}

export function WorkloadPanel() {
  const { data } = useSWR<WorkloadData>('/api/tasks/workload', fetcher, {
    refreshInterval: 5000
  })
  const [activeTab, setActiveTab] = useState<'completed' | 'scheduled'>('completed')
  
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    const today = new Date()
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    
    if (dateStr === today.toISOString().split('T')[0]) return 'Today'
    if (dateStr === tomorrow.toISOString().split('T')[0]) return 'Tomorrow'
    
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  }
  
  const completedTasks = data?.completed || []
  const futureTasks = data?.future || []
  
  const tasksByDate = futureTasks.reduce((acc, task) => {
    if (!acc[task.date]) acc[task.date] = []
    acc[task.date].push(task)
    return acc
  }, {} as Record<string, Task[]>)
  
  return (
    <div className="space-y-2">
      {/* Tab Selector */}
      <div className="flex gap-0.5">
        <button
          onClick={() => setActiveTab('completed')}
          className={`flex-1 py-1.5 text-[9px] tracking-wider uppercase transition-colors flex items-center justify-center gap-1 ${
            activeTab === 'completed'
              ? 'bg-[#00ff88] text-background font-bold'
              : 'bg-secondary/30 text-muted-foreground hover:bg-secondary/50'
          }`}
        >
          <CheckCircle2 className="w-3 h-3" />
          DONE ({completedTasks.length})
        </button>
        <button
          onClick={() => setActiveTab('scheduled')}
          className={`flex-1 py-1.5 text-[9px] tracking-wider uppercase transition-colors flex items-center justify-center gap-1 ${
            activeTab === 'scheduled'
              ? 'bg-[#ffaa00] text-background font-bold'
              : 'bg-secondary/30 text-muted-foreground hover:bg-secondary/50'
          }`}
        >
          <Calendar className="w-3 h-3" />
          NEXT ({futureTasks.length})
        </button>
      </div>
      
      {/* Content */}
      <div className="max-h-[200px] overflow-y-auto space-y-1.5 pr-1">
        {activeTab === 'completed' ? (
          completedTasks.length === 0 ? (
            <div className="p-3 text-center border border-dashed border-border">
              <p className="text-muted-foreground text-[10px]">No completed tasks</p>
            </div>
          ) : (
            completedTasks.slice(0, 10).map(task => (
              <div 
                key={task.id}
                className="p-2 border border-[#00ff88]/20 bg-[#00ff88]/5"
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-[8px] px-1 py-0.5 bg-[#00ff88]/20 text-[#00ff88] uppercase tracking-wider">
                    {task.subject}
                  </span>
                </div>
                <p className="text-[10px] text-foreground/70 line-clamp-1">
                  {task.exact_outcome}
                </p>
              </div>
            ))
          )
        ) : (
          Object.keys(tasksByDate).length === 0 ? (
            <div className="p-3 text-center border border-dashed border-border">
              <p className="text-muted-foreground text-[10px]">No scheduled tasks</p>
            </div>
          ) : (
            Object.entries(tasksByDate)
              .sort(([a], [b]) => a.localeCompare(b))
              .slice(0, 3)
              .map(([date, tasks]) => (
                <div key={date}>
                  <div className="text-[9px] text-[#ffaa00] tracking-wider mb-1 font-bold uppercase">
                    {formatDate(date)}
                  </div>
                  {tasks.slice(0, 2).map(task => (
                    <div 
                      key={task.id}
                      className="p-2 border border-[#ffaa00]/20 bg-[#ffaa00]/5 mb-1"
                    >
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[8px] px-1 py-0.5 bg-secondary uppercase tracking-wider">
                          {task.subject}
                        </span>
                      </div>
                      <p className="text-[10px] text-foreground/70 line-clamp-1">
                        {task.exact_outcome}
                      </p>
                    </div>
                  ))}
                </div>
              ))
          )
        )}
      </div>
    </div>
  )
}
