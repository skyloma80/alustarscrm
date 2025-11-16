"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  ArrowLeft,
  Calendar,
  Building2,
  Package,
  Edit,
  Trash2,
  FileText,
  Mail,
} from "lucide-react"
import { format } from "date-fns"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"

interface PurchaseOrder {
  id: string
  po_number: string
  project_id: string
  supplier_id: string
  order_date: string
  expected_delivery_date: string | null
  supplier_name: string
  supplier_address: any
  supplier_contact: string | null
  subtotal: number
  tax_rate: number
  tax_amount: number
  grand_total: number
  status: string
  notes: string | null
  created_at: string
  projects?: {
    project_number: string
    name: string
    customer_name: string
  }
  purchase_order_items?: Array<{
    id: string
    product_name: string
    sku: string | null
    quantity: number
    unit: string
    unit_cost: number
    total: number
  }>
}

const statusColors: Record<string, string> = {
  Draft: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
  Sent: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  Confirmed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  Processing: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  Shipped: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  Delivered: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200",
  Completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  Cancelled: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
}

const statusLabels: Record<string, string> = {
  Draft: "草稿",
  Sent: "已发送",
  Confirmed: "已确认",
  Processing: "处理中",
  Shipped: "已发货",
  Delivered: "已交付",
  Completed: "已完成",
  Cancelled: "已取消",
}

