"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ArrowLeft, Edit, Download, FileText, ArrowRight, Trash2, Copy, ChevronDown, FolderOpen } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"
import { StatusProgress } from "@/components/orders/status-progress"
import { AdvanceStatusDialog } from "@/components/orders/advance-status-dialog"
import { DocumentManagerTab } from "@/components/orders/document-manager-tab"
import { FinanceManagerTab } from "@/components/orders/finance-manager-tab"
import { ShipmentManagerTab } from "@/components/orders/shipment-manager-tab"
import { ProcurementTab } from "@/components/orders/procurement-tab"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { OrderStatus } from "@/lib/types/order-management"
import { getNextStatus } from "@/lib/types/order-management"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface CostAllocation {
  id: string
  product_name: string
  sku?: string
  quantity: number
  product_cost: number
  domestic_transport_allocated: number
  customs_clearance_allocated: number
  port_charges_allocated: number
  inspection_allocated: number
  international_freight_allocated: number
  insurance_allocated: number
  import_duty_allocated: number
  destination_clearance_allocated: number
  destination_transport_allocated: number
  total_cost_per_unit: number
  selling_price_per_unit: number
  profit_margin: number
}

interface OrderItem {
  id: string
  product_id?: string
  product_name: string
  product_name_cn?: string
  description?: string
  sku?: string
  part_number?: string
  quantity: number
  unit: string
  unit_price: number
  currency: string
  subtotal: number
  notes?: string
}

