"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { MainLayout } from "@/components/layout/main-layout"
import { 
  ArrowLeft, 
  Edit, 
  Mail, 
  Phone, 
  MapPin, 
  Globe, 
  Building2,
  CreditCard,
  FileText,
  Star,
  User,
  CheckCircle2
} from "lucide-react"
import { StarRating } from "@/components/ui/star-rating"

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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Industry</label>
                    <p className="mt-1">{customer.industry || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Source</label>
                    <p className="mt-1">{customer.source || "-"}</p>
                  </div>
                </div>

                <Separator />

                <div>
                  <label className="text-sm font-medium text-muted-foreground">Location</label>
                  <div className="mt-1 flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <div>
                      <p>{customer.country || "-"} {customer.city && `• ${customer.city}`}</p>
                      {customer.address && (
                        <p className="text-sm text-muted-foreground mt-1">{customer.address}</p>
                      )}
                    </div>
                  </div>
                </div>

                {customer.website && (
                  <>
                    <Separator />
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Website</label>
                      <div className="mt-1 flex items-center gap-2">
                        <Globe className="h-4 w-4 text-muted-foreground" />
                        <a 
                          href={customer.website} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          {customer.website}
                        </a>
                      </div>
                    </div>
                  </>
                )}

                {customer.notes && (
                  <>
                    <Separator />
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Notes</label>
                      <p className="mt-1 text-sm whitespace-pre-wrap">{customer.notes}</p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Business Details */}
            <Card>
              <CardHeader>
                <CardTitle>Business Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Payment Terms</label>
                    <p className="mt-1">{customer.payment_term || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Currency</label>
                    <p className="mt-1">{customer.currency || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Credit Limit</label>
                    <div className="mt-1 flex items-center gap-1">
                      <CreditCard className="h-4 w-4 text-muted-foreground" />
                      <p>{customer.credit_limit ? `${customer.currency} ${customer.credit_limit.toLocaleString()}` : "-"}</p>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Tax ID</label>
                    <p className="mt-1">{customer.tax_id || "-"}</p>
                  </div>
                </div>

                {customer.tags && customer.tags.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Tags</label>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {customer.tags.map((tag: string, index: number) => (
                          <Badge key={index} variant="outline">{tag}</Badge>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Contacts */}
          <div className="space-y-6">
            {/* Primary Contact Card */}
            {primaryContact && (
              <Card className="border-primary">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Primary Contact</CardTitle>
                    <Badge variant="default" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Primary
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{primaryContact.name}</p>
                      {primaryContact.position && (
                        <p className="text-sm text-muted-foreground">{primaryContact.position}</p>
                      )}
                      {primaryContact.department && (
                        <p className="text-xs text-muted-foreground">{primaryContact.department}</p>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {primaryContact.email && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <a href={`mailto:${primaryContact.email}`} className="text-primary hover:underline">
                        {primaryContact.email}
                      </a>
                    </div>
                  )}

                  {(primaryContact.phone || primaryContact.mobile) && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{primaryContact.phone || primaryContact.mobile}</span>
                    </div>
                  )}

                  {primaryContact.wechat && (
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">WeChat:</span>
                      <span>{primaryContact.wechat}</span>
                    </div>
                  )}

                  {primaryContact.whatsapp && (
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">WhatsApp:</span>
                      <span>{primaryContact.whatsapp}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Other Contacts */}
            {contacts.filter(c => !c.is_primary).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Other Contacts</CardTitle>
                  <CardDescription>{contacts.filter(c => !c.is_primary).length} additional contact(s)</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {contacts.filter(c => !c.is_primary).map((contact) => (
                    <div key={contact.id} className="space-y-2 pb-4 last:pb-0 border-b last:border-0">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="font-medium text-sm">{contact.name}</p>
                          {contact.position && (
                            <p className="text-xs text-muted-foreground">{contact.position}</p>
                          )}
                        </div>
                      </div>
                      {contact.email && (
                        <div className="flex items-center gap-2 text-xs">
                          <Mail className="h-3 w-3 text-muted-foreground" />
                          <a href={`mailto:${contact.email}`} className="text-primary hover:underline truncate">
                            {contact.email}
                          </a>
                        </div>
                      )}
                      {(contact.phone || contact.mobile) && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Phone className="h-3 w-3" />
                          <span>{contact.phone || contact.mobile}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Quick Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Created</span>
                  <span>{new Date(customer.created_at).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Last Updated</span>
                  <span>{new Date(customer.updated_at).toLocaleDateString()}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
