"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Users, FolderKanban } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth-provider"
import { 
  UnifiedDocumentEditor, 
  type DocumentEditorData 
} from "@/components/document/unified-document-editor"
import { CustomerSelectDialog } from "@/components/customer-select-dialog"
import { ProjectSelectDialog, type Project } from "@/components/project/project-select-dialog"

function NewOrderPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const { toast } = useToast()
  const { user } = useAuth()

  const [loading, setLoading] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false)
  const [projectDialogOpen, setProjectDialogOpen] = useState(false)

  // URL参数
  const quotationId = searchParams?.get("quotation_id")
  const urlProjectId = searchParams?.get("project_id")

  // 从URL加载项目信息
  useEffect(() => {
    if (urlProjectId) {
      loadProjectFromUrl(urlProjectId)
    }
  }, [urlProjectId])

  const loadProjectFromUrl = async (projectId: string) => {
    try {
      const { data: project, error } = await supabase
        .from('projects')
        .select('*, customers(*)')
        .eq('id', projectId)
        .single()

      if (error) throw error

      if (project) {
        setSelectedProject({
          id: project.id,
          name: project.name,
          project_number: project.project_number,
          customer_id: project.customer_id,
        })
        setSelectedCustomer((project as any).customers)
      }
    } catch (error) {
      console.error('Error loading project:', error)
    }
  }

  const handleSelectCustomer = (customer: any) => {
    setSelectedCustomer(customer)
    setSelectedProject(null) // 重置项目选择
    setCustomerDialogOpen(false)
  }

  const handleSelectProject = async (project: Project) => {
    setSelectedProject(project)
    setProjectDialogOpen(false)
    
    // 加载项目的客户信息
    if (project.customer_id) {
      try {
        const { data: customer, error } = await supabase
          .from('customers')
          .select('*')
          .eq('id', project.customer_id)
          .single()
        
        if (!error && customer) {
          setSelectedCustomer(customer)
        }
      } catch (error) {
        console.error('Error loading customer:', error)
      }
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

    if (!selectedProject) {
      toast({
        title: "Error",
        description: "Please select a project",
        variant: "destructive",
      })
      return
    }

    if (data.items.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one product",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      // 获取客户信息
      const customerId = selectedCustomer?.id || selectedProject.customer_id
      const customerName = selectedCustomer?.name || selectedCustomer?.short_name || 'Unknown'

      if (!customerId) {
        toast({
          title: "Error",
          description: "Customer information is missing",
          variant: "destructive",
        })
        setLoading(false)
        return
      }

      // 创建订单
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: selectedProject.id,
          customer_id: customerId,
          customer_name: customerName,
          quotation_id: quotationId || null,
          order_date: data.orderDate || new Date().toISOString().split('T')[0],
          expected_delivery_date: data.expectedDeliveryDate || null,
          currency: data.currency || 'CNY',
          incoterm: data.incoterm || 'FOB',
          port_of_loading: data.portOfLoading || '',
          port_of_destination: data.portOfDestination || '',
          payment_term: data.terms || 'T/T',
          notes: data.notes || '',
          total_amount: data.items.reduce((sum, item) => sum + item.total, 0) + 
                       Object.values(data.costBreakdown || {}).reduce((sum, val) => sum + val, 0),
          status: 'draft',
          items: data.items.map((item, index) => ({
            product_id: item.product_id || null,
            product_name: item.product_name,
            description: item.description || '',
            sku: item.sku || '',
            part_number: item.part_number || '',
            quantity: item.quantity,
            unit: 'pcs',
            unit_price: item.unit_price,
            subtotal: item.total,
            sort_order: index,
          })),
          cost_breakdown: data.costBreakdown || {},
          total_weight: data.manualWeight || 0,
          total_volume: data.manualVolume || 0,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create order')
      }

      toast({
        title: "Success",
        description: `Sales Order ${result.order.order_number} created successfully`,
      })

      router.push(`/orders/${result.order.id}`)
    } catch (error: any) {
      console.error('Error creating order:', error)
      toast({
        title: "Failed",
        description: error.message || "Failed to create sales order",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    router.back()
  }

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 返回按钮 */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <h1 className="text-3xl font-black tracking-tight text-foreground">
            Create Sales Order
          </h1>
          <p className="text-muted-foreground mt-2">
            Create a new sales order for the project
          </p>
        </div>

        {/* 客户和项目信息 */}
        {selectedProject ? (
          <div className="mb-6 p-4 bg-muted/20 rounded-lg border">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block text-muted-foreground">Customer</label>
                <p className="font-medium">{selectedCustomer?.name}</p>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block text-muted-foreground">Project</label>
                <p className="font-medium">{selectedProject.name}</p>
                <p className="text-sm text-muted-foreground">{selectedProject.project_number}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mb-6 p-4 bg-muted/20 rounded-lg border">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Customer *</label>
                <Button
                  variant="outline"
                  onClick={() => setCustomerDialogOpen(true)}
                  className="w-full justify-start"
                >
                  <Users className="mr-2 h-4 w-4" />
                  {selectedCustomer ? selectedCustomer.name : 'Select Customer'}
                </Button>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Project *</label>
                <Button
                  variant="outline"
                  onClick={() => setProjectDialogOpen(true)}
                  disabled={!selectedCustomer}
                  className="w-full justify-start"
                >
                  <FolderKanban className="mr-2 h-4 w-4" />
                  {selectedCustomer ? 'Select Project' : 'Please select a customer first'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* 文档编辑器 */}
        {selectedProject && (
          <UnifiedDocumentEditor
            config={{
              mode: 'order',
              showCostPrice: false,          // 订单不显示成本价
              showProfitMargin: false,       // 不显示利润率
              allowEditPrice: true,          // 可以编辑价格
              showValidUntil: false,         // 订单无需有效期
              allowEditIncoterm: true,       // 可编辑贸易条款
            }}
            initialData={{
              projectId: selectedProject.id,
              customerId: selectedCustomer?.id,
              customerName: selectedCustomer?.name,
              currency: 'CNY',
              items: [],
            }}
            onSave={handleSave}
            onCancel={handleCancel}
            loading={loading}
          />
        )}
      </div>

      {/* 客户选择对话框 */}
      <CustomerSelectDialog
        open={customerDialogOpen}
        onOpenChange={setCustomerDialogOpen}
        onSelectCustomer={handleSelectCustomer}
      />

      {/* 项目选择对话框 */}
      {selectedCustomer && (
        <ProjectSelectDialog
          open={projectDialogOpen}
          onOpenChange={setProjectDialogOpen}
          onSelectProject={handleSelectProject}
          selectedProjectId={selectedProject?.id}
        />
      )}
    </MainLayout>
  )
}

export default function NewOrderPage() {
  return (
    <Suspense fallback={
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">加载中...</p>
          </div>
        </div>
      </MainLayout>
    }>
      <NewOrderPageContent />
    </Suspense>
  )
}
