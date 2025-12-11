"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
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
  Printer,
  Download,
  ChevronDown,
  FolderOpen,
} from "lucide-react"
import { format } from "date-fns"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"
import { PaymentManagerTab } from "@/components/purchase-orders/payment-manager-tab"

interface PurchaseOrder {
  id: string
  po_number: string
  rfq_id: string | null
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
  rfqs?: {
    rfq_number: string
  }
  purchase_order_items?: Array<{
    id: string
    product_name: string
    sku: string | null
    part_number: string | null
    quantity: number
    unit: string
    unit_cost: number
    total: number
  }>
}

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
  sent: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  confirmed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  received: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
}

const statusLabels: Record<string, string> = {
  draft: "草稿",
  sent: "已发送",
  confirmed: "已确认",
  received: "已收货",
  cancelled: "已取消",
}

export default function PurchaseOrderDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [po, setPo] = useState<PurchaseOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [sendingEmail, setSendingEmail] = useState(false)
  const [showSendEmailDialog, setShowSendEmailDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showStatusDialog, setShowStatusDialog] = useState(false)
  const [newStatus, setNewStatus] = useState("")
  const [updatingStatus, setUpdatingStatus] = useState(false)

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
        const error = await res.json()
        console.error("❌ Failed to load purchase order:", {
          status: res.status,
          error: error
        })
        toast({
          title: "加载失败",
          description: error.error || error.details || "无法加载采购订单详情",
          variant: "destructive",
        })
        // router.push("/purchase-orders")
      }
    } catch (error) {
      console.error("❌ Error loading purchase order:", error)
      toast({
        title: "加载失败",
        description: "网络错误，请稍后重试",
        variant: "destructive",
      })
      // router.push("/purchase-orders")
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const res = await fetch(`/api/purchase-orders/${params?.id}`, {
        method: "DELETE",
      })

      if (res.ok) {
        toast({
          title: "删除成功",
          description: "采购订单已被删除",
        })
        router.push("/purchase-orders")
      } else {
        const error = await res.json()
        toast({
          title: "删除失败",
          description: error.error || "未知错误",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("删除失败:", error)
      toast({
        title: "删除失败",
        description: "删除失败，请稍后重试",
        variant: "destructive",
      })
    } finally {
      setDeleting(false)
      setShowDeleteDialog(false)
    }
  }

  const handleSendEmail = async () => {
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
      setShowSendEmailDialog(false)
    }
  }

  const handlePrintPDF = () => {
    // 在新窗口打开PDF页面（用于浏览器打印）
    window.open(`/api/purchase-orders/${params?.id}/pdf`, "_blank")
  }

  const handleDownloadPDF = async () => {
    try {
      toast({
        title: "正在生成PDF...",
        description: "请稍候，PDF生成需要几秒钟",
      })

      // 调用下载API（会生成PDF、保存到网盘并返回下载）
      const response = await fetch(`/api/purchase-orders/${params?.id}/download`)
      
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || '生成PDF失败')
      }

      // 创建下载链接
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${po?.po_number || 'PO'}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast({
        title: "PDF已生成",
        description: "文件已保存到网盘并开始下载",
      })
    } catch (error: any) {
      console.error('下载PDF失败:', error)
      toast({
        title: "下载失败",
        description: error.message || "生成PDF时出错",
        variant: "destructive",
      })
    }
  }

  // 查看文件（跳转到网盘）
  const handleViewFiles = () => {
    if (!po) return
    
    // 检查是否有完整的客户和项目信息
    if (!po.projects?.customer_name || !po.projects?.name) {
      toast({
        title: "信息不完整",
        description: "采购订单缺少客户或项目信息，无法打开文件目录",
        variant: "destructive"
      })
      return
    }
    
    // 构建路径：客户名/项目名/PO/PO号
    const customerName = po.projects.customer_name
    const projectName = po.projects.name
    const poNumber = po.po_number
    
    // 跳转到新的 disk 页面
    router.push(`/disk?path=${encodeURIComponent(`${customerName}/${projectName}/PO/${poNumber}`)}`)
  }

  const handleOpenStatusDialog = () => {
    setNewStatus(po?.status || "draft")
    setShowStatusDialog(true)
  }

  const handleUpdateStatus = async () => {
    if (!newStatus) return
    
    setUpdatingStatus(true)
    try {
      const res = await fetch(`/api/purchase-orders/${params?.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      })

      const data = await res.json()

      if (res.ok) {
        toast({
          title: "成功",
          description: "订单状态已更新",
        })
        // 刷新数据
        await loadPurchaseOrder()
        setShowStatusDialog(false)
      } else {
        toast({
          title: "更新失败",
          description: data.error || "更新状态时出错",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("更新状态失败:", error)
      toast({
        title: "更新失败",
        description: "更新状态时出错，请稍后重试",
        variant: "destructive",
      })
    } finally {
      setUpdatingStatus(false)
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
    return format(new Date(date), "yyyy/MM/dd")
  }

  const filterNotes = (notes: string | null) => {
    if (!notes) return ""
    let filtered = notes
    // 移除"由RFQ...自动生成"相关的行
    filtered = filtered.replace(/由RFQ.*?自动生成\s*/g, '')
    // 移除"采购方案："开头的行
    filtered = filtered.replace(/采购方案：[^\n]*\n?/g, '')
    // 移除产品比价分析信息（格式：产品名: 供应商对产品报价...）
    filtered = filtered.replace(/^[A-Z\u4e00-\u9fa5]+:\s+.+?(报价|价格优势).*$/gm, '')
    // 清理多余的空行
    filtered = filtered.replace(/\n{3,}/g, '\n\n').trim()
    return filtered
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
                <Badge className={statusColors[po.status] || statusColors.draft}>
                  {statusLabels[po.status] || po.status}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  创建于 {formatDate(po.created_at)}
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="mr-2 h-4 w-4" />
                  PDF文档
                  <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>选择操作</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handlePrintPDF}>
                  <Printer className="mr-2 h-4 w-4" />
                  打印PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleDownloadPDF}>
                  <Download className="mr-2 h-4 w-4" />
                  下载PDF（保存到网盘）
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {(po.status === "draft" || po.status === "sent") && (
              <Button
                variant="default"
                size="sm"
                onClick={() => setShowSendEmailDialog(true)}
                disabled={sendingEmail}
              >
                <Mail className="h-4 w-4 mr-2" />
                {sendingEmail ? "发送中..." : (po.status === "draft" ? "发送邮件" : "重新发送")}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleViewFiles}
            >
              <FolderOpen className="h-4 w-4 mr-2" />
              查看文件
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenStatusDialog}
            >
              <Edit className="h-4 w-4 mr-2" />
              修改状态
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/purchase-orders/${po.id}/edit`)}
              disabled={po.status !== "draft"}
              title={po.status !== "draft" ? "已发送的采购订单不能编辑" : ""}
            >
              <Edit className="h-4 w-4 mr-2" />
              编辑
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteDialog(true)}
              disabled={deleting || po.status !== "draft"}
              className="text-destructive hover:text-destructive"
              title={po.status !== "draft" ? "已发送的采购订单不能删除" : ""}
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
                  <label className="text-sm font-medium text-muted-foreground">来源RFQ</label>
                  {po.rfqs && po.rfq_id ? (
                    <div className="mt-1 flex items-center gap-2">
                      <Link
                        href={`/rfqs/${po.rfq_id}`}
                        className="text-primary hover:underline font-medium"
                      >
                        {po.rfqs.rfq_number}
                      </Link>
                      {(po as any).is_mixed_procurement && (
                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                          混合采购
                        </Badge>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 font-medium text-muted-foreground">-</p>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">订单日期</label>
                  <div className="mt-1 flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {formatDate(po.order_date)}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">预计交货日期</label>
                  <div className="mt-1 flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {formatDate(po.expected_delivery_date)}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">状态</label>
                  <div className="mt-1">
                    <Badge className={statusColors[po.status] || statusColors.draft}>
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
                        <TableHead>Part Number</TableHead>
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
                          <TableCell className="font-mono text-sm">{item.part_number || "-"}</TableCell>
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

          {/* 付款管理 */}
          <div className="mt-8">
            <PaymentManagerTab 
              purchaseOrderId={po.id} 
              poNumber={po.po_number}
            />
          </div>

          {/* 备注 */}
          {filterNotes(po.notes) && (
            <Card>
              <CardHeader>
                <CardTitle>备注</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap">{filterNotes(po.notes)}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* 发送邮件确认对话框 */}
      <AlertDialog open={showSendEmailDialog} onOpenChange={setShowSendEmailDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认发送采购订单邮件</AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>您确定要发送此采购订单邮件吗？</p>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-md border border-blue-200 dark:border-blue-800 mt-3">
                <p className="text-sm text-blue-900 dark:text-blue-100">
                  <strong>系统将执行以下操作：</strong>
                </p>
                <ul className="text-sm text-blue-800 dark:text-blue-200 mt-2 space-y-1 list-disc list-inside">
                  <li>自动生成 PDF 格式的采购订单</li>
                  <li>发送邮件至供应商邮箱</li>
                  <li>订单状态将更新为"已发送"</li>
                  <li>已发送的订单将无法编辑或删除</li>
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={sendingEmail}>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSendEmail}
              disabled={sendingEmail}
              className="bg-primary hover:bg-primary/90"
            >
              {sendingEmail ? "发送中..." : "确认发送"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 状态修改对话框 */}
      <Dialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>修改订单状态</DialogTitle>
            <DialogDescription>
              选择新的订单状态。状态更改会立即生效。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="status">订单状态</Label>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger id="status">
                  <SelectValue placeholder="选择状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-gray-500" />
                      草稿
                    </div>
                  </SelectItem>
                  <SelectItem value="sent">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500" />
                      已发送
                    </div>
                  </SelectItem>
                  <SelectItem value="confirmed">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-500" />
                      已确认
                    </div>
                  </SelectItem>
                  <SelectItem value="received">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-cyan-500" />
                      已收货
                    </div>
                  </SelectItem>
                  <SelectItem value="cancelled">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-500" />
                      已取消
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-md border border-blue-200 dark:border-blue-800">
              <p className="text-sm text-blue-900 dark:text-blue-100">
                <strong>提示：</strong>
              </p>
              <ul className="text-sm text-blue-800 dark:text-blue-200 mt-1 space-y-1 list-disc list-inside">
                <li>状态修改会立即生效</li>
                <li>仅「草稿」状态的订单可以编辑或删除</li>
                <li>建议按照业务流程顺序更新状态</li>
              </ul>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowStatusDialog(false)}
              disabled={updatingStatus}
            >
              取消
            </Button>
            <Button
              onClick={handleUpdateStatus}
              disabled={updatingStatus || !newStatus}
            >
              {updatingStatus ? "更新中..." : "确认更新"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除采购订单</AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>您确定要删除此采购订单吗？</p>
              <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-md border border-red-200 dark:border-red-800 mt-3">
                <p className="text-sm text-red-900 dark:text-red-100 font-medium">
                  ⚠️ 警告：此操作无法撤销
                </p>
                <p className="text-sm text-red-800 dark:text-red-200 mt-1">
                  删除后，所有相关的订单信息和产品明细将永久丢失。
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive hover:bg-destructive/90"
            >
              {deleting ? "删除中..." : "确认删除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  )
}

