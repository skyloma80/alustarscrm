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
  type DocumentEditorData 
} from "@/components/document/unified-document-editor"

export default function OrderEditPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const { toast } = useToast()
  const { user } = useAuth()

  const [loading, setLoading] = useState(true)
  const [initialData, setInitialData] = useState<DocumentEditorData | null>(null)

  useEffect(() => {
    if (params?.id) {
      loadOrder()
    }
  }, [params?.id])

  const loadOrder = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/orders/${params?.id}`)
      const data = await response.json()

      if (data.success && data.order) {
        const order = data.order
        
        // 转换为UnifiedDocumentEditor所需格式
        setInitialData({
          documentNumber: order.order_number,
          projectId: order.project_id,
          customerId: order.customer_id,
          customerName: order.customer_name,
          items: order.items || [],
          notes: order.notes,
          terms: order.terms,
          currency: order.currency,
          incoterm: order.incoterm,
          portOfLoading: order.port_of_loading,
          portOfDestination: order.port_of_destination,
          orderDate: order.order_date,
          expectedDeliveryDate: order.expected_delivery_date,
          status: order.status,
        })
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to load order",
          variant: "destructive",
        })
        router.back()
      }
    } catch (error: any) {
      console.error("Error loading order:", error)
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
      router.back()
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (data: DocumentEditorData) => {
    try {
      const response = await fetch(`/api/orders/${params?.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Success",
          description: "Order updated successfully",
        })
        router.push(`/orders/${params?.id}`)
      } else {
        throw new Error(result.error || "Failed to save order")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
      throw error
    }
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </MainLayout>
    )
  }

  if (!initialData) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <p className="text-lg text-muted-foreground">Order not found</p>
            <Button onClick={() => router.back()} className="mt-4">
              Go Back
            </Button>
          </div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="container mx-auto py-6">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-3xl font-bold">Edit Sales Order</h1>
        </div>

        <UnifiedDocumentEditor
          config={{
            mode: 'order',
            showCostPrice: false,
            showProfitMargin: false,
            allowEditPrice: true,
            showValidUntil: false,
            showOrderStatus: true,
            allowEditIncoterm: true,
            title: 'Edit Sales Order',
          }}
          initialData={initialData}
          onSave={handleSave}
          onCancel={() => router.back()}
        />
      </div>
    </MainLayout>
  )
}
