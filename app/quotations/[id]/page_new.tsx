"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ArrowLeft, Edit, Send, Download, FileText, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { 
  UnifiedDocumentEditor, 
  type DocumentEditorData,
  type DocumentItem
} from "@/components/document/unified-document-editor"

const statusColors: Record<string, string> = {
  draft: "bg-gray-500",
  sent: "bg-blue-500",
  accepted: "bg-green-500",
  rejected: "bg-red-500",
  expired: "bg-orange-500",
}

const statusLabels: Record<string, string> = {
  draft: "草稿",
  sent: "已发送",
  accepted: "已接受",
  rejected: "已拒绝",
  expired: "已过期",
}

export default function QuotationDetailPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [quotation, setQuotation] = useState<any>(null)
  const [quotationData, setQuotationData] = useState<DocumentEditorData | null>(null)
  const [relatedOrder, setRelatedOrder] = useState<any>(null)
  const [sendDialogOpen, setSendDialogOpen] = useState(false)
  const [isConvertingToOrder, setIsConvertingToOrder] = useState(false)
  const [showGeneratePIDialog, setShowGeneratePIDialog] = useState(false)
  const [isGeneratingPI, setIsGeneratingPI] = useState(false)

  useEffect(() => {
    if (params?.id) {
      loadQuotation()
      checkRelatedOrder()
    }
  }, [params?.id])

  const checkRelatedOrder = async () => {
    if (!params?.id) return
    
    try {
      const { data: orders } = await supabase
        .from('orders')
        .select('id, order_number, status')
        .eq('quotation_id', params.id as string)
        .order('created_at', { ascending: false })
        .limit(1)

      if (orders && orders.length > 0) {
        setRelatedOrder(orders[0])
      }
    } catch (error) {
      console.error('Error checking related order:', error)
    }
  }

  const loadQuotation = async () => {
    setLoading(true)
    try {
      // 加载报价单
      const { data: quotation, error: quotationError } = await supabase
        .from("quotations")
        .select("*")
        .eq("id", params?.id as string)
        .single()

      if (quotationError) throw quotationError

      setQuotation(quotation)

      // 加载报价单明细
      const { data: itemsData, error: itemsError } = await supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", params?.id as string)
        .order("sort_order")

      if (itemsError) throw itemsError

      // 获取产品信息（SKU、Part Number、描述、重量和体积）
      const productIds = itemsData.map(item => item.product_id).filter(Boolean)
      const skus = itemsData.map(item => {
        if (item.cost_info && typeof item.cost_info === 'object') {
          return item.cost_info.sku
        }
        return null
      }).filter(Boolean)

      let productsMap: { [key: string]: any } = {}

      if (productIds.length > 0 || skus.length > 0) {
        let query = supabase
          .from('products')
          .select('id, sku, part_number, description, weight, volume')

        if (productIds.length > 0) {
          query = query.or(`id.in.(${productIds.join(',')}),sku.in.(${skus.join(',')})`)
        } else {
          query = query.in('sku', skus)
        }

        const { data: products } = await query

        if (products) {
          productsMap = products.reduce((acc, p) => {
            acc[p.id] = p
            acc[p.sku] = p
            return acc
          }, {} as { [key: string]: any })
        }
      }

      // 转换为 DocumentItem 格式
      const loadedItems: DocumentItem[] = itemsData.map((item, index) => {
        let product = null
        if (item.product_id && productsMap[item.product_id]) {
          product = productsMap[item.product_id]
        } else if (item.cost_info?.sku && productsMap[item.cost_info.sku]) {
          product = productsMap[item.cost_info.sku]
        }

        const costPrice = item.cost_info?.cost_price || 0
        const weight = product?.weight || 0
        const volume = product?.volume || 0
        const sku = product?.sku || item.cost_info?.sku || ''
        const partNumber = product?.part_number || item.cost_info?.part_number || ''
        const description = item.description || product?.description || ''

        return {
          id: item.id || `item-${index}`,
          product_id: item.product_id || undefined,
          product_name: item.product_name,
          description,
          sku,
          part_number: partNumber,
          quantity: item.quantity,
          cost_price: costPrice,
          profit_margin: item.profit_margin || 0,
          unit_price: item.unit_price,
          total: item.total_price || item.unit_price * item.quantity,
          weight,
          volume,
        }
      })

      // 构建 DocumentEditorData
      const data: DocumentEditorData = {
        documentNumber: quotation.quotation_number,
        projectId: quotation.project_id,
        customerId: quotation.customer_id,
        customerName: quotation.customer_name,
        validUntil: quotation.expired_at 
          ? new Date(quotation.expired_at).toISOString().split("T")[0] 
          : "",
        items: loadedItems,
        notes: quotation.notes || "",
        terms: quotation.terms_and_conditions || "",
        currency: quotation.currency || "USD",
        exchangeRate: quotation.exchange_rate || 1.0,
        incoterm: quotation.incoterm || "FOB",
        costBreakdown: quotation.cost_breakdown || {},
        portOfLoading: quotation.port_of_loading || "",
        portOfDestination: quotation.port_of_destination || "",
        manualWeight: quotation.total_weight || null,
        manualVolume: quotation.total_volume || null,
      }

      setQuotationData(data)
    } catch (error: any) {
      console.error("Error loading quotation:", error)
      toast({
        title: "加载失败",
        description: error.message || "无法加载报价单",
        variant: "destructive",
      })
      router.push("/quotations")
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = () => {
    router.push(`/quotations/${params?.id}/edit`)
  }

  const handleSendEmail = async () => {
    if (!quotation) return

    const subject = encodeURIComponent(`报价单 ${quotation.quotation_number}`)
    const body = encodeURIComponent(`您好，\n\n请查收报价单 ${quotation.quotation_number}。\n\n祝好！`)
    
    window.location.href = `mailto:?subject=${subject}&body=${body}`
    
    setSendDialogOpen(false)
    
    // 更新状态为已发送
    try {
      const { error } = await supabase
        .from('quotations')
        .update({ status: 'sent' })
        .eq('id', params?.id as string)

      if (!error) {
        setQuotation({ ...quotation, status: 'sent' })
        toast({
          title: "状态已更新",
          description: "报价单状态已更新为'已发送'",
        })
      }
    } catch (error) {
      console.error('Error updating status:', error)
    }
  }

  const handleDownloadPDF = async () => {
    if (!quotation) return

    setLoading(true)
    try {
      const res = await fetch(`/api/quotations/${params?.id}/pdf`)
      if (!res.ok) throw new Error('Failed to generate PDF')

      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `报价单-${quotation.quotation_number}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast({
        title: "下载成功",
        description: "PDF已生成并下载",
      })
    } catch (error: any) {
      console.error('Error downloading PDF:', error)
      toast({
        title: "下载失败",
        description: error.message || "无法生成PDF",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleConvertToOrder = async () => {
    if (!quotation) return

    setIsConvertingToOrder(true)
    try {
      const res = await fetch(`/api/quotations/${params?.id}/convert-to-order`, {
        method: 'POST',
      })

      const data = await res.json()

      if (res.status === 409 && data.existing_order) {
        const confirmView = confirm(
          `报价单已转换为订单 ${data.existing_order.order_number}，是否查看该订单？`
        )
        if (confirmView) {
          router.push(`/orders/${data.existing_order.id}`)
        }
        setRelatedOrder(data.existing_order)
        return
      }
      
      if (!res.ok) {
        throw new Error(data.error || "Failed to convert to order")
      }

      toast({
        title: "转换成功",
        description: `已创建销售订单 ${data.order.order_number}`,
      })

      router.push(`/orders/${data.order.id}`)
    } catch (error: any) {
      console.error('Error converting to order:', error)
      toast({
        title: "转换失败",
        description: error.message || "无法转换为销售订单",
        variant: "destructive",
      })
    } finally {
      setIsConvertingToOrder(false)
    }
  }

  const handleGeneratePI = async () => {
    if (!quotation) return
    
    if (!relatedOrder) {
      toast({
        title: "无法生成PI",
        description: "请先将报价单转换为销售订单",
        variant: "destructive"
      })
      return
    }
    
    setShowGeneratePIDialog(true)
  }

  const confirmGeneratePI = async () => {
    if (!quotation || !relatedOrder) return
    
    setIsGeneratingPI(true)
    try {
      const res = await fetch(`/api/orders/${relatedOrder.id}/generate-pi`, {
        method: 'POST'
      })
      
      const data = await res.json()
      
      if (res.status === 409 && data.existing_invoice) {
        const confirmView = confirm(
          `订单已生成PI ${data.existing_invoice.invoice_number}，是否查看？`
        )
        if (confirmView) {
          router.push(`/invoices/${data.existing_invoice.id}`)
        }
        return
      }
      
      if (!res.ok) {
        throw new Error(data.error || "生成PI失败")
      }
      
      toast({
        title: "PI生成成功",
        description: `已生成形式发票 ${data.invoice.invoice_number}`,
      })
      
      router.push(`/invoices/${data.invoice.id}`)
    } catch (error: any) {
      toast({
        title: "生成失败",
        description: error.message,
        variant: "destructive"
      })
    } finally {
      setIsGeneratingPI(false)
      setShowGeneratePIDialog(false)
    }
  }

  const handleDelete = async () => {
    if (!quotation) return

    if (quotation.status !== 'draft') {
      toast({
        title: "无法删除",
        description: "只能删除草稿状态的报价单",
        variant: "destructive",
      })
      return
    }

    const confirmed = confirm('确定要删除此报价单吗？此操作无法撤销。')
    if (!confirmed) return

    setLoading(true)
    try {
      const res = await fetch(`/api/quotations/${params?.id}`, {
        method: 'DELETE',
      })

      if (!res.ok) {
        throw new Error('删除失败')
      }

      toast({
        title: "删除成功",
        description: "报价单已删除",
      })

      router.push('/quotations')
    } catch (error: any) {
      toast({
        title: "删除失败",
        description: error.message || "无法删除报价单",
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

  if (!quotation || !quotationData) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <p className="text-muted-foreground">未找到报价单</p>
          </div>
        </div>
      </MainLayout>
    )
  }

  return (
    <>
      <MainLayout>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* 返回按钮和标题 */}
          <div className="mb-8">
            <Button
              variant="ghost"
              onClick={() => router.push('/quotations')}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              返回列表
            </Button>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-black tracking-tight text-foreground">
                  报价单 #{quotation.quotation_number}
                </h1>
                <p className="text-muted-foreground mt-2">
                  客户: {quotation.customer_name} | 项目: {quotation.project_id}
                </p>
              </div>
              <Badge className={`${statusColors[quotation.status]} text-white`}>
                {statusLabels[quotation.status] || quotation.status}
              </Badge>
            </div>
          </div>

          {/* 操作按钮 */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-3">
                {quotation.status === 'draft' && (
                  <Button onClick={handleEdit} variant="default">
                    <Edit className="mr-2 h-4 w-4" />
                    编辑
                  </Button>
                )}
                
                <Button onClick={() => setSendDialogOpen(true)} variant="outline">
                  <Send className="mr-2 h-4 w-4" />
                  发送邮件
                </Button>

                <Button onClick={handleDownloadPDF} variant="outline" disabled={loading}>
                  <Download className="mr-2 h-4 w-4" />
                  下载PDF
                </Button>

                <Button 
                  onClick={handleConvertToOrder} 
                  variant="outline"
                  disabled={isConvertingToOrder || !!relatedOrder}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  {relatedOrder ? '已转订单' : '转销售订单'}
                </Button>

                {relatedOrder && (
                  <Button 
                    onClick={handleGeneratePI} 
                    variant="outline"
                    disabled={isGeneratingPI}
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    生成PI
                  </Button>
                )}

                {quotation.status === 'draft' && (
                  <Button onClick={handleDelete} variant="destructive">
                    <Trash2 className="mr-2 h-4 w-4" />
                    删除
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 统一文档编辑器 - 只读模式 */}
          <UnifiedDocumentEditor
            config={{
              mode: 'quotation',
              readonly: true,  // 只读模式
              showCostPrice: true,
              showProfitMargin: true,
              allowEditPrice: false,
              showValidUntil: true,
              allowEditIncoterm: false,
            }}
            initialData={quotationData}
            onSave={async () => {}} // 只读模式，不需要保存
            onCancel={() => {}} // 只读模式，不需要取消
          />
        </div>
      </MainLayout>

      {/* 发送邮件对话框 */}
      <Dialog open={sendDialogOpen} onOpenChange={setSendDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>发送报价单</DialogTitle>
            <DialogDescription>
              将打开默认邮件客户端，您可以编辑邮件内容后发送
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSendDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSendEmail}>
              确定
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 生成PI对话框 */}
      <Dialog open={showGeneratePIDialog} onOpenChange={setShowGeneratePIDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>生成形式发票（PI）</DialogTitle>
            <DialogDescription>
              将为订单 {relatedOrder?.order_number} 生成形式发票
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowGeneratePIDialog(false)}
              disabled={isGeneratingPI}
            >
              取消
            </Button>
            <Button onClick={confirmGeneratePI} disabled={isGeneratingPI}>
              {isGeneratingPI ? "生成中..." : "确定"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