const statusColors: Record<string, string> = {
  draft: "bg-gray-500",
  confirmed: "bg-blue-500",
  in_production: "bg-yellow-500",
  ready_to_ship: "bg-purple-500",
  shipped: "bg-indigo-500",
  delivered: "bg-green-500",
  completed: "bg-emerald-500",
  cancelled: "bg-red-500",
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

export default function OrderDetailPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [order, setOrder] = useState<any>(null)
  const [items, setItems] = useState<OrderItem[]>([])
  const [costAllocations, setCostAllocations] = useState<CostAllocation[]>([])
  const [showAdvanceDialog, setShowAdvanceDialog] = useState(false)
  const [missingDocuments, setMissingDocuments] = useState<any[]>([])
  const [documentRefreshKey, setDocumentRefreshKey] = useState(0)
  
  // Tab状态管理
  const [activeTab, setActiveTab] = useState<string>(() => {
    // 从URL参数中读取tab，如果没有则默认为"basic"
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search)
      return searchParams.get('tab') || 'basic'
    }
    return 'basic'
  })

  // 处理Tab切换
  const handleTabChange = (value: string) => {
    setActiveTab(value)
    // 更新URL参数但不刷新页面
    const url = new URL(window.location.href)
    url.searchParams.set('tab', value)
    window.history.replaceState({}, '', url.toString())
  }

  // 获取货币符号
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

  useEffect(() => {
    if (params?.id) {
      loadOrder()
    }
  }, [params?.id])

  const loadOrder = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/orders/${params?.id}`)
      const data = await response.json()

      if (data.success && data.order) {
        setOrder(data.order)
        setItems(data.order.order_items || [])
        
        // 加载成本明细
        const { data: costData } = await supabase
          .from('order_cost_allocations')
          .select('*')
          .eq('order_id', params?.id)
          .order('product_name')
        
        if (costData) {
          setCostAllocations(costData)
        }
      } else {
        toast({
          title: "加载失败",
          description: data.error || "无法加载订单信息",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error loading order:", error)
      toast({
        title: "加载失败",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // 处理收款更新（同时刷新文档管理）
  const handlePaymentUpdate = async () => {
    await loadOrder()
    // 触发文档管理Tab刷新
    setDocumentRefreshKey(prev => prev + 1)
  }

  const handleBack = () => {
    router.back()
  }

  const handleEdit = () => {
    router.push(`/orders/${params?.id}/edit`)
  }

  const handleDownloadPDFEn = () => {
    window.open(`/api/orders/${params?.id}/pdf-en`, '_blank')
  }

  // 查看文件（跳转到网盘）
  const handleViewFiles = () => {
    if (!order) return
    
    // 构建路径：客户名/项目名/orders/订单号
    const customerName = order.customer_name || ''
    const projectName = order.projects?.name || ''
    const orderNumber = order.order_number
    
    // 跳转到网盘页面，并传递路径参数
    router.push(`/files?customer=${encodeURIComponent(customerName)}&project=${encodeURIComponent(projectName)}&type=orders&entity=${encodeURIComponent(orderNumber)}`)
  }

  // 删除订单
  const handleDelete = async () => {
    if (!order?.id) return
    
    const confirmed = confirm(
      `确定要删除订单 ${order.order_number} 吗？\n\n此操作将同时删除：\n- 订单的所有产品明细\n- 相关的成本分配信息\n- 关联的形式发票\n\n此操作无法撤销！`
    )
    
    if (!confirmed) return
    
    try {
      const response = await fetch(`/api/orders/${order.id}`, {
        method: 'DELETE'
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || '删除订单失败')
      }
      
      toast({
        title: "成功",
        description: "订单已删除",
      })
      
      // 跳转回订单列表
      router.push('/orders')
    } catch (error: any) {
      toast({
        title: "错误",
        description: error.message || "删除订单失败",
        variant: "destructive",
      })
    }
  }

  // 复制订单
  const handleCopy = () => {
    if (!order?.id) return
    
    // 跳转到创建页面，带上当前订单ID作为复制源
    router.push(`/orders/new?copyFrom=${order.id}`)
  }

  // 处理推进状态
  const handleAdvanceStatus = async () => {
    if (!order) return
    
    // 先检查文档完整性
    try {
      const response = await fetch(`/api/orders/${params?.id}/documents/check`)
      const data = await response.json()
      
      if (!response.ok) {
        toast({
          title: "检查文档失败",
          description: data.error || "无法检查文档完整性",
          variant: "destructive"
        })
        return
      }
      
      // 设置缺失文档并打开对话框
      setMissingDocuments(data.missing_documents || [])
      setShowAdvanceDialog(true)
    } catch (error) {
      console.error('检查文档失败:', error)
      toast({
        title: "检查文档失败",
        description: "请稍后重试",
        variant: "destructive"
      })
    }
  }

  // 状态推进成功后刷新页面
  const handleStatusAdvanceSuccess = () => {
    toast({
      title: "状态已更新",
      description: "订单状态已成功推进到下一阶段"
    })
    loadOrder() // 重新获取订单数据
  }

  if (loading && !order) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">加载中...</p>
          </div>
        </div>
      </MainLayout>
    )
  }

  if (!order) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <p className="text-lg text-muted-foreground">订单不存在</p>
            <Button onClick={handleBack} className="mt-4">
              返回
            </Button>
          </div>
        </div>
      </MainLayout>
    )
  }

  const status = order.status || "draft"
  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0)
  const currency = order.currency || "CNY"
  const currencySymbol = getCurrencySymbol(currency)

  return (
    <MainLayout>
      <div className="container mx-auto py-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <Button variant="ghost" size="icon" onClick={handleBack} className="mt-1">
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold mb-2">销售订单 #{order.order_number}</h1>
                <div className="flex items-center gap-3">
                  <Badge className={statusColors[status] || "bg-gray-500"}>
                    {statusLabels[status] || status}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    创建于 {order.created_at ? format(new Date(order.created_at), "yyyy-MM-dd HH:mm") : "-"}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {status === "draft" && (
                <Button size="sm" onClick={handleEdit}>
                  <Edit className="mr-2 h-4 w-4" />
                  编辑
                </Button>
              )}
              {getNextStatus(status as OrderStatus) && status !== 'completed' && (
                <Button size="sm" onClick={handleAdvanceStatus}>
                  <ArrowRight className="mr-2 h-4 w-4" />
                  推进到下一阶段
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Download className="mr-2 h-4 w-4" />
                    下载文档
                    <ChevronDown className="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>选择文档类型</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleDownloadPDFEn}>
                    <FileText className="mr-2 h-4 w-4" />
                    订单PDF (英文)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => window.open(`/api/orders/${params?.id}/pdf`, '_blank')}>
                    <FileText className="mr-2 h-4 w-4" />
                    订单PDF (中文)
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem disabled className="text-muted-foreground">
                    <FileText className="mr-2 h-4 w-4" />
                    下载所有文档 (开发中)
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant="outline" size="sm" onClick={handleViewFiles}>
                <FolderOpen className="mr-2 h-4 w-4" />
                查看文件
              </Button>
              <Button variant="outline" size="sm" onClick={handleCopy}>
                <Copy className="mr-2 h-4 w-4" />
                复制
              </Button>
              {status === "draft" && (
                <Button variant="destructive" size="sm" onClick={handleDelete}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  删除
                </Button>
              )}
            </div>
          </div>

          {/* 状态进度条 */}
          <Card className="border-none shadow-sm">
            <CardContent className="p-6">
              <StatusProgress currentStatus={status as OrderStatus} />
            </CardContent>
          </Card>

          <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
            <TabsList className="w-full h-auto bg-transparent border-b-2 border-gray-300 rounded-none p-0 justify-start gap-0">
              <TabsTrigger 
                value="basic" 
                className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
              >
                基本信息
              </TabsTrigger>
              <TabsTrigger 
                value="finance" 
                className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
              >
                财务管理
              </TabsTrigger>
              <TabsTrigger 
                value="procurement" 
                className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
              >
                采购管理
              </TabsTrigger>
              <TabsTrigger 
                value="shipments" 
                className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
              >
                发货管理
              </TabsTrigger>
              <TabsTrigger 
                value="documents" 
                className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
              >
                文档管理
              </TabsTrigger>
              <TabsTrigger 
                value="costs" 
                className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
              >
                成本分析
              </TabsTrigger>
            </TabsList>

            <Card className="border-none shadow-sm mt-4">
              <CardContent className="p-0">
                {/* 基本信息 Tab */}
                <TabsContent value="basic" className="p-6">
              {/* 基本信息 */}
              <section className="mb-8">
                <h3 className="text-lg font-semibold mb-4 pb-2 border-b">订单信息</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm text-muted-foreground">订单号</label>
                    <p className="font-medium">{order.order_number}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">客户</label>
                    <p className="font-medium">{order.customer_name}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">项目</label>
                    <p className="font-medium">{order.projects?.name || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">订单日期</label>
                    <p className="font-medium">
                      {order.order_date ? format(new Date(order.order_date), "yyyy-MM-dd") : "-"}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">预计交货日期</label>
                    <p className="font-medium">
                      {order.expected_delivery_date ? format(new Date(order.expected_delivery_date), "yyyy-MM-dd") : "-"}
                    </p>
                  </div>
                  {order.actual_delivery_date && (
                    <div>
                      <label className="text-sm text-muted-foreground">实际交货日期</label>
                      <p className="font-medium">
                        {format(new Date(order.actual_delivery_date), "yyyy-MM-dd")}
                      </p>
                    </div>
                  )}
                  {order.quotation_id && (
                    <div>
                      <label className="text-sm text-muted-foreground">关联报价单</label>
                      <p className="font-medium">
                        <Button
                          variant="link"
                          className="p-0 h-auto"
                          onClick={() => router.push(`/quotations/${order.quotation_id}`)}
                        >
                          {order.quotations?.quotation_number || order.quotation_id}
                        </Button>
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {/* 贸易条款 */}
              <section className="mb-8">
                <h3 className="text-lg font-semibold mb-4 pb-2 border-b">贸易条款</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm text-muted-foreground">Incoterm</label>
                    <p className="font-medium">{order.incoterm || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">装货港</label>
                    <p className="font-medium">{order.port_of_loading || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">目的港</label>
                    <p className="font-medium">{order.port_of_destination || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">运输方式</label>
                    <p className="font-medium">{order.shipping_method || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">付款条款</label>
                    <p className="font-medium">{order.payment_term || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">汇率</label>
                    <p className="font-medium">{order.exchange_rate || 1.0} ({currency})</p>
                  </div>
                </div>
              </section>

              {/* 产品明细 */}
              <section>
                <h3 className="text-lg font-semibold mb-4 pb-2 border-b">产品明细</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                        <TableHead className="font-semibold">产品名称</TableHead>
                        <TableHead className="font-semibold">SKU</TableHead>
                        <TableHead className="font-semibold">型号</TableHead>
                        <TableHead className="text-right font-semibold">数量</TableHead>
                        <TableHead className="text-right font-semibold">单价</TableHead>
                        <TableHead className="text-right font-semibold">小计</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{item.product_name}</p>
                              {item.product_name_cn && (
                                <p className="text-sm text-muted-foreground">{item.product_name_cn}</p>
                              )}
                              {item.description && (
                                <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{item.sku || "-"}</TableCell>
                          <TableCell>{item.part_number || "-"}</TableCell>
                          <TableCell className="text-right">
                            {item.quantity} {item.unit}
                          </TableCell>
                          <TableCell className="text-right">
                            {currencySymbol}{item.unit_price.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {currencySymbol}{item.subtotal.toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                <div className="flex justify-end mt-6">
                  <div className="min-w-[280px] space-y-2">
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>产品小计:</span>
                      <span className="font-medium">{currencySymbol}{subtotal.toFixed(2)}</span>
                    </div>
                    {order.tax_amount > 0 && (
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>税费:</span>
                        <span className="font-medium">{currencySymbol}{order.tax_amount.toFixed(2)}</span>
                      </div>
                    )}
                    {/* 显示贸易条款费用汇总 - 优先使用 cost_breakdown */}
                    {(() => {
                      const costBreakdown = order.cost_breakdown || {}
                      let totalTradeTermsCost = 0
                      
                      if (Object.keys(costBreakdown).length > 0) {
                        // 从 cost_breakdown 计算
                        totalTradeTermsCost = Object.values(costBreakdown).reduce<number>(
                          (sum, val) => sum + (parseFloat(String(val)) || 0), 
                          0
                        )
                      } else if (costAllocations.length > 0) {
                        // 从 cost_allocations 计算
                        totalTradeTermsCost = costAllocations.reduce((sum, cost) => {
                          return sum + 
                            (cost.domestic_transport_allocated || 0) +
                            (cost.customs_clearance_allocated || 0) +
                            (cost.port_charges_allocated || 0) +
                            (cost.inspection_allocated || 0) +
                            (cost.international_freight_allocated || 0) +
                            (cost.insurance_allocated || 0) +
                            (cost.import_duty_allocated || 0) +
                            (cost.destination_clearance_allocated || 0) +
                            (cost.destination_transport_allocated || 0)
                        }, 0)
                      }
                      
                      if (totalTradeTermsCost > 0) {
                        return (
                          <div className="flex justify-between text-sm text-muted-foreground">
                            <span>贸易条款费用:</span>
                            <span className="font-medium">{currencySymbol}{totalTradeTermsCost.toFixed(2)}</span>
                          </div>
                        )
                      }
                      return null
                    })()}
                    <div className="border-t pt-2">
                      <div className="flex justify-between text-lg font-bold">
                        <span>总计:</span>
                        <span>{currencySymbol}{order.total_amount?.toFixed(2) || "0.00"} {currency}</span>
                      </div>
                    </div>
                    {order.paid_amount > 0 && (
                      <div className="flex justify-between text-sm text-green-600">
                        <span>已付:</span>
                        <span className="font-medium">{currencySymbol}{order.paid_amount.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* 贸易条款费用明细 - 优先显示 cost_breakdown，否则显示 costAllocations */}
              {(() => {
                const costBreakdown = order.cost_breakdown || {}
                const hasCostBreakdown = Object.keys(costBreakdown).length > 0
                const hasCostAllocations = costAllocations.length > 0
                
                // 计算费用总计
                let totalCost = 0
                let feeItems: Array<{ name: string; amount: number }> = []
                
                if (hasCostBreakdown) {
                  // 从 cost_breakdown JSONB 读取费用
                  const costMapping: Record<string, string> = {
                    product_cost: '产品成本',
                    domestic_freight: '国内运输',
                    customs_clearance: '出口报关',
                    loading_charges: '装船费',
                    document_fee: '文件费',
                    ocean_freight: '国际海运',
                    insurance: '保险费',
                    main_carriage: '主运费',
                    destination_handling: '目的地搬运',
                    customs_clearance_export: '出口报关',
                    import_duty: '进口关税',
                    import_vat: '进口增值税',
                    customs_clearance_import: '进口清关',
                    destination_freight: '目的地运输',
                    factory_loading: '工厂装载费',
                  }
                  
                  Object.entries(costBreakdown).forEach(([key, value]) => {
                    const amount = parseFloat(String(value)) || 0
                    if (amount > 0) {
                      feeItems.push({
                        name: costMapping[key] || key,
                        amount
                      })
                      totalCost += amount
                    }
                  })
                } else if (hasCostAllocations) {
                  // 从 cost_allocations 表汇总费用
                  totalCost = costAllocations.reduce((sum, cost) => {
                    return sum + 
                      (cost.domestic_transport_allocated || 0) +
                      (cost.customs_clearance_allocated || 0) +
                      (cost.port_charges_allocated || 0) +
                      (cost.inspection_allocated || 0) +
                      (cost.international_freight_allocated || 0) +
                      (cost.insurance_allocated || 0) +
                      (cost.import_duty_allocated || 0) +
                      (cost.destination_clearance_allocated || 0) +
                      (cost.destination_transport_allocated || 0)
                  }, 0)
                  
                  feeItems = costAllocations.reduce((acc: any[], cost) => {
                    const items = [
                      { name: '国内运输', amount: cost.domestic_transport_allocated },
                      { name: '出口报关', amount: cost.customs_clearance_allocated },
                      { name: '港口费用', amount: cost.port_charges_allocated },
                      { name: '商检费', amount: cost.inspection_allocated },
                      { name: '国际运费', amount: cost.international_freight_allocated },
                      { name: '保险费', amount: cost.insurance_allocated },
                      { name: '进口关税', amount: cost.import_duty_allocated },
                      { name: '目的港清关', amount: cost.destination_clearance_allocated },
                      { name: '目的港运输', amount: cost.destination_transport_allocated },
                    ]
                    
                    items.forEach(item => {
                      if (item.amount && item.amount > 0) {
                        const existing = acc.find(a => a.name === item.name)
                        if (existing) {
                          existing.amount += item.amount
                        } else {
                          acc.push({ name: item.name, amount: item.amount })
                        }
                      }
                    })
                    
                    return acc
                  }, [])
                }
                
                if (totalCost > 0 && feeItems.length > 0) {
                  return (
                    <section className="mt-8">
                      <h3 className="text-lg font-semibold mb-4 pb-2 border-b">
                        贸易条款费用明细 ({order.incoterm || 'FOB'})
                      </h3>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="font-semibold">费用项目</TableHead>
                              <TableHead className="text-right font-semibold">金额</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {feeItems.map((fee, index) => (
                              <TableRow key={index}>
                                <TableCell>{fee.name}</TableCell>
                                <TableCell className="text-right">
                                  {currencySymbol}{fee.amount.toFixed(2)}
                                </TableCell>
                              </TableRow>
                            ))}
                            <TableRow className="font-bold border-t">
                              <TableCell>合计</TableCell>
                              <TableCell className="text-right">
                                {currencySymbol}{totalCost.toFixed(2)}
                              </TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                    </section>
                  )
                }
                return null
              })()}

              {/* 备注 */}
              {order.notes && (
                <section>
                  <h2 className="text-xl font-semibold mb-4">备注</h2>
                  <p className="text-muted-foreground whitespace-pre-wrap">{order.notes}</p>
                </section>
              )}
                </TabsContent>

                {/* 财务管理 Tab */}
                <TabsContent value="finance" className="p-6">
                  <FinanceManagerTab
                    orderId={order.id}
                    orderNumber={order.order_number}
                    orderCurrency={order.currency || 'USD'}
                    onPaymentUpdate={handlePaymentUpdate}
                  />
                </TabsContent>

                {/* 采购管理 Tab */}
                <TabsContent value="procurement" className="p-6">
                  <ProcurementTab
                    orderId={order.id}
                    orderNumber={order.order_number}
                  />
                </TabsContent>

                {/* 发货管理 Tab */}
                <TabsContent value="shipments" className="p-6">
                  <ShipmentManagerTab
                    orderId={order.id}
                    orderNumber={order.order_number}
                  />
                </TabsContent>

                {/* 文档管理 Tab */}
                <TabsContent value="documents" className="p-6">
                  <DocumentManagerTab
                    key={`documents-${documentRefreshKey}`}
                    orderId={order.id}
                    orderNumber={order.order_number}
                    currentStatus={status as OrderStatus}
                    onDocumentUpload={loadOrder}
                    onSwitchToFinance={() => handleTabChange('finance')}
                  />
                </TabsContent>

                {/* 成本分析 Tab */}
                <TabsContent value="costs" className="p-6">
                  {costAllocations.length > 0 && (
                    <section>
                      <h2 className="text-xl font-semibold mb-4">成本分析</h2>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>产品</TableHead>
                              <TableHead className="text-right">数量</TableHead>
                              <TableHead className="text-right">产品成本</TableHead>
                              <TableHead className="text-right">国内运输</TableHead>
                              <TableHead className="text-right">报关</TableHead>
                              <TableHead className="text-right">港口费用</TableHead>
                              <TableHead className="text-right">国际运费</TableHead>
                              <TableHead className="text-right">保险费</TableHead>
                              <TableHead className="text-right">单位总成本</TableHead>
                              <TableHead className="text-right">销售单价</TableHead>
                              <TableHead className="text-right">利润率</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {costAllocations.map((cost) => (
                              <TableRow key={cost.id}>
                                <TableCell>
                                  <div>
                                    <p className="font-medium">{cost.product_name}</p>
                                    {cost.sku && (
                                      <p className="text-sm text-muted-foreground">SKU: {cost.sku}</p>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className="text-right">{cost.quantity}</TableCell>
                                <TableCell className="text-right">{currencySymbol}{cost.product_cost?.toFixed(2) || '0.00'}</TableCell>
                                <TableCell className="text-right">{currencySymbol}{cost.domestic_transport_allocated?.toFixed(2) || '0.00'}</TableCell>
                                <TableCell className="text-right">{currencySymbol}{cost.customs_clearance_allocated?.toFixed(2) || '0.00'}</TableCell>
                                <TableCell className="text-right">{currencySymbol}{cost.port_charges_allocated?.toFixed(2) || '0.00'}</TableCell>
                                <TableCell className="text-right">{currencySymbol}{cost.international_freight_allocated?.toFixed(2) || '0.00'}</TableCell>
                                <TableCell className="text-right">{currencySymbol}{cost.insurance_allocated?.toFixed(2) || '0.00'}</TableCell>
                                <TableCell className="text-right font-semibold">{currencySymbol}{cost.total_cost_per_unit?.toFixed(2) || '0.00'}</TableCell>
                                <TableCell className="text-right font-semibold">{currencySymbol}{cost.selling_price_per_unit?.toFixed(2) || '0.00'}</TableCell>
                                <TableCell className="text-right">
                                  <span className={cost.profit_margin >= 20 ? 'text-green-600' : cost.profit_margin >= 10 ? 'text-yellow-600' : 'text-red-600'}>
                                    {cost.profit_margin?.toFixed(1) || '0.0'}%
                                  </span>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      <div className="mt-4 text-sm text-muted-foreground">
                        <p>💡 成本明细包含：产品成本 + 贸易条款相关费用（运输、报关、港口、保险等）</p>
                      </div>
                    </section>
                  )}
                  {costAllocations.length === 0 && (
                    <div className="text-center py-12 text-muted-foreground">
                      <p>暂无成本分析数据</p>
                    </div>
                  )}
                </TabsContent>
              </CardContent>
            </Card>
          </Tabs>
        </div>
      </div>

      {/* 推进状态对话框 */}
      {order && getNextStatus(status as OrderStatus) && (
        <AdvanceStatusDialog
          open={showAdvanceDialog}
          onOpenChange={setShowAdvanceDialog}
          orderId={order.id}
          orderNumber={order.order_number}
          currentStatus={status as OrderStatus}
          nextStatus={getNextStatus(status as OrderStatus)!}
          missingDocuments={missingDocuments}
          onSuccess={handleStatusAdvanceSuccess}
        />
      )}

    </MainLayout>
  )
}