export default function PurchaseOrderDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [po, setPo] = useState<PurchaseOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [sendingEmail, setSendingEmail] = useState(false)

  useEffect(() => {
    if (params?.id) {
      loadPurchaseOrder()
    }
  }, [params?.id])

  const loadPurchaseOrder = async () => {
    try {
      const res = await fetch(`/api/purchase-orders/${params?.id}`)
      if (res.ok) {
        const data = await res.json()
        setPo(data)
      } else {
        router.push("/purchase-orders")
      }
    } catch (error) {
      console.error("加载采购订单失败:", error)
      router.push("/purchase-orders")
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm("确定要删除这个采购订单吗？此操作无法撤销。")) return

    setDeleting(true)
    try {
      const res = await fetch(`/api/purchase-orders/${params?.id}`, {
        method: "DELETE",
      })

      if (res.ok) {
        router.push("/purchase-orders")
      } else {
        const error = await res.json()
        alert(`删除失败: ${error.error || "未知错误"}`)
      }
    } catch (error) {
      console.error("删除失败:", error)
      alert("删除失败，请稍后重试")
    } finally {
      setDeleting(false)
    }
  }

  const handleSendEmail = async () => {
    if (!confirm("确定要发送采购订单邮件吗？系统将生成PDF并发送给供应商。")) return

    setSendingEmail(true)
    try {
      const res = await fetch(`/api/purchase-orders/${params?.id}/send-email`, {
        method: "POST",
      })

      const data = await res.json()

      if (res.ok) {
        toast({
          title: "成功",
          description: "邮件已成功发送给供应商",
        })
        // 刷新数据以更新状态
        await loadPurchaseOrder()
      } else {
        toast({
          title: "发送失败",
          description: data.error || "发送邮件时出错",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("发送邮件失败:", error)
      toast({
        title: "发送失败",
        description: "发送邮件时出错，请稍后重试",
        variant: "destructive",
      })
    } finally {
      setSendingEmail(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("zh-CN", {
      style: "currency",
      currency: "CNY",
    }).format(amount)
  }

  const formatDate = (date: string | null) => {
    if (!date) return "-"
    return format(new Date(date), "yyyy年MM月dd日")
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </MainLayout>
    )
  }

  if (!po) {
    return (
      <MainLayout>
        <div className="p-8">
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-destructive">采购订单不存在</p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => router.push("/purchase-orders")}
              >
                返回列表
              </Button>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="p-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/purchase-orders")}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              返回
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{po.po_number}</h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={statusColors[po.status] || statusColors.Draft}>
                  {statusLabels[po.status] || po.status}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  创建于 {formatDate(po.created_at)}
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {po.status === "Draft" && (
              <Button
                variant="default"
                size="sm"
                onClick={handleSendEmail}
                disabled={sendingEmail}
              >
                <Mail className="h-4 w-4 mr-2" />
                {sendingEmail ? "发送中..." : "发送邮件"}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/purchase-orders/${po.id}/edit`)}
              disabled={po.status !== "Draft"}
              title={po.status !== "Draft" ? "已发送的采购订单不能编辑" : ""}
            >
              <Edit className="h-4 w-4 mr-2" />
              编辑
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDelete}
              disabled={deleting || po.status !== "Draft"}
              className="text-destructive hover:text-destructive"
              title={po.status !== "Draft" ? "已发送的采购订单不能删除" : ""}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {deleting ? "删除中..." : "删除"}
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          {/* 基本信息 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                基本信息
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">项目</label>
                  {po.projects ? (
                    <p className="mt-1 font-medium">
                      <Link
                        href={`/projects/${po.project_id}`}
                        className="text-primary hover:underline"
                      >
                        {po.projects.project_number} - {po.projects.name}
                      </Link>
                    </p>
                  ) : (
                    <p className="mt-1 font-medium">-</p>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">客户</label>
                  <p className="mt-1 font-medium">{po.projects?.customer_name || "-"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">订单日期</label>
                  <p className="mt-1 flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {formatDate(po.order_date)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">预计交货日期</label>
                  <p className="mt-1 flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {formatDate(po.expected_delivery_date)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">状态</label>
                  <div className="mt-1">
                    <Badge className={statusColors[po.status] || statusColors.Draft}>
                      {statusLabels[po.status] || po.status}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 供应商信息 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                供应商信息
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">供应商名称</label>
                  <p className="mt-1 font-medium">
                    <Link
                      href={`/suppliers/${po.supplier_id}`}
                      className="text-primary hover:underline"
                    >
                      {po.supplier_name}
                    </Link>
                  </p>
                </div>
                {po.supplier_address && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">地址</label>
                    <p className="mt-1">
                      {typeof po.supplier_address === "string"
                        ? po.supplier_address
                        : [
                            po.supplier_address.address,
                            po.supplier_address.city,
                            po.supplier_address.state,
                            po.supplier_address.postal_code,
                            po.supplier_address.country,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                    </p>
                  </div>
                )}
                {po.supplier_contact && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">联系人</label>
                    <p className="mt-1">{po.supplier_contact}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 产品列表 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                产品列表
                {po.purchase_order_items && (
                  <Badge variant="secondary" className="ml-2">
                    {po.purchase_order_items.length} 项
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {po.purchase_order_items && po.purchase_order_items.length > 0 ? (
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>产品名称</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead className="text-center">数量</TableHead>
                        <TableHead>单位</TableHead>
                        <TableHead className="text-right">单价</TableHead>
                        <TableHead className="text-right">总计</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {po.purchase_order_items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.product_name}</TableCell>
                          <TableCell>{item.sku || "-"}</TableCell>
                          <TableCell className="text-center">{item.quantity}</TableCell>
                          <TableCell>{item.unit}</TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(item.unit_cost)}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(item.total)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">暂无产品</p>
              )}
            </CardContent>
          </Card>

          {/* 金额汇总 */}
          <Card>
            <CardHeader>
              <CardTitle>金额汇总</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-end gap-2">
                <div className="w-full max-w-xs space-y-2">
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>小计</span>
                    <span className="text-foreground font-medium">
                      {formatCurrency(po.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>税费 ({po.tax_rate}%)</span>
                    <span className="text-foreground font-medium">
                      {formatCurrency(po.tax_amount)}
                    </span>
                  </div>
                  <div className="border-t border-border my-2" />
                  <div className="flex justify-between text-base text-foreground font-bold">
                    <span>总计</span>
                    <span>{formatCurrency(po.grand_total)}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 备注 */}
          {po.notes && (
            <Card>
              <CardHeader>
                <CardTitle>备注</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap">{po.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </MainLayout>
  )
}

