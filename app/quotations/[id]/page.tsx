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
import { ArrowLeft, Edit, Send, Download, FileText, Trash2, FolderOpen } from "lucide-react"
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
  draft: "Draft",
  sent: "Sent",
  accepted: "Accepted",
  rejected: "Rejected",
  expired: "Expired",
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
      // 加载报价单（关联项目信息）
      const { data: quotation, error: quotationError } = await supabase
        .from("quotations")
        .select(`
          *,
          projects!inner(
            id,
            name,
            customer_name
          )
        `)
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
        title: "Loading Failed",
        description: error.message || "Unable to load quotation",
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

  // 查看文件（跳转到网盘，直接打开报价单文件夹）
  const handleViewFiles = () => {
    if (!quotation) return
    
    // 检查是否有完整的客户和项目信息
    if (!quotation.projects?.customer_name || !quotation.projects?.name) {
      toast({
        title: "信息不完整",
        description: "报价单缺少客户或项目信息，无法打开文件目录",
        variant: "destructive"
      })
      return
    }
    
    // 构建路径：客户名/项目名/Quotations/报价单号/
    const customerName = quotation.projects.customer_name
    const projectName = quotation.projects.name
    const quotationNumber = quotation.quotation_number
    
    // 跳转到新的 disk 页面，直接打开报价单号文件夹
    router.push(`/disk?path=${encodeURIComponent(`${customerName}/${projectName}/Quotations/${quotationNumber}`)}`)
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
          title: "Status Updated",
          description: "Quotation status updated to 'Sent'",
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
      // 使用 download endpoint，会自动保存到网盘
      const res = await fetch(`/api/quotations/${params?.id}/download`)
      if (!res.ok) throw new Error('Failed to generate PDF')

      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      // 添加时间戳到下载的文件名
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
      a.download = `Quotation-${quotation.quotation_number}_${timestamp}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast({
        title: "下载成功",
        description: "PDF 已生成并保存到网盘",
      })

      // 获取项目信息来构建完整路径
      const { data: projectData } = await supabase
        .from('projects')
        .select(`
          name,
          customers (name, short_name)
        `)
        .eq('id', quotation.project_id)
        .single()

      if (projectData) {
        const customer = (projectData as any).customers
        const customerName = customer?.short_name || customer?.name || 'Unknown'
        const projectName = projectData.name
        
        // 构建路径（使用原始名称，网盘会自动清理）
        const filePath = `${customerName}/${projectName}/quotations`
        
        // 延迟后跳转到网盘
        setTimeout(() => {
          window.open(`/disk?path=${encodeURIComponent(`${quotation.projects?.customer_name || 'Unknown'}/${quotation.projects?.name || ''}/Quotations`)}`, '_blank')
        }, 1500)
      } else {
        // 如果获取失败，跳转到网盘首页
        setTimeout(() => {
          window.open('/disk', '_blank')
        }, 1500)
      }
    } catch (error: any) {
      console.error('Error downloading PDF:', error)
      toast({
        title: "Download Failed",
        description: error.message || "Unable to generate PDF",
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
          `Quotation already converted to order ${data.existing_order.order_number}. View the order?`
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
        title: "Conversion Successful",
        description: `Sales order ${data.order.order_number} created`,
      })

      router.push(`/orders/${data.order.id}`)
    } catch (error: any) {
      console.error('Error converting to order:', error)
      toast({
        title: "Conversion Failed",
        description: error.message || "Unable to convert to sales order",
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
        title: "Cannot Generate PI",
        description: "Please convert quotation to sales order first",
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
          `PI ${data.existing_invoice.invoice_number} already generated for this order. View it?`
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
        title: "PI Generated Successfully",
        description: `Proforma Invoice ${data.invoice.invoice_number} created`,
      })
      
      router.push(`/invoices/${data.invoice.id}`)
    } catch (error: any) {
      toast({
        title: "Generation Failed",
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
        title: "Cannot Delete",
        description: "Only draft quotations can be deleted",
        variant: "destructive",
      })
      return
    }

    const confirmed = confirm('Are you sure you want to delete this quotation? This action cannot be undone.')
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
        title: "Deletion Successful",
        description: "Quotation deleted",
      })

      router.push('/quotations')
    } catch (error: any) {
      toast({
        title: "Deletion Failed",
        description: error.message || "Unable to delete quotation",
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
            <p className="mt-4 text-muted-foreground">Loading...</p>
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
            <p className="text-muted-foreground">Quotation not found</p>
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
              onClick={() => router.push(`/projects/${quotation.project_id}`)}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Project
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-black tracking-tight text-foreground">
                  Quotation #{quotation.quotation_number}
                </h1>
                <Badge className={`${statusColors[quotation.status]} text-white`}>
                  {statusLabels[quotation.status] || quotation.status}
                </Badge>
              </div>
              <p className="text-muted-foreground mt-2">
                Customer: {quotation.customer_name} | Project: {quotation.project_id}
              </p>
            </div>
          </div>

          {/* 操作按钮 */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-3">
                {quotation.status === 'draft' && (
                  <Button onClick={handleEdit} variant="default">
                    <Edit className="mr-2 h-4 w-4" />
                    Edit
                  </Button>
                )}
                
                <Button onClick={() => setSendDialogOpen(true)} variant="outline">
                  <Send className="mr-2 h-4 w-4" />
                  Send Email
                </Button>

                <Button onClick={handleDownloadPDF} variant="outline" disabled={loading}>
                  <Download className="mr-2 h-4 w-4" />
                  Download PDF
                </Button>

                <Button onClick={handleViewFiles} variant="outline">
                  <FolderOpen className="mr-2 h-4 w-4" />
                  查看文件
                </Button>

                <Button 
                  onClick={handleConvertToOrder} 
                  variant="outline"
                  disabled={isConvertingToOrder || !!relatedOrder}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  {relatedOrder ? 'Converted' : 'Convert to Order'}
                </Button>

                {relatedOrder && (
                  <Button 
                    onClick={handleGeneratePI} 
                    variant="outline"
                    disabled={isGeneratingPI}
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Generate PI
                  </Button>
                )}

                {quotation.status === 'draft' && (
                  <Button onClick={handleDelete} variant="destructive">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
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
              allowEditIncoterm: true,  // 显示贸易条款，但只读模式下会禁用编辑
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
            <DialogTitle>Send Quotation</DialogTitle>
            <DialogDescription>
              Your default email client will open. You can edit the email content before sending.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSendDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSendEmail}>
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 生成PI对话框 */}
      <Dialog open={showGeneratePIDialog} onOpenChange={setShowGeneratePIDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Proforma Invoice (PI)</DialogTitle>
            <DialogDescription>
              Generate Proforma Invoice for order {relatedOrder?.order_number}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowGeneratePIDialog(false)}
              disabled={isGeneratingPI}
            >
              Cancel
            </Button>
            <Button onClick={confirmGeneratePI} disabled={isGeneratingPI}>
              {isGeneratingPI ? "Generating..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
