"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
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
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { 
  ArrowLeft, 
  Edit, 
  Send, 
  Download, 
  Printer,
  FileText,
  Calendar,
  Building2,
  User,
  Mail,
  Phone,
  MapPin
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"

interface QuotationItem {
  id: string
  product_name: string
  description?: string
  quantity: number
  unit: string
  unit_price: number
  total_price: number
  sort_order: number
}

interface Quotation {
  id: string
  quotation_number: string
  version: number
  status: string
  project_id: string
  customer_id: string
  customer_name: string
  currency: string
  total_amount: number
  discount: number
  final_amount: number
  notes?: string
  terms_and_conditions?: string
  expired_at?: string
  sent_at?: string
  created_at: string
  updated_at: string
  projects?: {
    name: string
    project_number: string
  }
  customers?: {
    name: string
    email?: string
    phone?: string
    address?: string
    city?: string
    country?: string
  }
}

const statusColors: Record<string, string> = {
  Draft: "bg-gray-500",
  Sent: "bg-blue-500",
  Accepted: "bg-green-500",
  Rejected: "bg-red-500",
  Expired: "bg-orange-500",
}

const statusLabels: Record<string, string> = {
  Draft: "草稿",
  Sent: "已发送",
  Accepted: "已接受",
  Rejected: "已拒绝",
  Expired: "已过期",
}

export default function QuotationDetailPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const { toast } = useToast()

  const [quotation, setQuotation] = useState<Quotation | null>(null)
  const [items, setItems] = useState<QuotationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [sendDialogOpen, setSendDialogOpen] = useState(false)

  useEffect(() => {
    if (params?.id) {
      loadQuotation()
    }
  }, [params?.id])

  const loadQuotation = async () => {
    setLoading(true)
    try {
      // Load quotation with relations
      const { data: quotationData, error: quotationError } = await supabase
        .from("quotations")
        .select(`
          *,
          projects (name, project_number),
          customers (name, email, phone, address, city, country)
        `)
        .eq("id", params?.id as string)
        .single()

      if (quotationError) throw quotationError

      // Load quotation items
      const { data: itemsData, error: itemsError } = await supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", params?.id as string)
        .order("sort_order")

      if (itemsError) throw itemsError

      setQuotation(quotationData)
      setItems(itemsData || [])
    } catch (error) {
      console.error("Error loading quotation:", error)
      toast({
        title: "加载失败",
        description: "无法加载报价单详情",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Handle edit
  const handleEdit = () => {
    router.push(`/quotations/${params?.id}/edit`)
  }

  // Handle send button click
  const handleSendClick = () => {
    setSendDialogOpen(true)
  }

  // Handle confirm send
  const handleConfirmSend = async () => {
    if (!quotation) return

    setLoading(true)
    setSendDialogOpen(false)
    
    try {
      const response = await fetch(`/api/quotations/${quotation.id}/send`, {
        method: 'POST',
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "发送失败")
      }

      toast({
        title: "发送成功",
        description: "报价单PDF已通过邮件发送给客户",
      })

      // Reload quotation
      loadQuotation()
    } catch (error: any) {
      console.error("Error sending quotation:", error)
      toast({
        title: "发送失败",
        description: error?.message || "无法发送报价单",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Handle print
  const handlePrint = () => {
    window.print()
  }

  // Handle download PDF (Chinese)
  const handleDownloadPDF = async () => {
    if (!quotation) return

    setLoading(true)
    try {
      const response = await fetch(`/api/quotations/${quotation.id}/download?lang=zh`)
      
      if (!response.ok) {
        throw new Error("生成PDF失败")
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `Quotation-${quotation.quotation_number}-CN.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast({
        title: "下载成功",
        description: "PDF文件已开始下载",
      })
    } catch (error: any) {
      console.error("Error downloading PDF:", error)
      toast({
        title: "下载失败",
        description: error?.message || "无法下载PDF文件",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Handle download PDF (English)
  const handleDownloadPDFEnglish = async () => {
    if (!quotation) return

    setLoading(true)
    try {
      const response = await fetch(`/api/quotations/${quotation.id}/download?lang=en`)
      
      if (!response.ok) {
        throw new Error("Failed to generate PDF")
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `Quotation-${quotation.quotation_number}-EN.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast({
        title: "Download Successful",
        description: "PDF file download started",
      })
    } catch (error: any) {
      console.error("Error downloading PDF:", error)
      toast({
        title: "Download Failed",
        description: error?.message || "Unable to download PDF",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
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

  if (!quotation) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground" />
            <p className="mt-4 text-lg font-medium">未找到报价单</p>
            <Button
              onClick={() => router.push("/quotations")}
              className="mt-4"
              variant="outline"
            >
              返回列表
            </Button>
          </div>
        </div>
      </MainLayout>
    )
  }

  const project = Array.isArray(quotation.projects) 
    ? quotation.projects[0] 
    : quotation.projects

  const customer = Array.isArray(quotation.customers)
    ? quotation.customers[0]
    : quotation.customers

  return (
    <>
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            background: white;
          }
          .print-section {
            page-break-inside: avoid;
          }
        }
      `}</style>
      <MainLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-4 no-print"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回
          </Button>

          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-black tracking-tight text-foreground">
                报价单 #{quotation.quotation_number}
              </h1>
              <div className="flex items-center gap-3 mt-2">
                <Badge className={statusColors[quotation.status]}>
                  {statusLabels[quotation.status] || quotation.status}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  版本 {quotation.version}
                </span>
                <span className="text-sm text-muted-foreground">
                  创建于 {format(new Date(quotation.created_at), "yyyy-MM-dd HH:mm")}
                </span>
              </div>
            </div>

            <div className="flex gap-2 no-print">
              {quotation.status === "Draft" && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleEdit}
                  disabled={loading}
                >
                  <Edit className="mr-2 h-4 w-4" />
                  编辑
                </Button>
              )}
              {quotation.status === "Draft" && (
                <Button 
                  variant="default" 
                  size="sm"
                  onClick={handleSendClick}
                  disabled={loading}
                >
                  <Send className="mr-2 h-4 w-4" />
                  发送
                </Button>
              )}
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleDownloadPDF}
                disabled={loading}
              >
                <Download className="mr-2 h-4 w-4" />
                导出PDF (中文)
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleDownloadPDFEnglish}
                disabled={loading}
              >
                <Download className="mr-2 h-4 w-4" />
                Export PDF (EN)
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={handlePrint}
                disabled={loading}
              >
                <Printer className="mr-2 h-4 w-4" />
                打印
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Project & Customer Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">基本信息</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Project */}
                {project && (
                  <div className="flex items-start gap-3">
                    <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">项目</p>
                      <p className="font-medium">
                        {project.name} ({project.project_number})
                      </p>
                    </div>
                  </div>
                )}

                <Separator />

                {/* Customer */}
                {customer && (
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                      <div>
                        <p className="text-sm text-muted-foreground">客户</p>
                        <p className="font-medium">{customer.name}</p>
                      </div>
                    </div>

                    {customer.email && (
                      <div className="flex items-center gap-3 pl-8">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <p className="text-sm">{customer.email}</p>
                      </div>
                    )}

                    {customer.phone && (
                      <div className="flex items-center gap-3 pl-8">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <p className="text-sm">{customer.phone}</p>
                      </div>
                    )}

                    {customer.address && (
                      <div className="flex items-start gap-3 pl-8">
                        <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div className="text-sm">
                          <p>{customer.address}</p>
                          {customer.city && customer.country && (
                            <p className="text-muted-foreground">
                              {customer.city}, {customer.country}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Items */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">报价明细</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[40%]">产品名称</TableHead>
                      <TableHead className="w-[15%] text-right">数量</TableHead>
                      <TableHead className="w-[15%] text-right">单价</TableHead>
                      <TableHead className="w-[15%] text-right">金额</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{item.product_name}</p>
                            {item.description && (
                              <p className="text-sm text-muted-foreground">
                                SKU: {item.description}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          {item.quantity} {item.unit}
                        </TableCell>
                        <TableCell className="text-right">
                          {quotation.currency} {item.unit_price.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {quotation.currency} {item.total_price.toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <div className="mt-6 flex justify-end">
                  <div className="w-64 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">小计：</span>
                      <span>{quotation.currency} {quotation.total_amount.toFixed(2)}</span>
                    </div>
                    {quotation.discount > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">折扣：</span>
                        <span className="text-red-600">
                          -{quotation.currency} {quotation.discount.toFixed(2)}
                        </span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex justify-between font-semibold text-lg">
                      <span>总计：</span>
                      <span>{quotation.currency} {quotation.final_amount.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Terms & Notes */}
            {(quotation.terms_and_conditions || quotation.notes) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {quotation.notes && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">内部备注</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm whitespace-pre-wrap">{quotation.notes}</p>
                    </CardContent>
                  </Card>
                )}

                {quotation.terms_and_conditions && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">条款与条件</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm whitespace-pre-wrap">
                        {quotation.terms_and_conditions}
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Dates */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">重要日期</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">创建日期</p>
                    <p className="text-sm font-medium">
                      {format(new Date(quotation.created_at), "yyyy-MM-dd")}
                    </p>
                  </div>
                </div>

                {quotation.sent_at && (
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">发送日期</p>
                      <p className="text-sm font-medium">
                        {format(new Date(quotation.sent_at), "yyyy-MM-dd")}
                      </p>
                    </div>
                  </div>
                )}

                {quotation.expired_at && (
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">有效期至</p>
                      <p className="text-sm font-medium">
                        {format(new Date(quotation.expired_at), "yyyy-MM-dd")}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Actions */}
            <Card className="no-print">
              <CardHeader>
                <CardTitle className="text-lg">快速操作</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full justify-start">
                  <FileText className="mr-2 h-4 w-4" />
                  创建新版本
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <FileText className="mr-2 h-4 w-4" />
                  转换为订单
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <FileText className="mr-2 h-4 w-4" />
                  查看历史
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>

    {/* Send Confirmation Dialog */}
    <Dialog open={sendDialogOpen} onOpenChange={setSendDialogOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>确认发送报价单</DialogTitle>
          <DialogDescription>
            您确定要将报价单 <strong>#{quotation?.quotation_number}</strong> 发送给客户吗？
            <br />
            <br />
            <strong>系统将执行以下操作：</strong>
            <br />
            • 自动生成英文版PDF报价单
            <br />
            • 通过邮件将PDF发送给客户（{quotation?.customers && (Array.isArray(quotation.customers) ? quotation.customers[0]?.email : quotation.customers?.email)}）
            <br />
            • 报价单状态更改为"已发送"
            <br />
            • 记录发送时间
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setSendDialogOpen(false)}
            disabled={loading}
          >
            取消
          </Button>
          <Button
            onClick={handleConfirmSend}
            disabled={loading}
          >
            {loading ? "发送中..." : "确认发送邮件"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  )
}
