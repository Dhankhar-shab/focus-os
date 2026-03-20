'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Task } from '@/lib/types'
import { CheckCircle2, Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'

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
    <div className="space-y-3">
      {/* Tab Selector */}
      <div className="flex gap-1 p-1 bg-secondary/50 rounded-2xl">
        <button
          onClick={() => setActiveTab('completed')}
          className={cn(
            "flex-1 py-2 rounded-xl text-xs font-medium transition-apple press-effect flex items-center justify-center gap-1.5",
            activeTab === 'completed'
              ? "bg-success text-white shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Done ({completedTasks.length})
        </button>
        <button
          onClick={() => setActiveTab('scheduled')}
          className={cn(
            "flex-1 py-2 rounded-xl text-xs font-medium transition-apple press-effect flex items-center justify-center gap-1.5",
            activeTab === 'scheduled'
              ? "bg-warning text-white shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Calendar className="w-3.5 h-3.5" />
          Upcoming ({futureTasks.length})
        </button>
      </div>
      
      {/* Content */}
      <div className="max-h-[160px] overflow-y-auto space-y-2 pr-1">
        {activeTab === 'completed' ? (
          completedTasks.length === 0 ? (
            <div className="py-8 text-center animate-fade-in">
              <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-muted-foreground/30" />
              <p className="text-muted-foreground text-xs">No completed tasks yet</p>
            </div>
          ) : (
            completedTasks.slice(0, 10).map((task, i) => (
              <div 
                key={task.id}
                className="p-3 rounded-xl bg-success/5 border border-success/10 animate-fade-in"
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-success/10 text-success font-medium">
                    {task.subject}
                  </span>
                </div>
                <p className="text-xs text-foreground/80 line-clamp-1">
                  {task.exact_outcome}
                </p>
              </div>
            ))
          )
        ) : (
          Object.keys(tasksByDate).length === 0 ? (
            <div className="py-8 text-center animate-fade-in">
              <Calendar className="w-8 h-8 mx-auto mb-2 text-muted-foreground/30" />
              <p className="text-muted-foreground text-xs">No upcoming tasks</p>
            </div>
          ) : (
            Object.entries(tasksByDate)
              .sort(([a], [b]) => a.localeCompare(b))
              .slice(0, 3)
              .map(([date, tasks], groupIndex) => (
                <div key={date} className="animate-fade-in" style={{ animationDelay: `${groupIndex * 0.1}s` }}>
                  <div className="text-[10px] text-warning font-semibold mb-1.5 uppercase tracking-wider">
                    {formatDate(date)}
                  </div>
                  {tasks.slice(0, 2).map((task, i) => (
                    <div 
                      key={task.id}
                      className="p-3 rounded-xl bg-warning/5 border border-warning/10 mb-1.5"
                      style={{ animationDelay: `${(groupIndex * 0.1) + (i * 0.05)}s` }}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-foreground/70 font-medium">
                          {task.subject}
                        </span>
                      </div>
                      <p className="text-xs text-foreground/80 line-clamp-1">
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
