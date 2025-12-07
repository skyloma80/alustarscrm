"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth-provider"
import { 
  UnifiedDocumentEditor, 
  type DocumentEditorData,
  type DocumentItem
} from "@/components/document/unified-document-editor"

export default function EditQuotationPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const { toast } = useToast()
  const { user } = useAuth()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [quotationData, setQuotationData] = useState<DocumentEditorData | null>(null)

  useEffect(() => {
    if (params?.id) {
      loadQuotation()
    }
  }, [params?.id])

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

      // 加载报价单明细
      const { data: itemsData, error: itemsError } = await supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", params?.id as string)
        .order("sort_order")

      if (itemsError) throw itemsError

      console.log('📋 从quotation_items加载的原始数据:', itemsData)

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

  const handleSave = async (data: DocumentEditorData) => {
    if (!user) {
      toast({
        title: "Error",
        description: "Please login first",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      const subtotal = data.items.reduce((sum, item) => sum + item.total, 0)
      const incotermTotal = Object.values(data.costBreakdown || {}).reduce(
        (sum, val) => sum + val, 
        0
      )
      const grandTotal = subtotal + incotermTotal

      // 计算总重量
      const totalWeight = data.manualWeight !== null 
        ? data.manualWeight
        : data.items.reduce((sum, item) => {
            const weight = item.weight || 0
            return sum + (weight * item.quantity)
          }, 0)

      // 计算总体积
      const totalVolume = data.manualVolume !== null
        ? data.manualVolume
        : data.items.reduce((sum, item) => {
            const volume = item.volume || 0
            return sum + (volume * item.quantity)
          }, 0)

      // 更新报价单
      const { error: quotationError } = await supabase
        .from("quotations")
        .update({
          total_amount: subtotal,
          final_amount: grandTotal,
          currency: data.currency,
          exchange_rate: data.exchangeRate,
          incoterm: data.incoterm,
          cost_breakdown: data.costBreakdown,
          port_of_loading: data.portOfLoading,
          port_of_destination: data.portOfDestination,
          total_weight: totalWeight,
          total_volume: totalVolume,
          notes: data.notes,
          terms_and_conditions: data.terms,
          expired_at: data.validUntil ? new Date(data.validUntil).toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", params?.id as string)

      if (quotationError) throw quotationError

      // 删除旧明细
      const { error: deleteError } = await supabase
        .from("quotation_items")
        .delete()
        .eq("quotation_id", params?.id as string)

      if (deleteError) throw deleteError

      // 插入新明细
      if (data.items.length > 0) {
        const quotationItems = data.items.map((item, index) => ({
          quotation_id: params?.id as string,
          product_id: item.product_id || null,
          product_name: item.product_name,
          description: item.description || '',
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total,
          profit_margin: item.profit_margin || 0,
          cost_info: {
            cost_price: item.cost_price,
            currency: data.currency,
            sku: item.sku || '',
            part_number: item.part_number || '',
          },
          sort_order: index,
        }))

        const { error: itemsError } = await supabase
          .from("quotation_items")
          .insert(quotationItems)

        if (itemsError) throw itemsError
      }

      toast({
        title: "Save Successful",
        description: "Quotation updated",
      })

      router.push(`/quotations/${params?.id}`)
    } catch (error: any) {
      console.error("Error saving quotation:", error)
      toast({
        title: "Save Failed",
        description: error?.message || "Unable to save quotation",
        variant: "destructive",
      })
      throw error
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    router.push(`/quotations/${params?.id}`)
  }

  const handleBack = () => {
    router.push(`/quotations/${params?.id}`)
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

  if (!quotationData) {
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
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 返回按钮 */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => router.push(`/quotations/${params?.id}`)}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <h1 className="text-3xl font-black tracking-tight text-foreground">
            Edit Quotation #{quotationData.documentNumber}
          </h1>
          <p className="text-muted-foreground mt-2">
            Modify quotation items, prices and terms
          </p>
        </div>

        {/* 统一文档编辑器 */}
        <UnifiedDocumentEditor
          config={{
            mode: 'quotation',
            showCostPrice: true,           // 报价单显示成本价
            showProfitMargin: true,        // 显示利润率
            allowEditPrice: true,          // 可以编辑价格
            showValidUntil: true,          // 显示有效期
            allowEditIncoterm: true,       // 可编辑贸易条款
          }}
          initialData={quotationData}
          onSave={handleSave}
          onCancel={handleCancel}
          loading={saving}
        />
      </div>
    </MainLayout>
  )
}
