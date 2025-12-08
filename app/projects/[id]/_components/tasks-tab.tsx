"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ExternalLink, Plus, CheckCircle2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface TasksTabProps {
  projectId: string
}

export default function TasksTab({ projectId }: TasksTabProps) {
  const router = useRouter()
  const [tasks, setTasks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadTasks()
  }, [projectId])

  const loadTasks = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/tasks?ref_type=project&ref_id=${projectId}&limit=50`)
      const data = await res.json()
      
      if (res.ok) {
        setTasks(data.tasks || [])
      }
    } catch (error) {
      console.error('加载任务失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDueDate = (due_date: string) => {
    if (!due_date) return '-'
    
    const today = new Date().toISOString().split('T')[0]
    const dueDate = new Date(due_date)
    const todayDate = new Date(today)
    
    const diffDays = Math.floor((dueDate.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24))
    const formattedDate = new Date(due_date).toLocaleDateString('zh-CN')
    
    if (diffDays < 0) {
      return <span className="text-red-600 font-medium">{formattedDate} (逾期)</span>
    } else if (diffDays === 0) {
      return <span className="text-orange-600 font-medium">{formattedDate} (今天)</span>
    } else if (diffDays <= 3) {
      return <span className="text-yellow-600 font-medium">{formattedDate} ({diffDays}天后)</span>
    } else {
      return formattedDate
    }
  }

  const statusConfig: { [key: string]: { label: string; color: string } } = {
    pending: { label: '待处理', color: 'bg-yellow-100 text-yellow-800' },
    in_progress: { label: '进行中', color: 'bg-blue-100 text-blue-800' },
    completed: { label: '已完成', color: 'bg-green-100 text-green-800' },
    overdue: { label: '已逾期', color: 'bg-red-100 text-red-800' }
  }

  const priorityConfig: { [key: string]: { label: string; color: string } } = {
    low: { label: '低', color: 'bg-gray-100 text-gray-700' },
    medium: { label: '中', color: 'bg-blue-100 text-blue-700' },
    high: { label: '高', color: 'bg-orange-100 text-orange-700' },
    urgent: { label: '紧急', color: 'bg-red-100 text-red-700' }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>项目任务</CardTitle>
        <Link href="/tasks">
          <Button size="sm" variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            查看全部任务
          </Button>
        </Link>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">加载中...</div>
        ) : tasks.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            暂无任务
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer"
                onClick={() => task.action_url && router.push(task.action_url)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2">
                    <p className="font-medium text-sm">{task.title}</p>
                  </div>
                  {task.description && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {task.description}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <Badge className={statusConfig[task.status]?.color} variant="outline">
                      {statusConfig[task.status]?.label}
                    </Badge>
                    <Badge className={priorityConfig[task.priority]?.color}>
                      {priorityConfig[task.priority]?.label}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDueDate(task.due_date)}
                    </span>
                  </div>
                </div>
                {task.action_url && (
                  <ExternalLink className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}


