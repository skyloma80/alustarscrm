"use client"

import { useEffect, useState } from "react"
import { MainLayout } from "@/components/layout/main-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Calendar,
  Plus,
  ExternalLink,
  Filter,
} from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"

// 任务类型标签映射
const taskTypeLabels: { [key: string]: string } = {
  order_follow_up: '订单跟进',
  payment_reminder: '付款提醒',
  procurement_arrange: '采购安排',
  shipping_arrange: '发货安排',
  logistics_tracking: '物流追踪',
  customer_confirm: '客户确认',
  supplier_follow_up: '供应商跟进',
  project_follow_up: '项目跟进',
  document_prepare: '文档准备',
  custom: '自定义'
}

// 状态标签配置
const statusConfig: { [key: string]: { label: string; color: string } } = {
  pending: { label: '待处理', color: 'bg-yellow-100 text-yellow-800' },
  in_progress: { label: '进行中', color: 'bg-blue-100 text-blue-800' },
  completed: { label: '已完成', color: 'bg-green-100 text-green-800' },
  overdue: { label: '已逾期', color: 'bg-red-100 text-red-800' },
  cancelled: { label: '已取消', color: 'bg-gray-100 text-gray-800' }
}

// 优先级标签配置
const priorityConfig: { [key: string]: { label: string; color: string } } = {
  low: { label: '低', color: 'bg-gray-100 text-gray-700' },
  medium: { label: '中', color: 'bg-blue-100 text-blue-700' },
  high: { label: '高', color: 'bg-orange-100 text-orange-700' },
  urgent: { label: '紧急', color: 'bg-red-100 text-red-700' }
}

export default function TasksPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [tasks, setTasks] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState<string>('all')

  // 加载任务列表和统计
  useEffect(() => {
    loadTasks()
    loadStats()
  }, [activeFilter])

  const loadTasks = async () => {
    setLoading(true)
    try {
      let url = '/api/tasks?limit=100'
      
      // 添加筛选条件
      if (activeFilter !== 'all') {
        if (['pending', 'in_progress', 'overdue', 'completed'].includes(activeFilter)) {
          url += `&status=${activeFilter}`
        } else if (activeFilter === 'urgent') {
          url += '&priority=urgent&status=pending'
        } else if (activeFilter === 'high') {
          url += '&priority=high&status=pending'
        }
      }

      const res = await fetch(url)
      const data = await res.json()
      
      if (res.ok) {
        setTasks(data.tasks || [])
      } else {
        toast({
          title: "加载失败",
          description: data.error || "无法加载任务列表",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error('加载任务失败:', error)
      toast({
        title: "加载失败",
        description: "网络错误",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const loadStats = async () => {
    try {
      const res = await fetch('/api/tasks/stats')
      const data = await res.json()
      
      if (res.ok) {
        setStats(data)
      }
    } catch (error) {
      console.error('加载统计失败:', error)
    }
  }

  // 标记任务完成
  const markAsCompleted = async (taskId: string) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' })
      })

      if (res.ok) {
        toast({
          title: "任务已完成",
          description: "任务状态已更新"
        })
        loadTasks()
        loadStats()
      } else {
        const data = await res.json()
        toast({
          title: "更新失败",
          description: data.error,
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error('更新任务失败:', error)
      toast({
        title: "更新失败",
        description: "网络错误",
        variant: "destructive"
      })
    }
  }

  // 格式化日期并显示提示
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

  // 统计卡片
  const statsCards = stats ? [
    {
      label: '待处理',
      value: stats.byStatus.pending,
      icon: Clock,
      color: 'bg-yellow-100 text-yellow-700'
    },
    {
      label: '进行中',
      value: stats.byStatus.in_progress,
      icon: AlertCircle,
      color: 'bg-blue-100 text-blue-700'
    },
    {
      label: '已逾期',
      value: stats.byStatus.overdue,
      icon: AlertCircle,
      color: 'bg-red-100 text-red-700'
    },
    {
      label: '已完成',
      value: stats.byStatus.completed,
      icon: CheckCircle2,
      color: 'bg-green-100 text-green-700'
    }
  ] : []

  return (
    <MainLayout>
      <div className="flex flex-col w-full max-w-7xl mx-auto space-y-6">
        {/* 页面标题 */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">任务管理</h1>
            <p className="text-sm text-muted-foreground mt-1">
              查看和管理所有待办任务
            </p>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            新建任务
          </Button>
        </div>

        {/* 统计卡片 */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {statsCards.map((stat) => {
              const Icon = stat.icon
              return (
                <Card key={stat.label}>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className={cn("p-3 rounded-full", stat.color)}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{stat.label}</p>
                        <p className="text-2xl font-bold">{stat.value}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        {/* 筛选标签 */}
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={activeFilter === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveFilter('all')}
          >
            全部
          </Button>
          <Button
            variant={activeFilter === 'pending' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveFilter('pending')}
          >
            待处理
          </Button>
          <Button
            variant={activeFilter === 'in_progress' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveFilter('in_progress')}
          >
            进行中
          </Button>
          <Button
            variant={activeFilter === 'overdue' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveFilter('overdue')}
          >
            已逾期
          </Button>
          <Button
            variant={activeFilter === 'urgent' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveFilter('urgent')}
          >
            紧急
          </Button>
        </div>

        {/* 任务列表 */}
        <Card>
          <CardHeader>
            <CardTitle>任务列表</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">
                加载中...
              </div>
            ) : tasks.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                暂无任务
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>任务标题</TableHead>
                      <TableHead>类型</TableHead>
                      <TableHead>关联对象</TableHead>
                      <TableHead>优先级</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead>到期日期</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tasks.map((task) => (
                      <TableRow key={task.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{task.title}</p>
                            {task.description && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {task.description}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {taskTypeLabels[task.task_type] || task.task_type}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {task.ref_number ? (
                            <Link 
                              href={task.action_url || '#'}
                              className="text-primary hover:underline flex items-center gap-1"
                            >
                              {task.ref_number}
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge className={priorityConfig[task.priority]?.color}>
                            {priorityConfig[task.priority]?.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={statusConfig[task.status]?.color}>
                            {statusConfig[task.status]?.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {formatDueDate(task.due_date)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-2 justify-end">
                            {task.status === 'pending' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => markAsCompleted(task.id)}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </Button>
                            )}
                            {task.action_url && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => router.push(task.action_url)}
                              >
                                <ExternalLink className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
