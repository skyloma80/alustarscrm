"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { Download, Send, Edit2, Trash2, ArrowLeft } from "lucide-react"

export default function InvoiceDetailPage() {
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()
  
  const invoiceId = params.id as string
  const [invoice, setInvoice] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    loadInvoice()
  }, [invoiceId])

  const loadInvoice = async () => {
    try {
      const { data, error } = await supabase
        .from('invoices')
        .select('*')
        .eq('id', invoiceId)
        .single()

      if (error) throw error
      setInvoice(data)
    } catch (error: any) {
      console.error('加载发票失败:', error)
      toast({
        title: "错误",
        description: "加载发票失败",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async () => {
    setDownloading(true)
    try {
      // 调用下载API，会自动生成PDF并存储到网盘
      const response = await fetch(`/api/invoices/${invoiceId}/download`)
      
      if (!response.ok) {
        throw new Error('生成文档失败')
      }

      // 获取PDF blob
      const blob = await response.blob()
      
      // 创建下载链接
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${invoice?.invoice_number}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast({
        title: "成功",
        description: "文档已生成并保存到网盘，正在跳转...",
      })

      // 构建网盘路径并跳转
      // 获取订单信息来构建完整路径
      const { data: orderData } = await supabase
        .from('orders')
        .select(`
          order_number,
          projects (
            name,
            customers (name, short_name)
          )
        `)
        .eq('id', invoice.order_id)
        .single()

      if (orderData) {
        const customer = (orderData as any).projects?.customers
        const project = (orderData as any).projects
        const customerName = customer?.short_name || customer?.name || 'Unknown'
        const projectName = project?.name || 'Unknown'
        const orderNumber = orderData.order_number
        
        // 构建路径（使用原始名称，网盘会自动清理）
        const filePath = `${customerName}/${projectName}/orders/${orderNumber}/pi`
        
        // 延迟后跳转到网盘
        setTimeout(() => {
          window.open(`/disk?path=${encodeURIComponent(`${invoice.orders?.projects?.customer_name || 'Unknown'}/${invoice.orders?.projects?.name || ''}/PI`)}`, '_blank')
        }, 1500)
      } else {
        // 如果获取失败，跳转到网盘首页
        setTimeout(() => {
          window.open('/disk', '_blank')
        }, 1500)
      }
    } catch (error: any) {
      toast({
        title: "错误",
        description: error.message || "生成文档失败",
        variant: "destructive",
      })
    } finally {
      setDownloading(false)
    }
  }

  const handleSend = async () => {
    try {
      // 获取客户邮箱
      const customerEmail = invoice.customer_info?.email
      
      if (!customerEmail) {
        toast({
          title: "错误",
          description: "客户邮箱不存在，无法发送",
          variant: "destructive",
        })
        return
      }

      // TODO: 实现邮件发送功能
      // 可以调用 /api/invoices/[id]/send 接口
      
      toast({
        title: "提示",
        description: "邮件发送功能开发中...",
      })
      
      // 临时方案：打开邮件客户端
      const subject = encodeURIComponent(`形式发票 - ${invoice.invoice_number}`)
      const body = encodeURIComponent(`您好，\n\n请查收附件中的形式发票 ${invoice.invoice_number}。\n\n谢谢！`)
      window.location.href = `mailto:${customerEmail}?subject=${subject}&body=${body}`
      
    } catch (error: any) {
      toast({
        title: "错误",
        description: error.message || "发送失败",
        variant: "destructive",
      })
    }
  }

  const handleEdit = () => {
    // 跳转到编辑页面
    router.push(`/invoices/${invoiceId}/edit`)
  }

  const handleDelete = async () => {
    if (!confirm('确定要删除此发票吗？')) return
    
    try {
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', invoiceId)

      if (error) throw error
      
      toast({
        title: "成功",
        description: "发票已删除",
      })
      router.push('/orders')
    } catch (error: any) {
      toast({
        title: "错误",
        description: error.message || "删除失败",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div>加载中...</div>
        </div>
      </MainLayout>
    )
  }

  if (!invoice) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div>发票不存在</div>
        </div>
      </MainLayout>
    )
  }

  const customerInfo = invoice.customer_info || {}
  const items = invoice.items || []
  const additionalCharges = invoice.additional_charges || []

  return (
    <MainLayout>
      <div className="container mx-auto p-6 max-w-4xl">
        {/* 返回按钮 */}
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          返回
        </Button>

        {/* 标题和操作按钮 */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-bold">{invoice.invoice_number}</h1>
            <p className="text-muted-foreground mt-2">
              {invoice.invoice_type === 'proforma' ? '形式发票' : '商业发票'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleDownload} disabled={downloading}>
              <Download className="h-4 w-4 mr-2" />
              {downloading ? '生成中...' : '生成PDF'}
            </Button>
            <Button variant="outline" onClick={handleEdit}>
              <Edit2 className="h-4 w-4 mr-2" />
              编辑
            </Button>
            <Button variant="outline" onClick={handleSend}>
              <Send className="h-4 w-4 mr-2" />
              发送
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              <Trash2 className="h-4 w-4 mr-2" />
              删除
            </Button>
          </div>
        </div>

        {/* 基本信息 */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">卖方信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p><strong>公司名称:</strong> CHONGQING WEDO CO.,LTD</p>
              <p><strong>地址:</strong> #33-1-5-2, No.123,Tongxing North Road, Tongjiaxi Town, Beibei Distrct, Chongqing, China</p>
              <p><strong>电话:</strong> +86-23-63214167</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">买方信息</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="info-grid">
                <div className="info-section">
                  <h3>BILL TO:</h3>
                  <p><strong>${customerInfo.name || '-'}</strong></p>
                  <p>${customerInfo.address || '-'}</p>
                  <p>Phone: ${customerInfo.phone || '-'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 发票详情 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>发票详情</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">发票号</p>
                <p className="font-semibold">{invoice.invoice_number}</p>
              </div>
              <div>
                <p className="text-muted-foreground">发票日期</p>
                <p className="font-semibold">{invoice.invoice_date}</p>
              </div>
              <div>
                <p className="text-muted-foreground">到期日期</p>
                <p className="font-semibold">{invoice.due_date || '-'}</p>
              </div>
              <div>
                <p className="text-muted-foreground">货币</p>
                <p className="font-semibold">{invoice.currency}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 产品明细 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>产品明细</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2">产品名称</th>
                    <th className="text-right py-2">数量</th>
                    <th className="text-right py-2">单价</th>
                    <th className="text-right py-2">小计</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item: any, index: number) => (
                    <tr key={index} className="border-b">
                      <td className="py-2">{item.product_name}</td>
                      <td className="text-right">{item.quantity} {item.unit}</td>
                      <td className="text-right">${item.unit_price?.toFixed(2)}</td>
                      <td className="text-right">${item.subtotal?.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* 费用汇总 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>费用汇总</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span>小计:</span>
              <span>${invoice.subtotal?.toFixed(2)}</span>
            </div>
            {invoice.tax_amount > 0 && (
              <div className="flex justify-between text-sm">
                <span>税金:</span>
                <span>${invoice.tax_amount?.toFixed(2)}</span>
              </div>
            )}
            {additionalCharges.length > 0 && (
              <>
                {additionalCharges.map((charge: any, index: number) => (
                  <div key={index} className="flex justify-between text-sm">
                    <span>{charge.name}:</span>
                    <span>${charge.amount?.toFixed(2)}</span>
                  </div>
                ))}
              </>
            )}
            <div className="flex justify-between font-bold text-lg pt-3 border-t">
              <span>总计:</span>
              <span>${invoice.total_amount?.toFixed(2)}</span>
            </div>
          </CardContent>
        </Card>

        {/* 贸易条款 */}
        <Card>
          <CardHeader>
            <CardTitle>贸易条款</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-muted-foreground">贸易条款:</p>
              <p>{invoice.incoterm || '-'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">交货条款:</p>
              <p>{invoice.delivery_terms || '-'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">付款条款:</p>
              <p>{invoice.payment_terms || '-'}</p>
            </div>
            {invoice.notes && (
              <div>
                <p className="text-muted-foreground">备注:</p>
                <p>{invoice.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
