"use client"

import { useEffect, useState, useRef } from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MainLayout } from "@/components/layout/main-layout"
import {
  Briefcase,
  Users,
  CheckSquare,
  DollarSign,
  ChevronRight,
  Calendar,
  Plus,
  AlertCircle,
  Clock,
  Calendar as CalendarIcon,
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"

// 统计数据将从API动态加载


export default function DashboardPage() {
  const { user } = useAuth()
  const router = useRouter()
  const userName = user?.firstName || "John"
  
  // 数据状态
  const [upcomingTasks, setUpcomingTasks] = useState<any[]>([])
  const [taskStats, setTaskStats] = useState<any>(null)
  const [dashboardStats, setDashboardStats] = useState<any>(null)
  const [revenueData, setRevenueData] = useState<any[]>([])
  const [recentProjects, setRecentProjects] = useState<any[]>([])
  const [recentActivities, setRecentActivities] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  // 防止重复调用
  const hasLoadedRef = useRef(false)
  
  // 加载所有数据
  useEffect(() => {
    // 避免 StrictMode 导致的重复调用
    if (hasLoadedRef.current) return
    hasLoadedRef.current = true
    
    loadAllData()
  }, [])
  
  const loadAllData = async () => {
    setLoading(true)
    await Promise.all([
      loadUpcomingTasks(),
      loadTaskStats(),
      loadDashboardStats(),
      loadRevenueData(),
      loadRecentProjects(),
      loadRecentActivities(),
    ])
    setLoading(false)
  }
  
  const loadUpcomingTasks = async () => {
    try {
      // 获取前10个待办任务（按到期日期排序）
      const res = await fetch('/api/tasks?status=pending&limit=10')
      const data = await res.json()
      
      if (res.ok && data.tasks) {
        // 转换为UI所需格式
        const formattedTasks = data.tasks.slice(0, 3).map((task: any) => {
          const dueDate = task.due_date ? new Date(task.due_date) : null
          const today = new Date()
          today.setHours(0, 0, 0, 0)
          
          let icon = CalendarIcon
          let iconColor = "text-blue-600 dark:text-blue-400"
          let bgColor = "bg-blue-100 dark:bg-blue-900/30"
          let dueText = task.due_date ? new Date(task.due_date).toLocaleDateString('zh-CN') : '无截止日期'
          
          if (dueDate) {
            const diffDays = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
            
            if (diffDays < 0) {
              icon = AlertCircle
              iconColor = "text-red-600 dark:text-red-400"
              bgColor = "bg-red-100 dark:bg-red-900/30"
              dueText = '已逾期'
            } else if (diffDays === 0) {
              icon = AlertCircle
              iconColor = "text-red-600 dark:text-red-400"
              bgColor = "bg-red-100 dark:bg-red-900/30"
              dueText = '今天到期'
            } else if (diffDays === 1) {
              icon = Clock
              iconColor = "text-yellow-600 dark:text-yellow-400"
              bgColor = "bg-yellow-100 dark:bg-yellow-900/30"
              dueText = '明天到期'
            } else if (diffDays <= 7) {
              icon = Clock
              iconColor = "text-yellow-600 dark:text-yellow-400"
              bgColor = "bg-yellow-100 dark:bg-yellow-900/30"
              dueText = `${diffDays}天后到期`
            }
          }
          
          return {
            id: task.id,
            title: task.title,
            due: dueText,
            icon,
            iconColor,
            bgColor,
            action_url: task.action_url
          }
        })
        
        setUpcomingTasks(formattedTasks)
      }
    } catch (error) {
      console.error('加载待办任务失败:', error)
    }
  }
  
  const loadTaskStats = async () => {
    try {
      const res = await fetch('/api/tasks/stats')
      const data = await res.json()
      
      if (res.ok) {
        setTaskStats(data)
      }
    } catch (error) {
      console.error('加载任务统计失败:', error)
    }
  }
  
  const loadDashboardStats = async () => {
    try {
      const res = await fetch('/api/dashboard/stats')
      const data = await res.json()
      
      if (res.ok) {
        setDashboardStats(data)
      }
    } catch (error) {
      console.error('加载仪表板统计失败:', error)
    }
  }
  
  const loadRevenueData = async () => {
    try {
      const res = await fetch('/api/dashboard/revenue')
      const data = await res.json()
      
      if (res.ok) {
        setRevenueData(data)
      }
    } catch (error) {
      console.error('加载收入数据失败:', error)
    }
  }
  
  const loadRecentProjects = async () => {
    try {
      const res = await fetch('/api/dashboard/projects')
      const data = await res.json()
      
      if (res.ok) {
        setRecentProjects(data)
      }
    } catch (error) {
      console.error('加载最近项目失败:', error)
    }
  }
  
  const loadRecentActivities = async () => {
    try {
      const res = await fetch('/api/dashboard/activities')
      const data = await res.json()
      
      if (res.ok) {
        setRecentActivities(data)
      }
    } catch (error) {
      console.error('加载最近活动失败:', error)
    }
  }

  // 格式化货币
  const formatRevenue = (amount: number) => {
    if (amount >= 1000000) {
      return `$${(amount / 1000000).toFixed(1)}M`
    } else if (amount >= 1000) {
      return `$${(amount / 1000).toFixed(0)}k`
    } else {
      return `$${amount.toFixed(0)}`
    }
  }
  
  // 动态生成统计数据
  const statsData = [
    {
      label: "Active Projects",
      value: dashboardStats?.activeProjects?.toString() || "0",
      icon: Briefcase,
      iconColor: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-100 dark:bg-blue-900/30",
    },
    {
      label: "New Customers",
      value: dashboardStats?.newCustomers?.toString() || "0",
      icon: Users,
      iconColor: "text-green-600 dark:text-green-400",
      bgColor: "bg-green-100 dark:bg-green-900/30",
    },
    {
      label: "Pending Tasks",
      value: dashboardStats?.pendingTasks?.toString() || "0",
      icon: CheckSquare,
      iconColor: "text-yellow-600 dark:text-yellow-400",
      bgColor: "bg-yellow-100 dark:bg-yellow-900/30",
    },
    {
      label: "Revenue",
      value: dashboardStats?.revenue ? formatRevenue(dashboardStats.revenue) : "$0",
      icon: DollarSign,
      iconColor: "text-purple-600 dark:text-purple-400",
      bgColor: "bg-purple-100 dark:bg-purple-900/30",
    },
  ]

  return (
    <MainLayout>
      <div className="flex flex-col w-full max-w-7xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div className="flex min-w-72 flex-col gap-3">
            <h1 className="text-3xl font-bold leading-tight tracking-tight">Dashboard</h1>
            <p className="text-sm font-normal leading-normal text-muted-foreground">
              Welcome back, {userName}. Here's what's happening with your business today.
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="gap-2">
              <Calendar className="h-4 w-4" />
              <span>Last 30 Days</span>
            </Button>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              <span>New</span>
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statsData.map((stat) => {
            const Icon = stat.icon
            return (
              <Card key={stat.label}>
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className={cn("flex size-12 items-center justify-center rounded-full", stat.bgColor)}>
                      <Icon className={cn("text-xl", stat.iconColor)} />
                    </div>
                    <div className="flex flex-col">
                      <p className="text-sm font-normal leading-normal text-muted-foreground">{stat.label}</p>
                      <p className="text-2xl font-bold leading-tight tracking-[-0.015em]">{stat.value}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Charts and Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column (2/3 width) */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {/* Revenue Chart */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-4">
                <CardTitle className="text-lg font-bold leading-tight tracking-[-0.015em]">
                  Revenue Overview
                </CardTitle>
                <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-primary">
                  <span>View Report</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                {revenueData.length === 0 && !loading ? (
                  <div className="h-64 flex items-center justify-center text-muted-foreground">
                    暂无收入数据
                  </div>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={revenueData}>
                      <defs>
                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis
                        dataKey="month"
                        className="text-xs text-muted-foreground"
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        className="text-xs text-muted-foreground"
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => `$${value / 1000}k`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "0.5rem",
                        }}
                        formatter={(value: number) => [`$${value.toLocaleString()}`, "Revenue"]}
                      />
                      <Area
                        type="monotone"
                        dataKey="value"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorValue)"
                      />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Projects */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-4">
                <CardTitle className="text-lg font-bold leading-tight tracking-[-0.015em]">
                  Recent Projects
                </CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="gap-2 text-muted-foreground hover:text-primary"
                  onClick={() => router.push('/projects')}
                >
                  <span>View All</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {recentProjects.length === 0 && !loading ? (
                  <div className="py-8 text-center text-muted-foreground">
                    暂无项目数据
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-left py-3 font-semibold">Project</TableHead>
                          <TableHead className="text-left py-3 font-semibold">Customer</TableHead>
                          <TableHead className="text-left py-3 font-semibold">Status</TableHead>
                          <TableHead className="text-right py-3 font-semibold">Value</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recentProjects.map((project, index) => (
                        <TableRow
                          key={project.pid}
                          className={cn(
                            "border-b border-border",
                            index === recentProjects.length - 1 && "border-b-0"
                          )}
                        >
                          <TableCell className="py-4">
                            <p className="font-medium">{project.name}</p>
                            <p className="text-xs text-muted-foreground">{project.pid}</p>
                          </TableCell>
                          <TableCell className="py-4">{project.customer}</TableCell>
                          <TableCell className="py-4">
                            <Badge className={cn("rounded-full", project.statusColor)} variant="outline">
                              {project.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-4 text-right font-medium">{project.value}</TableCell>
                        </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column (1/3 width) */}
          <div className="lg:col-span-1 flex flex-col gap-6">
            {/* Recent Activity */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-4">
                <CardTitle className="text-lg font-bold leading-tight tracking-[-0.015em]">
                  Recent Activity
                </CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="gap-2 text-muted-foreground hover:text-primary"
                  onClick={() => router.push('/activities')}
                >
                  <span>View All</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                {recentActivities.length === 0 && !loading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    暂无活动记录
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {recentActivities.map((activity, index) => (
                    <div key={index} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div className={cn("w-2 h-2 rounded-full", activity.color)} />
                        {index < recentActivities.length - 1 && (
                          <div className="w-px flex-1 bg-border mt-2" />
                        )}
                      </div>
                      <div className={cn("flex-1", index < recentActivities.length - 1 && "pb-4")}>
                        <p className="text-sm font-medium">{activity.title}</p>
                        <p className="text-xs text-muted-foreground mt-1">{activity.time}</p>
                      </div>
                    </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Upcoming Tasks */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-4">
                <CardTitle className="text-lg font-bold leading-tight tracking-[-0.015em]">
                  Upcoming Tasks
                </CardTitle>
                <Link href="/tasks">
                  <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-primary">
                    <span>View All</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {upcomingTasks.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    暂无待办任务
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {upcomingTasks.map((task, index) => {
                      const Icon = task.icon
                      return (
                        <div 
                          key={task.id} 
                          className="flex items-start gap-3 cursor-pointer hover:bg-muted/50 p-2 rounded-lg -m-2"
                          onClick={() => task.action_url && router.push(task.action_url)}
                        >
                          <div className={cn("flex size-8 items-center justify-center rounded-full flex-shrink-0", task.bgColor)}>
                            <Icon className={cn("text-base", task.iconColor)} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{task.title}</p>
                            <p className="text-xs text-muted-foreground mt-1">{task.due}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
