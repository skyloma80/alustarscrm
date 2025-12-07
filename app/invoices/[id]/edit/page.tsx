"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { ArrowLeft, Save } from "lucide-react"

export default function InvoiceEditPage() {
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()
  
  const invoiceId = params.id as string
  const [invoice, setInvoice] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  
  // 表单字段
  const [paymentTerms, setPaymentTerms] = useState('')
  const [incoterm, setIncoterm] = useState('')
  const [deliveryTerms, setDeliveryTerms] = useState('')
  const [notes, setNotes] = useState('')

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
      setPaymentTerms(data.payment_terms || '')
      setIncoterm(data.incoterm || '')
      setDeliveryTerms(data.delivery_terms || '')
      setNotes(data.notes || '')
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

  const handleSave = async () => {
    setSaving(true)
    try {
      const { error } = await supabase
        .from('invoices')
        .update({
          payment_terms: paymentTerms,
          incoterm: incoterm,
          delivery_terms: deliveryTerms,
          notes: notes,
          updated_at: new Date().toISOString()
        })
        .eq('id', invoiceId)

      if (error) throw error
      
      toast({
        title: "成功",
        description: "发票已更新",
      })
      
      router.push(`/invoices/${invoiceId}`)
    } catch (error: any) {
      toast({
        title: "错误",
        description: error.message || "保存失败",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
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

        {/* 标题 */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-bold">编辑发票</h1>
            <p className="text-muted-foreground mt-2">
              {invoice.invoice_number}
            </p>
          </div>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? '保存中...' : '保存'}
          </Button>
        </div>

        {/* 编辑表单 */}
        <Card>
          <CardHeader>
            <CardTitle>贸易条款和备注</CardTitle>
            <CardDescription>修改发票的贸易条款和备注信息</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="payment_terms">付款条款</Label>
              <Input
                id="payment_terms"
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                placeholder="例如: 30% T/T in advance, 70% before shipment"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="incoterm">Incoterm</Label>
              <Input
                id="incoterm"
                value={incoterm}
                onChange={(e) => setIncoterm(e.target.value)}
                placeholder="例如: FOB, CIF, EXW"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="delivery_terms">交货条款</Label>
              <Input
                id="delivery_terms"
                value={deliveryTerms}
                onChange={(e) => setDeliveryTerms(e.target.value)}
                placeholder="例如: Within 30 days after receipt of deposit"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">备注</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="添加备注信息..."
                rows={4}
              />
            </div>
          </CardContent>
        </Card>

        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800">
            <strong>提示：</strong>修改发票后，需要重新生成PDF文档才能看到更新后的内容。
          </p>
        </div>
      </div>
    </MainLayout>
  )
}
