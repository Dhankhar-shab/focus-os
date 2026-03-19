'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Task } from '@/lib/types'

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
  
  // Group future tasks by date
  const tasksByDate = futureTasks.reduce((acc, task) => {
    if (!acc[task.date]) acc[task.date] = []
    acc[task.date].push(task)
    return acc
  }, {} as Record<string, Task[]>)
  
  return (
    <div className="space-y-3">
      {/* Tab Selector */}
      <div className="flex">
        <button
          onClick={() => setActiveTab('completed')}
          className={`flex-1 py-2 text-[10px] tracking-wider uppercase transition-colors ${
            activeTab === 'completed'
              ? 'bg-[#00ff88] text-background font-bold'
              : 'bg-secondary/30 text-muted-foreground hover:bg-secondary/50'
          }`}
        >
          COMPLETED ({completedTasks.length})
        </button>
        <button
          onClick={() => setActiveTab('scheduled')}
          className={`flex-1 py-2 text-[10px] tracking-wider uppercase transition-colors ${
            activeTab === 'scheduled'
              ? 'bg-[#ffaa00] text-background font-bold'
              : 'bg-secondary/30 text-muted-foreground hover:bg-secondary/50'
          }`}
        >
          SCHEDULED ({futureTasks.length})
        </button>
      </div>
      
      {/* Content */}
      <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
        {activeTab === 'completed' ? (
          completedTasks.length === 0 ? (
            <div className="p-4 text-center border border-dashed border-border">
              <p className="text-muted-foreground text-xs">No completed tasks yet</p>
            </div>
          ) : (
            completedTasks.slice(0, 20).map(task => (
              <div 
                key={task.id}
                className="p-3 border border-[#00ff88]/30 bg-[#00ff88]/5"
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] px-1.5 py-0.5 bg-[#00ff88]/20 text-[#00ff88] uppercase tracking-wider">
                    {task.subject}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {formatDate(task.date)}
                  </span>
                </div>
                <p className="text-xs text-foreground/80 line-clamp-2">
                  {task.exact_outcome}
                </p>
              </div>
            ))
          )
        ) : (
          Object.keys(tasksByDate).length === 0 ? (
            <div className="p-4 text-center border border-dashed border-border">
              <p className="text-muted-foreground text-xs">No scheduled tasks</p>
              <p className="text-[10px] text-muted-foreground mt-1">
                Add tasks for future dates
              </p>
            </div>
          ) : (
            Object.entries(tasksByDate)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([date, tasks]) => (
                <div key={date}>
                  <div className="text-[10px] text-[#ffaa00] tracking-wider mb-2 font-bold uppercase">
                    {formatDate(date)}
                  </div>
                  {tasks.map(task => (
                    <div 
                      key={task.id}
                      className="p-3 border border-[#ffaa00]/30 bg-[#ffaa00]/5 mb-2"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] px-1.5 py-0.5 bg-secondary uppercase tracking-wider">
                          {task.subject}
                        </span>
                        {task.time_block_start && (
                          <span className="text-[10px] text-muted-foreground">
                            {task.time_block_start} - {task.time_block_end}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-foreground/80 line-clamp-2">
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
