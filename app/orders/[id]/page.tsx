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
import { ArrowLeft, Edit, Download, FileText, ArrowRight } from "lucide-react"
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

  const handleBack = () => {
    router.back()
  }

  const handleEdit = () => {
    router.push(`/orders/${params?.id}/edit`)
  }

  const handleDownloadPDFEn = () => {
    window.open(`/api/orders/${params?.id}/pdf-en`, '_blank')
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
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex flex-col gap-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={handleBack}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-3xl font-bold">销售订单 #{order.order_number}</h1>
                <div className="flex items-center gap-4 mt-2">
                  <Badge className={statusColors[status] || "bg-gray-500"}>
                    {statusLabels[status] || status}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    创建于 {order.created_at ? format(new Date(order.created_at), "yyyy-MM-dd HH:mm") : "-"}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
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
              <Button variant="outline" size="sm" onClick={handleDownloadPDFEn}>
                <Download className="mr-2 h-4 w-4" />
                Download PDF
              </Button>
            </div>
          </div>

          {/* 状态进度条 */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold mb-4">订单进度</h2>
              <StatusProgress currentStatus={status as OrderStatus} />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-6 h-auto bg-muted/30 border-b-2 border-border p-0 sticky top-0 z-10">
                  <TabsTrigger 
                    value="basic" 
                    className="rounded-none relative data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-primary hover:text-primary/80 transition-colors py-3 after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:h-1 after:w-16 after:bg-transparent data-[state=active]:after:bg-primary after:rounded-t-full after:transition-all"
                  >
                    基本信息
                  </TabsTrigger>
                  <TabsTrigger 
                    value="finance" 
                    className="rounded-none relative data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-primary hover:text-primary/80 transition-colors py-3 after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:h-1 after:w-16 after:bg-transparent data-[state=active]:after:bg-primary after:rounded-t-full after:transition-all"
                  >
                    财务管理
                  </TabsTrigger>
                  <TabsTrigger 
                    value="procurement" 
                    className="rounded-none relative data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-primary hover:text-primary/80 transition-colors py-3 after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:h-1 after:w-16 after:bg-transparent data-[state=active]:after:bg-primary after:rounded-t-full after:transition-all"
                  >
                    采购管理
                  </TabsTrigger>
                  <TabsTrigger 
                    value="shipments" 
                    className="rounded-none relative data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-primary hover:text-primary/80 transition-colors py-3 after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:h-1 after:w-16 after:bg-transparent data-[state=active]:after:bg-primary after:rounded-t-full after:transition-all"
                  >
                    发货管理
                  </TabsTrigger>
                  <TabsTrigger 
                    value="documents" 
                    className="rounded-none relative data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-primary hover:text-primary/80 transition-colors py-3 after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:h-1 after:w-16 after:bg-transparent data-[state=active]:after:bg-primary after:rounded-t-full after:transition-all"
                  >
                    文档管理
                  </TabsTrigger>
                  <TabsTrigger 
                    value="costs" 
                    className="rounded-none relative data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-primary hover:text-primary/80 transition-colors py-3 after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:h-1 after:w-16 after:bg-transparent data-[state=active]:after:bg-primary after:rounded-t-full after:transition-all"
                  >
                    成本分析
                  </TabsTrigger>
                </TabsList>

                {/* 基本信息 Tab */}
                <TabsContent value="basic" className="space-y-8 p-6">
              {/* 基本信息 */}
              <section>
                <h2 className="text-xl font-semibold mb-4">订单信息</h2>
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
              <section>
                <h2 className="text-xl font-semibold mb-4">贸易条款</h2>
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
                <h2 className="text-xl font-semibold mb-4">产品明细</h2>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>产品名称</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>型号</TableHead>
                        <TableHead className="text-right">数量</TableHead>
                        <TableHead className="text-right">单价</TableHead>
                        <TableHead className="text-right">小计</TableHead>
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
                </div>
                <div className="flex justify-end mt-4 space-y-2">
                  <div className="text-right space-y-1">
                    <p className="text-sm text-muted-foreground">
                      小计: {currencySymbol}{subtotal.toFixed(2)}
                    </p>
                    <p className="text-lg font-bold">
                      总计: {currencySymbol}{order.total_amount?.toFixed(2) || "0.00"} {currency}
                    </p>
                    {order.paid_amount > 0 && (
                      <p className="text-sm text-green-600">
                        已付: {currencySymbol}{order.paid_amount.toFixed(2)}
                      </p>
                    )}
                  </div>
                </div>
              </section>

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
                    onPaymentUpdate={loadOrder}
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
                    orderId={order.id}
                    orderNumber={order.order_number}
                    currentStatus={status as OrderStatus}
                    onDocumentUpload={loadOrder}
                  />
                </TabsContent>

                {/* 成本分析 Tab */}
                <TabsContent value="costs" className="p-6">
                  {costAllocations.length > 0 && (
                    <section>
                      <h2 className="text-xl font-semibold mb-4">成本分析</h2>
                      <div className="border rounded-lg overflow-hidden">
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
                      </div>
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
              </Tabs>
            </CardContent>
          </Card>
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
