"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Search, Plus, ChevronLeft, ChevronRight, FileSpreadsheet } from "lucide-react"
import { format } from "date-fns"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
  confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  in_production: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  ready_to_ship: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  shipped: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
  delivered: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  completed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
}

const statusLabels: Record<string, string> = {
  draft: "草稿",
  confirmed: "已确认",
  in_production: "生产中",
  ready_to_ship: "待发货",
  shipped: "已发货",
  delivered: "已交付",
  completed: "已完成",
  cancelled: "已取消",
}

export default function OrdersPage() {
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [orders, setOrders] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  
  // Filters
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [customerFilter, setCustomerFilter] = useState("all")
  const [projectFilter, setProjectFilter] = useState("all")
  
  // Pagination
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const totalPages = Math.ceil(total / pageSize)

  // Filter Options
  const [customers, setCustomers] = useState<any[]>([])
  const [projects, setProjects] = useState<any[]>([])

  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    loadFilterOptions()
  }, [])

  useEffect(() => {
    loadOrders()
  }, [search, statusFilter, customerFilter, projectFilter, page])

  const loadFilterOptions = async () => {
    // Load customers
    const { data: customersData } = await supabase
      .from('customers')
      .select('id, name')
      .order('name')
    
    if (customersData) {
      setCustomers(customersData)
    }

    // Load projects
    const { data: projectsData } = await supabase
      .from('projects')
      .select('id, name')
      .order('name')
    
    if (projectsData) {
      setProjects(projectsData)
    }
  }

  const loadOrders = async () => {
    try {
      setLoading(true)
      
      // Build query params
      const params = new URLSearchParams()
      if (search) params.append('search', search)
      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (customerFilter !== 'all') params.append('customer_id', customerFilter)
      if (projectFilter !== 'all') params.append('project_id', projectFilter)
      params.append('page', page.toString())
      params.append('limit', pageSize.toString())

      const response = await fetch(`/api/orders?${params.toString()}`)
      const data = await response.json()

      if (data.success) {
        setOrders(data.orders || [])
        setTotal(data.pagination?.total || 0)
      } else {
        toast({
          title: "加载失败",
          description: data.error || "无法加载订单列表",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error loading orders:", error)
      toast({
        title: "加载失败",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const getCurrencySymbol = (curr: string) => {
    const symbols: { [key: string]: string } = {
      'USD': '$',
      'CNY': '¥',
      'EUR': '€',
      'GBP': '£',
      'JPY': '¥',
      'HKD': 'HK$',
    }
    return symbols[curr] || curr
  }

  return (
    <MainLayout>
      <div className="p-4 sm:p-6">
        {/* Header */}
        <div className="mb-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold">销售订单</h1>
              <p className="text-muted-foreground mt-1 text-sm">管理所有销售订单</p>
            </div>
            <Button onClick={() => router.push('/orders/new')} size="sm">
              <Plus className="mr-1.5 h-4 w-4" />
              新建
            </Button>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex gap-2 flex-wrap mb-4">
          {[
            { value: "all", label: "全部" },
            { value: "draft", label: "草稿" },
            { value: "confirmed", label: "已确认" },
            { value: "in_production", label: "生产中" },
            { value: "ready_to_ship", label: "待发货" },
            { value: "shipped", label: "已发货" },
            { value: "delivered", label: "已交付" },
            { value: "completed", label: "已完成" },
          ].map((status) => (
            <Button
              key={status.value}
              variant={statusFilter === status.value ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setStatusFilter(status.value)
                setPage(1)
              }}
            >
              {status.label}
            </Button>
          ))}
        </div>

        {/* Table */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>订单列表</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {/* Filters */}
            <div className="pb-4 mb-4 border-b">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="搜索订单号或客户名称..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value)
                      setPage(1)
                    }}
                    className="pl-10"
                  />
                </div>
                <Select
                  value={customerFilter}
                  onValueChange={(value) => {
                    setCustomerFilter(value)
                    setPage(1)
                  }}
                >
                  <SelectTrigger className="w-full lg:w-[180px]">
                    <SelectValue placeholder="筛选客户" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部客户</SelectItem>
                    {customers.map((customer) => (
                      <SelectItem key={customer.id} value={customer.id}>
                        {customer.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={projectFilter}
                  onValueChange={(value) => {
                    setProjectFilter(value)
                    setPage(1)
                  }}
                >
                  <SelectTrigger className="w-full lg:w-[180px]">
                    <SelectValue placeholder="筛选项目" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部项目</SelectItem>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={exporting || orders.length === 0}
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  导出
                </Button>
              </div>
            </div>
            
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-semibold">订单号</TableHead>
                  <TableHead className="font-semibold">客户</TableHead>
                  <TableHead className="font-semibold">项目</TableHead>
                  <TableHead className="font-semibold">订单日期</TableHead>
                  <TableHead className="font-semibold">预计交货</TableHead>
                  <TableHead className="text-right font-semibold">订单金额</TableHead>
                  <TableHead className="font-semibold">状态</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12">
                      <div className="flex flex-col items-center gap-2">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        <p className="text-muted-foreground">加载中...</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : orders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12">
                      <p className="text-muted-foreground">暂无订单数据</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  orders.map((order) => (
                    <TableRow 
                      key={order.id}
                      className="hover:bg-muted/50 cursor-pointer"
                      onClick={() => router.push(`/orders/${order.id}`)}
                    >
                      <TableCell className="font-medium">
                        {order.order_number}
                      </TableCell>
                      <TableCell>
                        {order.customer_name || "-"}
                      </TableCell>
                      <TableCell>
                        {order.projects?.name || "-"}
                      </TableCell>
                    <TableCell>
                      {order.order_date ? format(new Date(order.order_date), "yyyy-MM-dd") : "-"}
                    </TableCell>
                    <TableCell>
                      {order.expected_delivery_date
                        ? format(new Date(order.expected_delivery_date), "yyyy-MM-dd")
                        : "-"}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {getCurrencySymbol(order.currency)}
                      {order.total_amount?.toFixed(2) || "0.00"}
                    </TableCell>
                      <TableCell>
                        <Badge className={statusColors[order.status] || statusColors.draft}>
                          {statusLabels[order.status] || order.status}
                        </Badge>
                      </TableCell>
                  </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              {/* Pagination */}
              <div className="flex items-center justify-between pt-6 mt-6 border-t">
                <div className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{total}</span> results
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const pageNum = i + 1
                      return (
                        <Button
                          key={pageNum}
                          variant={page === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => setPage(pageNum)}
                          className="w-8"
                        >
                          {pageNum}
                        </Button>
                      )
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setPage(page + 1)}
                    disabled={page === totalPages}
                    aria-label="Next page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
      </div>
    </MainLayout>
  )
}
