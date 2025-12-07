"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MainLayout } from "@/components/layout/main-layout"
import { 
  ArrowLeft, 
  Edit, 
  Building2,
  FileText
} from "lucide-react"
import { StarRating } from "@/components/ui/star-rating"
import CustomerTabs from "./_components/customer-tabs"

interface Contact {
  id: string
  name: string
  position?: string
  department?: string
  email: string
  phone?: string
  mobile?: string
  wechat?: string
  whatsapp?: string
  is_primary: boolean
  notes?: string
}

export default function CustomerDetailPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const [customer, setCustomer] = useState<any>(null)
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (params.id) {
      loadCustomer()
      loadContacts()
    }
  }, [params.id])

  const loadCustomer = async () => {
    try {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("id", params.id)
        .single()

      if (error) throw error
      setCustomer(data)
    } catch (error) {
      console.error("Error loading customer:", error)
    } finally {
      setLoading(false)
    }
  }

  const loadContacts = async () => {
    try {
      const { data, error } = await supabase
        .from("customer_contacts")
        .select("*")
        .eq("customer_id", params.id)
        .order("is_primary", { ascending: false })

      if (error) throw error
      setContacts(data || [])
    } catch (error) {
      console.error("Error loading contacts:", error)
    }
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </MainLayout>
    )
  }

  if (!customer) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center h-screen gap-4">
          <Building2 className="h-16 w-16 text-muted-foreground" />
          <h2 className="text-2xl font-bold">Customer Not Found</h2>
          <Button onClick={() => router.push("/customers")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Customers
          </Button>
        </div>
      </MainLayout>
    )
  }

  const primaryContact = contacts.find(c => c.is_primary)

  return (
    <MainLayout>
      <div className="p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-4">
              <div className="h-16 w-16 rounded-lg bg-primary/10 flex items-center justify-center">
                <Building2 className="h-8 w-8 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-3xl font-bold">{customer.name}</h1>
                  <Badge variant={customer.type === 'Key Account' ? 'default' : 'secondary'}>
                    {customer.type || 'Prospect'}
                  </Badge>
                </div>
                {customer.name_cn && (
                  <p className="text-lg text-muted-foreground mt-1">{customer.name_cn}</p>
                )}
                <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <FileText className="h-4 w-4" />
                    {customer.customer_number}
                  </span>
                  {customer.rating !== null && customer.rating !== undefined && (
                    <StarRating rating={customer.rating} />
                  )}
                </div>
              </div>
            </div>
            
            <Button onClick={() => router.push(`/customers/${customer.id}/edit`)}>
              <Edit className="mr-2 h-4 w-4" />
              Edit Customer
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <CustomerTabs 
          customerId={customer.id}
          customer={customer}
          contacts={contacts}
        />
      </div>
    </MainLayout>
  )
}
