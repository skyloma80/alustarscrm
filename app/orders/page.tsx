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
import { Search, Plus, Eye, Edit, ChevronLeft, ChevronRight, FileText, Trash2, Download } from "lucide-react"
import { format } from "date-fns"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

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

  // Delete Dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [orderToDelete, setOrderToDelete] = useState<any>(null)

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

  const handleDelete = async () => {
    if (!orderToDelete) return

    try {
      const response = await fetch(`/api/orders/${orderToDelete.id}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: "删除成功",
          description: `订单 ${orderToDelete.order_number} 已删除`,
        })
        loadOrders()
      } else {
        toast({
          title: "删除失败",
          description: data.error || "无法删除订单",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error deleting order:", error)
      toast({
        title: "删除失败",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setDeleteDialogOpen(false)
      setOrderToDelete(null)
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
      <div className="container mx-auto py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">销售订单</h1>
            <p className="text-muted-foreground mt-1">管理所有销售订单</p>
          </div>
          <Button onClick={() => router.push('/orders/new')}>
            <Plus className="mr-2 h-4 w-4" />
            新建订单
          </Button>
        </div>

        {/* Status Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2">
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

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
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
            <SelectTrigger className="w-full md:w-[200px]">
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
            <SelectTrigger className="w-full md:w-[200px]">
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
        </div>

        {/* Table */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>订单号</TableHead>
                <TableHead>客户</TableHead>
                <TableHead>项目</TableHead>
                <TableHead>订单日期</TableHead>
                <TableHead>预计交货</TableHead>
                <TableHead className="text-right">订单金额</TableHead>
                <TableHead>状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                      <span className="ml-2">加载中...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    暂无订单数据
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <Link
                        href={`/orders/${order.id}`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {order.order_number}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {order.customer_id ? (
                        <Link
                          href={`/customers/${order.customer_id}`}
                          className="text-primary hover:underline"
                        >
                          {order.customer_name}
                        </Link>
                      ) : (
                        order.customer_name
                      )}
                    </TableCell>
                    <TableCell>
                      {order.projects ? (
                        <Link
                          href={`/projects/${order.project_id}`}
                          className="text-primary hover:underline"
                        >
                          {order.projects.name}
                        </Link>
                      ) : (
                        "-"
                      )}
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
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => router.push(`/orders/${order.id}`)}
                          title="查看详情"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {order.status === 'draft' && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => router.push(`/orders/${order.id}/edit`)}
                              title="编辑"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setOrderToDelete(order)
                                setDeleteDialogOpen(true)
                              }}
                              title="删除"
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              共 {total} 条记录，第 {page} / {totalPages} 页
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
              >
                <ChevronLeft className="h-4 w-4" />
                上一页
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
              >
                下一页
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除订单 <strong>{orderToDelete?.order_number}</strong> 吗？
              此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  )
}
