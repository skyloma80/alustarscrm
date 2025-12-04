"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ArrowLeft, Edit, Send, Download, Printer, DollarSign, FileText } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { IncotermCostBreakdownV2 } from "@/components/quotation/incoterm-cost-breakdown-v2"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { format } from "date-fns"

interface ProductItem {
  id: string
  product_id?: string
  product_name: string
  description?: string
  sku: string
  part_number?: string
  quantity: number
  cost_price: number
  unit_price: number
  total: number
}

const statusColors: Record<string, string> = {
  draft: "bg-gray-500",
  sent: "bg-blue-500",
  accepted: "bg-green-500",
  rejected: "bg-red-500",
  expired: "bg-orange-500",
}

export default function QuotationDetailPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [quotation, setQuotation] = useState<any>(null)
  const [quotationNumber, setQuotationNumber] = useState("")
  const [customerName, setCustomerName] = useState("")
  const [status, setStatus] = useState("")
  const [version, setVersion] = useState(0)
  const [createdAt, setCreatedAt] = useState("")
  const [validUntil, setValidUntil] = useState<string>("")
  const [items, setItems] = useState<ProductItem[]>([])
  const [notes, setNotes] = useState("")
  const [terms, setTerms] = useState("")
  const [currency, setCurrency] = useState("USD")
  const [incoterm, setIncoterm] = useState("FOB")
  const [costBreakdown, setCostBreakdown] = useState<Record<string, number>>({})
  const [portOfLoading, setPortOfLoading] = useState("")
  const [portOfDestination, setPortOfDestination] = useState("")
  const [chinaPorts, setChinaPorts] = useState<Array<{code: string, name: string, name_cn: string}>>([])
  const [allPorts, setAllPorts] = useState<Array<{code: string, name: string, name_cn: string}>>([])
  const [totalWeight, setTotalWeight] = useState(0)
  const [totalVolume, setTotalVolume] = useState(0)
  const [sendDialogOpen, setSendDialogOpen] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false)
  const [diskPDFs, setDiskPDFs] = useState<Array<{id: string, name: string, path: string, created_at: string, size: number}>>([])
  const [loadingDiskPDFs, setLoadingDiskPDFs] = useState(false)
  const [isConvertingToOrder, setIsConvertingToOrder] = useState(false)
  const [showGeneratePIDialog, setShowGeneratePIDialog] = useState(false)
  const [isGeneratingPI, setIsGeneratingPI] = useState(false)
  const [relatedOrder, setRelatedOrder] = useState<any>(null)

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

  const subtotal = items.reduce((sum, item) => sum + item.total, 0)
  const incotermTotal = Object.values(costBreakdown).reduce((sum, val) => sum + (parseFloat(String(val)) || 0), 0)
  const grandTotal = subtotal + incotermTotal

  useEffect(() => {
    if (params?.id) {
      loadQuotation()
      checkRelatedOrder()
    }
  }, [params?.id])

  // 检查是否有关联的订单
  const checkRelatedOrder = async () => {
    if (!params?.id) return
    
    try {
      const { data: orders } = await supabase
        .from('orders')
        .select('id, order_number, status')
        .eq('quotation_id', params.id as string)
        .maybeSingle()
      
      setRelatedOrder(orders)
    } catch (error) {
      console.error('检查关联订单失败:', error)
    }
  }

  // 加载港口列表
  useEffect(() => {
    loadPorts()
  }, [])

  const loadPorts = async () => {
    try {
      const { data: chinaPorts, error: chinaError } = await supabase
        .from('ports')
        .select('code, name, name_cn')
        .eq('is_active', true)
        .eq('country', 'China')
        .order('sort_order')
      
      if (chinaError) throw chinaError
      setChinaPorts(chinaPorts || [])
      
      const { data: internationalPorts, error: intlError } = await supabase
        .from('ports')
        .select('code, name, name_cn')
        .eq('is_active', true)
        .neq('country', 'China')
        .order('sort_order')
      
      if (intlError) throw intlError
      setAllPorts(internationalPorts || [])
    } catch (error) {
      console.error('Failed to load ports:', error)
    }
  }

  const loadQuotation = async () => {
    setLoading(true)
    try {
      const { data: quotation, error: quotationError } = await supabase
        .from("quotations")
        .select("*")
        .eq("id", params?.id as string)
        .single()

      if (quotationError) throw quotationError

      const { data: itemsData, error: itemsError } = await supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", params?.id as string)
        .order("sort_order")

      if (itemsError) throw itemsError
      
      setQuotation(quotation)
      setQuotationNumber(quotation.quotation_number)
      setCustomerName(quotation.customer_name)
      setStatus(quotation.status)
      setVersion(quotation.version)
      setCreatedAt(quotation.created_at)
      setValidUntil(quotation.expired_at ? new Date(quotation.expired_at).toISOString().split("T")[0] : "")
      setNotes(quotation.notes || "")
      setTerms(quotation.terms_and_conditions || "")
      setCurrency(quotation.currency || "USD")
      setIncoterm(quotation.incoterm || "FOB")
      setCostBreakdown(quotation.cost_breakdown || {})
      setPortOfLoading(quotation.port_of_loading || "")
      setPortOfDestination(quotation.port_of_destination || "")
      setTotalWeight(quotation.total_weight || 0)
      setTotalVolume(quotation.total_volume || 0)

      // 获取产品信息
      const productIds = itemsData.map(item => item.product_id).filter(Boolean)
      let productsMap: { [key: string]: any } = {}
      
      if (productIds.length > 0) {
        const { data: products } = await supabase
          .from('products')
          .select('id, sku, part_number, description, weight, volume')
          .in('id', productIds)
        
        if (products) {
          productsMap = products.reduce((acc, p) => {
            acc[p.id] = p
            return acc
          }, {} as { [key: string]: any })
        }
      }

      const loadedItems = itemsData.map((item) => {
        const product = item.product_id ? productsMap[item.product_id] : null
        
        let costPrice = 0
        if (item.cost_info && typeof item.cost_info === 'object') {
          costPrice = item.cost_info.cost_price || item.cost_info.cost || 0
        }
        
        let sku = product?.sku || ''
        if (!sku && item.cost_info && typeof item.cost_info === 'object') {
          sku = item.cost_info.sku || ''
        }
        
        let partNumber = product?.part_number || ''
        if (!partNumber && item.cost_info && typeof item.cost_info === 'object') {
          partNumber = item.cost_info.part_number || ''
        }
        
        return {
          id: item.id,
          product_id: item.product_id,
          product_name: item.product_name,
          description: product?.description || item.description || "",
          sku: sku,
          part_number: partNumber,
          quantity: item.quantity,
          cost_price: costPrice,
          unit_price: item.unit_price,
          total: item.total_price,
        }
      })
      setItems(loadedItems)
    } catch (error) {
      console.error("Error loading quotation:", error)
      toast({
        title: "加载失败",
        description: "无法加载报价单信息",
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

  // Load disk PDFs
  const loadDiskPDFs = async () => {
    if (!quotation) return
    
    setLoadingDiskPDFs(true)
    try {
      const { data, error } = await supabase
        .from('files')
        .select('id, name, path, created_at, size')
        .eq('scope', 'quotation')
        .eq('ref_id', quotation.id)
        .eq('type', 'application/pdf')
        .order('created_at', { ascending: false })
      
      if (error) throw error
      setDiskPDFs(data || [])
    } catch (error) {
      console.error('Failed to load disk PDFs:', error)
    } finally {
      setLoadingDiskPDFs(false)
    }
  }

  // Handle send button click
  const handleSendClick = () => {
    setSendDialogOpen(true)
    loadDiskPDFs() // 加载网盘PDF
  }

  // Handle preview PDF
  const handlePreviewPDF = async () => {
    if (!quotation) return

    // 如果网盘中有PDF，直接打开
    if (diskPDFs.length > 0) {
      const englishPDF = diskPDFs.find(pdf => pdf.name.includes('-en.pdf'))
      const pdfToOpen = englishPDF || diskPDFs[0]
      
      // 从Supabase Storage获取签名URL（有效期1小时）
      const { data, error } = await supabase
        .storage
        .from('documents')
        .createSignedUrl(pdfToOpen.path, 3600) // 1小时有效期
      
      if (error) {
        console.error('获取签名URL失败:', error)
        toast({
          title: "打开失败",
          description: "无法获取文件访问权限",
          variant: "destructive",
        })
        return
      }
      
      if (data?.signedUrl) {
        window.open(data.signedUrl, '_blank')
        toast({
          title: "已打开PDF",
          description: "从网盘打开已保存的PDF",
        })
      }
      return
    }

    // 如果网盘没有，重新生成
    setIsGeneratingPreview(true)
    
    try {
      const response = await fetch(`/api/quotations/${quotation.id}/preview-pdf`, {
        method: 'POST',
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "生成预览失败")
      }

      const data = await response.json()
      setPreviewUrl(data.previewUrl)
      
      // 在新窗口打开预览
      window.open(data.previewUrl, '_blank')
      
      toast({
        title: "预览已生成",
        description: "PDF已在新窗口打开",
      })
    } catch (error: any) {
      console.error("Error previewing PDF:", error)
      toast({
        title: "预览失败",
        description: error?.message || "无法生成PDF预览",
        variant: "destructive",
      })
    } finally {
      setIsGeneratingPreview(false)
    }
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

  // Handle download PDF
  const handleDownloadPDF = async () => {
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
      a.download = `Quotation-${quotationNumber}-EN.pdf`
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

  // Handle generate PI
  const handleGeneratePI = async () => {
    if (!quotation) return
    
    // 检查是否已有关联订单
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
      const response = await fetch(`/api/quotations/${quotation.id}/generate-pi`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: relatedOrder.id
        })
      })

      const data = await response.json()

      if (!response.ok) {
        if (data.existing_invoice) {
          const confirmView = window.confirm(
            `${data.error}\n发票号: ${data.existing_invoice.invoice_number}\n\n点击"确定"查看该发票`
          )
          
          if (confirmView) {
            router.push(`/invoices/${data.existing_invoice.id}`)
          }
          return
        }
        
        throw new Error(data.error || "生成PI失败")
      }

      toast({
        title: "生成成功",
        description: data.message,
      })
      
      setShowGeneratePIDialog(false)
      
      // 跳转到PI详情页
      router.push(`/invoices/${data.invoice.id}`)
    } catch (error: any) {
      console.error("生成PI失败:", error)
      toast({
        title: "生成失败",
        description: error?.message || "无法生成形式发票",
        variant: "destructive",
      })
    } finally {
      setIsGeneratingPI(false)
    }
  }

  // Handle convert to sales order
  const handleConvertToOrder = async () => {
    if (!quotation) return

    setIsConvertingToOrder(true)
    try {
      const response = await fetch(`/api/quotations/${quotation.id}/convert-to-order`, {
        method: 'POST',
      })

      const data = await response.json()

      if (!response.ok) {
        // 如果报价单已转换，提供跳转选项
        if (data.error === "Quotation already converted to order" && data.existing_order) {
          const confirmJump = window.confirm(
            `${data.message}\n\n点击"确定"查看该订单，点击"取消"留在当前页面`
          )
          
          if (confirmJump) {
            router.push(`/orders/${data.existing_order.id}`)
          }
          setRelatedOrder(data.existing_order)
          return
        }
        
        throw new Error(data.error || "Failed to convert to order")
      }

      toast({
        title: "转换成功",
        description: `已创建销售订单 ${data.order.order_number}`,
      })
      
      setRelatedOrder(data.order)

      // 跳转到订单详情页
      router.push(`/orders/${data.order.id}`)
    } catch (error: any) {
      console.error("Error converting to order:", error)
      toast({
        title: "转换失败",
        description: error?.message || "无法转换为订单",
        variant: "destructive",
      })
    } finally {
      setIsConvertingToOrder(false)
    }
  }

  if (loading && !quotation) {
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

  return (
    <>
      <MainLayout>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <Button
              variant="ghost"
              onClick={() => router.back()}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              返回
            </Button>
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-black tracking-tight text-foreground">
                  报价单 #{quotationNumber}
                </h1>
                <div className="flex items-center gap-3 mt-2">
                  <Badge className={statusColors[status.toLowerCase()]}>
                    {status.toLowerCase()}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    版本 {version}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    创建于 {createdAt && format(new Date(createdAt), "yyyy-MM-dd HH:mm")}
                  </span>
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-2">
                {status.toLowerCase() === "draft" && (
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
                {(status.toLowerCase() === "draft" || status.toLowerCase() === "sent") && (
                  <Button 
                    variant="default" 
                    size="sm"
                    onClick={handleSendClick}
                    disabled={loading}
                  >
                    <Send className="mr-2 h-4 w-4" />
                    {status.toLowerCase() === "draft" ? "发送" : "重新发送"}
                  </Button>
                )}
                <Button 
                  variant={status.toLowerCase() === "accepted" ? "default" : "outline"}
                  size="sm"
                  onClick={handleConvertToOrder}
                  disabled={loading || isConvertingToOrder}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  {isConvertingToOrder ? "转换中..." : "转销售订单"}
                </Button>
                {relatedOrder && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={handleGeneratePI}
                    disabled={loading || isGeneratingPI}
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    生成形式发票(PI)
                  </Button>
                )}
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleDownloadPDF}
                  disabled={loading}
                >
                  <Download className="mr-2 h-4 w-4" />
                  下载 PDF
                </Button>
              </div>
            </div>
          </div>

          <Card>
            <CardContent className="p-6 md:p-8 space-y-8">
              {/* Customer Info and Settings - 只读显示 */}
              <section>
                <div className="flex items-center justify-between py-3 px-4 bg-muted/20 rounded-md">
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-muted-foreground">客户:</span>
                    <span className="font-medium">{customerName}</span>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{currency}</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* 物流信息 - 只读显示 */}
              <section>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-muted/20 rounded-md">
                  <div>
                    <Label className="text-sm text-muted-foreground">起运港</Label>
                    <p className="mt-1 font-medium">
                      {(() => {
                        const port = chinaPorts.find(p => p.code === portOfLoading)
                        return port ? `${port.name_cn} (${port.code})` : portOfLoading || '-'
                      })()}
                    </p>
                  </div>
                  
                  <div>
                    <Label className="text-sm text-muted-foreground">目的港</Label>
                    <p className="mt-1 font-medium">
                      {(() => {
                        const port = allPorts.find(p => p.code === portOfDestination)
                        return port ? `${port.name_cn || port.name} (${port.code})` : portOfDestination || '-'
                      })()}
                    </p>
                  </div>
                  
                  <div>
                    <Label className="text-sm text-muted-foreground">总重量 (kg)</Label>
                    <p className="mt-1 font-medium">{totalWeight.toFixed(2)}</p>
                  </div>
                  
                  <div>
                    <Label className="text-sm text-muted-foreground">总体积 (m³)</Label>
                    <p className="mt-1 font-medium">{totalVolume.toFixed(3)}</p>
                  </div>
                </div>
              </section>

              {/* Items - 只读表格 */}
              <section>
                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-foreground">报价明细</h3>
                </div>

                <div className="border rounded-md overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b bg-muted/30 hover:bg-muted/30">
                        <TableHead className="w-[4%] h-10 px-2 text-center">#</TableHead>
                        <TableHead className="w-[14%] h-10 px-2">产品名称</TableHead>
                        <TableHead className="w-[20%] h-10 px-2">产品描述</TableHead>
                        <TableHead className="w-[12%] h-10 px-2">Part Number</TableHead>
                        <TableHead className="w-[10%] h-10 px-2 text-right">数量</TableHead>
                        <TableHead className="w-[12%] h-10 px-2 text-right">成本价</TableHead>
                        <TableHead className="w-[13%] h-10 px-2 text-right">销售单价</TableHead>
                        <TableHead className="w-[15%] h-10 px-2 text-right">总计</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.length > 0 ? (
                        items.map((item, index) => (
                          <TableRow key={item.id} className="border-b">
                            <TableCell className="py-3 px-2 text-center text-muted-foreground">
                              {index + 1}
                            </TableCell>
                            <TableCell className="py-3 px-2">
                              <p className="text-sm font-medium">{item.product_name}</p>
                            </TableCell>
                            <TableCell className="py-3 px-2">
                              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                {item.description || '-'}
                              </p>
                            </TableCell>
                            <TableCell className="py-3 px-2">
                              <p className="text-sm font-mono">{item.part_number || '-'}</p>
                            </TableCell>
                            <TableCell className="py-3 px-2 text-right">
                              <p className="text-sm">{item.quantity}</p>
                            </TableCell>
                            <TableCell className="py-3 px-2 text-right">
                              <p className="text-sm">¥{item.cost_price.toFixed(2)}</p>
                            </TableCell>
                            <TableCell className="py-3 px-2 text-right">
                              <p className="text-sm font-medium">
                                {getCurrencySymbol(currency)}{item.unit_price.toFixed(2)}
                              </p>
                            </TableCell>
                            <TableCell className="py-3 px-2 text-right">
                              <p className="text-sm font-medium">
                                {getCurrencySymbol(currency)}{item.total.toFixed(2)}
                              </p>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                            暂无产品
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </section>

              {/* Product Subtotal */}
              <section className="flex justify-end mb-6">
                <div className="w-full md:w-1/3">
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">产品小计：</span>
                    <span className="font-medium">{getCurrencySymbol(currency)}{subtotal.toFixed(2)}</span>
                  </div>
                </div>
              </section>

              {/* Incoterm & Cost Breakdown - 只读模式 */}
              <section>
                <IncotermCostBreakdownV2
                  incoterm={incoterm}
                  currency={currency}
                  costBreakdown={costBreakdown}
                  onIncotermChange={() => {}} // 只读，不允许修改
                  onCostChange={() => {}} // 只读，不允许修改
                  disabled={true} // 设为禁用状态
                  showInquiryButton={false} // 详情页不显示询价按钮
                  portOfLoading={(() => {
                    const port = chinaPorts.find(p => p.code === portOfLoading)
                    return port ? `${port.code} (${port.name_cn})` : portOfLoading
                  })()}
                  portOfDestination={(() => {
                    const port = allPorts.find(p => p.code === portOfDestination)
                    return port ? `${port.code} (${port.name_cn || port.name})` : portOfDestination
                  })()}
                  totalWeight={totalWeight}
                  totalVolume={totalVolume}
                />
              </section>

              {/* Final Total */}
              <section className="flex justify-end">
                <div className="w-full md:w-1/3 space-y-2">
                  <div className="mt-2">
                    <div className="flex justify-between font-semibold">
                      <span>报价总计：</span>
                      <span className="text-lg">{getCurrencySymbol(currency)}{grandTotal.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Notes & Terms - 只读显示 */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">
                    内部备注
                  </Label>
                  <div className="p-3 bg-muted/20 rounded-md min-h-[100px]">
                    <p className="text-sm whitespace-pre-wrap">{notes || '-'}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">
                    条款与条件
                  </Label>
                  <div className="p-3 bg-muted/20 rounded-md min-h-[100px]">
                    <p className="text-sm whitespace-pre-wrap">{terms || '-'}</p>
                  </div>
                </div>
              </section>

              {/* Validity - 只读显示 */}
              <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex flex-col">
                  <Label className="text-sm font-medium text-muted-foreground pb-2">
                    有效期至
                  </Label>
                  <p className="text-sm font-medium">
                    {validUntil ? format(new Date(validUntil), "yyyy-MM-dd") : '-'}
                  </p>
                </div>
              </section>
            </CardContent>
          </Card>
        </div>
      </MainLayout>

      {/* Generate PI Confirmation Dialog */}
      <Dialog open={showGeneratePIDialog} onOpenChange={setShowGeneratePIDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>生成形式发票(PI)</DialogTitle>
            <DialogDescription>
              确认要从此报价单生成形式发票吗？
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                <strong>报价单号:</strong> {quotationNumber}
              </p>
              <p className="text-sm text-muted-foreground">
                <strong>客户:</strong> {customerName}
              </p>
              {relatedOrder && (
                <p className="text-sm text-muted-foreground">
                  <strong>关联订单:</strong> {relatedOrder.order_number}
                </p>
              )}
              <p className="text-sm text-muted-foreground">
                <strong>金额:</strong> {getCurrencySymbol(currency)}{grandTotal.toFixed(2)}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowGeneratePIDialog(false)}
              disabled={isGeneratingPI}
            >
              取消
            </Button>
            <Button
              onClick={confirmGeneratePI}
              disabled={isGeneratingPI}
            >
              {isGeneratingPI ? "生成中..." : "确认生成"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Send Confirmation Dialog */}
      <Dialog open={sendDialogOpen} onOpenChange={setSendDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认发送报价单</DialogTitle>
            <DialogDescription>
              您确定要将报价单 <strong>#{quotationNumber}</strong> 发送给客户吗？
              <br />
              <br />
              <strong className="text-blue-600">📁 网盘中的报价单PDF：</strong>
              {loadingDiskPDFs ? (
                <div className="text-sm text-muted-foreground mt-2">加载中...</div>
              ) : diskPDFs.length > 0 ? (
                <div className="mt-2 space-y-1 max-h-32 overflow-y-auto">
                  {diskPDFs.map(pdf => (
                    <div key={pdf.id} className="flex items-center justify-between text-sm p-2 hover:bg-accent rounded">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-red-500" />
                        <span>{pdf.name}</span>
                        <span className="text-xs text-muted-foreground">({(pdf.size / 1024).toFixed(1)} KB)</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{new Date(pdf.created_at).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground mt-2">暂无已保存的PDF</div>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={handlePreviewPDF}
              disabled={loading || isGeneratingPreview}
              className="w-full sm:w-auto"
            >
              {isGeneratingPreview ? "生成中..." : "🔍 预览PDF"}
            </Button>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                onClick={() => setSendDialogOpen(false)}
                disabled={loading}
                className="flex-1 sm:flex-initial"
              >
                取消
              </Button>
              <Button
                onClick={handleConfirmSend}
                disabled={loading}
                className="flex-1 sm:flex-initial"
              >
                {loading ? "发送中..." : "确认发送邮件"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
