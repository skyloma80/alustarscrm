"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { FolderKanban, FileText } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth-provider"
import { ProjectSelectDialog, type Project } from "@/components/project/project-select-dialog"
import { 
  UnifiedDocumentEditor, 
  type DocumentEditorData,
  type DocumentItem
} from "@/components/document/unified-document-editor"
import { generateQuotationNumber } from "@/lib/utils/number-generator"

interface Customer {
  id: string
  name: string
  country?: string
  city?: string
  address?: string
  email?: string
  phone?: string
}

// 内部组件，包含所有使用 useSearchParams 的逻辑
function NewQuotationContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const { toast } = useToast()
  const { user } = useAuth()

  // URL parameters
  const urlProjectId = searchParams?.get("project_id") || ""
  const urlRfqId = searchParams?.get("rfq_id") || ""

  // State management
  const [loading, setLoading] = useState(false)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [projectDialogOpen, setProjectDialogOpen] = useState(false)
  const [quotationData, setQuotationData] = useState<DocumentEditorData | null>(null)
  const [draftId, setDraftId] = useState<string | null>(null)

  // 从URL加载项目
  useEffect(() => {
    if (urlProjectId) {
      loadProjectFromUrl(urlProjectId)
    }
  }, [urlProjectId])

  // 从RFQ加载数据
  useEffect(() => {
    if (urlRfqId && selectedProject) {
      loadFromRfq(urlRfqId)
    }
  }, [urlRfqId, selectedProject])


  const loadProjectFromUrl = async (projectId: string) => {
    try {
      const { data: project, error } = await supabase
        .from('projects')
        .select('*, customers(id, name, country, city, address, email, phone)')
        .eq('id', projectId)
        .single()

      if (error) throw error

      if (project) {
        setSelectedProject(project)
        if (project.customers) {
          setSelectedCustomer(project.customers)
        }
        
        // 加载草稿（如果存在）
        await loadDraft(projectId)
      }
    } catch (error: any) {
      console.error('Error loading project:', error)
      toast({
        title: "Loading Failed",
        description: error.message || "Unable to load project information",
        variant: "destructive",
      })
    }
  }

  const loadDraft = async (projectId: string) => {
    try {
      const res = await fetch(`/api/quotations/drafts?project_id=${projectId}`)
      const data = await res.json()

      if (data.success && data.draft) {
        const draft = data.draft
        setDraftId(draft.id)
        
        // 加载草稿明细
        const { data: itemsData, error: itemsError } = await supabase
          .from("quotation_items")
          .select("*")
          .eq("quotation_id", draft.id)
          .order("sort_order")

        if (itemsError) throw itemsError

        // 转换为DocumentItem格式
        const draftItems: DocumentItem[] = (itemsData || []).map((item, index) => ({
          id: item.id || `item-${index}`,
          product_id: item.product_id || undefined,
          product_name: item.product_name,
          description: item.description || '',
          sku: item.cost_info?.sku || '',
          part_number: item.cost_info?.part_number || '',
          quantity: item.quantity,
          cost_price: item.cost_info?.cost_price || 0,
          profit_margin: item.profit_margin || 0,
          unit_price: item.unit_price,
          total: item.total_price || item.unit_price * item.quantity,
          weight: 0,
          volume: 0,
        }))

        setQuotationData({
          documentNumber: draft.quotation_number,
          projectId: draft.project_id,
          customerId: draft.customer_id,
          customerName: draft.customer_name,
          validUntil: draft.expired_at 
            ? new Date(draft.expired_at).toISOString().split("T")[0]
            : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
          items: draftItems,
          notes: draft.notes || "",
          terms: draft.terms_and_conditions || "",
          currency: draft.currency || "USD",
          exchangeRate: draft.exchange_rate || 1.0,
          incoterm: draft.incoterm || "FOB",
          costBreakdown: draft.cost_breakdown || {},
          portOfLoading: draft.port_of_loading || "",
          portOfDestination: draft.port_of_destination || "",
          manualWeight: draft.total_weight || null,
          manualVolume: draft.total_volume || null,
        })

        toast({
          title: "Draft Loaded",
          description: "Previously saved draft loaded",
        })
      }
    } catch (error: any) {
      console.error('Error loading draft:', error)
    }
  }

  const loadFromRfq = async (rfqId: string) => {
    try {
      const { data: rfq, error: rfqError } = await supabase
        .from('rfqs')
        .select('*')
        .eq('id', rfqId)
        .single()

      if (rfqError) throw rfqError

      // 加载RFQ明细
      const { data: rfqItems, error: itemsError } = await supabase
        .from('rfq_items')
        .select('*')
        .eq('rfq_id', rfqId)
        .order('sort_order')

      if (itemsError) throw itemsError

      // 查询产品成本
      const productSkus = (rfqItems || [])
        .map((item: any) => item.sku)
        .filter(Boolean)

      let costsMap: { [key: string]: any } = {}
      if (productSkus.length > 0) {
        const { data: costs } = await supabase
          .from('product_cost_history')
          .select('*')
          .in('product_sku', productSkus)
          .eq('is_active', true)

        if (costs) {
          costsMap = costs.reduce((acc, c) => ({ ...acc, [c.product_sku]: c }), {})
        }
      }

      // 转换为DocumentItem格式，应用成本+利润率定价
      const rfqDocItems: DocumentItem[] = (rfqItems || []).map((item: any, index: number) => {
        const costRecord = costsMap[item.sku]
        const costPrice = costRecord?.unit_cost || 0
        const profitMargin = 0.2 // 默认20%利润率
        const unitPrice = costPrice > 0 ? costPrice * (1 + profitMargin) : (item.target_price || 0)

        return {
          id: `rfq-item-${index}`,
          product_id: item.product_id || undefined,
          product_name: item.product_name,
          description: item.description || '',
          sku: item.sku || '',
          part_number: item.part_number || '',
          quantity: item.quantity,
          cost_price: costPrice,
          profit_margin: profitMargin,
          unit_price: unitPrice,
          total: unitPrice * item.quantity,
          weight: 0,
          volume: 0,
        }
      })

      setQuotationData({
        projectId: selectedProject!.id,
        customerId: selectedCustomer?.id,
        customerName: selectedCustomer?.name || "",
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        items: rfqDocItems,
        notes: rfq.notes || "",
        terms: "",
        currency: "USD",
        exchangeRate: 1.0,
        incoterm: "FOB",
        costBreakdown: {},
        portOfLoading: "",
        portOfDestination: "",
        manualWeight: null,
        manualVolume: null,
      })

      toast({
        title: "RFQ Data Loaded",
        description: `Product items loaded from RFQ ${rfq.rfq_number}`,
      })
    } catch (error: any) {
      console.error('Error loading RFQ:', error)
      toast({
        title: "Loading Failed",
        description: error.message || "Unable to load RFQ data",
        variant: "destructive",
      })
    }
  }


  const handleProjectSelect = (project: Project) => {
    setSelectedProject(project)
    setProjectDialogOpen(false)
    
    // 加载项目的客户信息
    loadProjectCustomer(project.id)
    
    // 加载草稿
    loadDraft(project.id)
  }

  const loadProjectCustomer = async (projectId: string) => {
    try {
      const { data: project, error } = await supabase
        .from('projects')
        .select('customers(id, name, country, city, address, email, phone)')
        .eq('id', projectId)
        .single()

      if (error) throw error

      if (project?.customers) {
        setSelectedCustomer(project.customers)
      }
    } catch (error: any) {
      console.error('Error loading customer:', error)
    }
  }

  const handleSave = async (data: DocumentEditorData, isDraft: boolean = false) => {
    if (!user) {
      toast({
        title: "Error",
        description: "Please login first",
        variant: "destructive",
      })
      return
    }

    if (!selectedProject || !selectedCustomer) {
      toast({
        title: "Error",
        description: "Please select a project",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      // 数据验证
      if (!data.items || data.items.length === 0) {
        toast({
          title: "Validation Failed",
          description: "Please add at least one product",
          variant: "destructive",
        })
        setLoading(false)
        return
      }

      // 生成报价单号
      let quotationNumber = ''
      if (!draftId) {
        try {
          quotationNumber = await generateQuotationNumber()
          console.log('Generated quotation number:', quotationNumber)
        } catch (error) {
          console.error('Error generating quotation number:', error)
          throw new Error('报价单号生成失败')
        }
      }

      const subtotal = data.items.reduce((sum, item) => sum + item.total, 0)
      const incotermTotal = Object.values(data.costBreakdown || {}).reduce(
        (sum, val) => sum + val,
        0
      )
      const grandTotal = subtotal + incotermTotal

      // 计算总重量和体积
      const totalWeight = data.manualWeight !== null
        ? data.manualWeight
        : data.items.reduce((sum, item) => {
            const weight = item.weight || 0
            return sum + (weight * item.quantity)
          }, 0)

      const totalVolume = data.manualVolume !== null
        ? data.manualVolume
        : data.items.reduce((sum, item) => {
            const volume = item.volume || 0
            return sum + (volume * item.quantity)
          }, 0)

      const quotationPayload: any = {
        project_id: selectedProject.id,
        customer_id: selectedCustomer.id,
        customer_name: selectedCustomer.name,
        status: isDraft ? 'draft' : 'sent',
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
        prepared_by: user.id,  // 使用 prepared_by 而不是 issued_by
      }

      console.log('Quotation payload:', quotationPayload)
      console.log('Draft ID:', draftId)
      console.log('Items count:', data.items.length)

      let quotationId = draftId

      if (draftId) {
        // 更新现有草稿
        const { error: updateError } = await supabase
          .from('quotations')
          .update(quotationPayload)
          .eq('id', draftId)

        if (updateError) throw updateError

        // 删除旧明细
        const { error: deleteError } = await supabase
          .from('quotation_items')
          .delete()
          .eq('quotation_id', draftId)

        if (deleteError) throw deleteError
      } else {
        // 创建新报价单 - 添加报价单号
        quotationPayload.quotation_number = quotationNumber
        
        const { data: newQuotation, error: quotationError } = await supabase
          .from('quotations')
          .insert(quotationPayload)
          .select()
          .single()

        if (quotationError) throw quotationError
        quotationId = newQuotation.id
        setDraftId(quotationId)
      }

      // 插入产品明细
      if (data.items.length > 0 && quotationId) {
        const quotationItems = data.items.map((item, index) => ({
          quotation_id: quotationId,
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
          .from('quotation_items')
          .insert(quotationItems)

        if (itemsError) throw itemsError
      }

      toast({
        title: isDraft ? "Draft Saved" : "Quotation Created",
        description: isDraft 
          ? "Quotation saved as draft" 
          : `Quotation ${quotationNumber} created successfully`,
      })

      if (!isDraft) {
        router.push(`/quotations/${quotationId}`)
      }
    } catch (error: any) {
      console.error('Error saving quotation:', error)
      console.error('Error details:', {
        message: error?.message,
        code: error?.code,
        details: error?.details,
        hint: error?.hint,
        full: JSON.stringify(error, null, 2)
      })
      
      const errorMessage = error?.message 
        || error?.details 
        || error?.hint 
        || (typeof error === 'string' ? error : 'Unable to save quotation')
      
      toast({
        title: "Save Failed",
        description: errorMessage,
        variant: "destructive",
      })
      throw error
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    if (selectedProject) {
      router.push(`/projects/${selectedProject.id}`)
    } else {
      router.push('/quotations')
    }
  }

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          {/* Page Title */}
          <div>
            <h1 className="text-3xl font-black tracking-tight text-foreground">
              Create New Quotation
            </h1>
            <p className="text-muted-foreground mt-2">
              Create quotation for project, set product items and prices
            </p>
          </div>

          {/* Project Selection */}
          {!selectedProject ? (
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center justify-center py-12 space-y-4">
                  <FolderKanban className="h-12 w-12 text-muted-foreground" />
                  <div className="text-center">
                    <h3 className="text-lg font-semibold">Select Project</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      Please select the project for this quotation
                    </p>
                  </div>
                  <Button onClick={() => setProjectDialogOpen(true)}>
                    <FolderKanban className="mr-2 h-4 w-4" />
                    Select Project
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Project and Customer Information */}
              <Card>
                <CardContent className="pt-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Project</Label>
                      <div className="flex items-center justify-between mt-1">
                        <p className="font-medium">{selectedProject.name}</p>
                        {!urlProjectId && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setProjectDialogOpen(true)}
                          >
                            Change
                          </Button>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {selectedProject.project_number}
                      </p>
                    </div>
                    {selectedCustomer && (
                      <div>
                        <Label className="text-muted-foreground">Customer</Label>
                        <p className="font-medium mt-1">{selectedCustomer.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {selectedCustomer.country || ''}
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* 统一文档编辑器 */}
              <UnifiedDocumentEditor
                config={{
                  mode: 'quotation',
                  showCostPrice: true,
                  showProfitMargin: true,
                  allowEditPrice: true,
                  showValidUntil: true,
                  allowEditIncoterm: true,
                }}
                initialData={quotationData || {
                  projectId: selectedProject.id,
                  customerId: selectedCustomer?.id,
                  customerName: selectedCustomer?.name || "",
                  validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                    .toISOString()
                    .split("T")[0],
                  items: [],
                  notes: "",
                  terms: "",
                  currency: "USD",
                  exchangeRate: 1.0,
                  incoterm: "FOB",
                  costBreakdown: {},
                  portOfLoading: "",
                  portOfDestination: "",
                  manualWeight: null,
                  manualVolume: null,
                }}
                onSave={(data) => handleSave(data, false)}
                onCancel={handleCancel}
                loading={loading}
              />
            </>
          )}
        </div>

        {/* Project Selection Dialog */}
        <ProjectSelectDialog
          open={projectDialogOpen}
          onOpenChange={setProjectDialogOpen}
          onSelect={handleProjectSelect}
          selectedProjectId={selectedProject?.id}
        />
      </div>
    </MainLayout>
  )
}

// 主导出组件，用 Suspense 包裹内容
export default function NewQuotationPage() {
  return (
    <Suspense
      fallback={
        <MainLayout>
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">加载中...</p>
            </div>
          </div>
        </MainLayout>
      }
    >
      <NewQuotationContent />
    </Suspense>
  )
}
