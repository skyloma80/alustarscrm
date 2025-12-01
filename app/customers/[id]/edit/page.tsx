"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { MainLayout } from "@/components/layout/main-layout"
import { ArrowLeft, Save, AlertCircle } from "lucide-react"
import { TagInput } from "@/components/ui/tag-input"
import { CountrySelect } from "@/components/ui/country-select"
import { RatingInput } from "@/components/ui/rating-input"
import { ContactForm, Contact } from "@/components/forms/contact-form"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function EditCustomerPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [contacts, setContacts] = useState<Contact[]>([])

  const [formData, setFormData] = useState({
    name: "",
    short_name: "",
    name_cn: "",
    type: "Prospect",
    industry: "",
    country: "",
    city: "",
    address: "",
    website: "",
    tax_id: "",
    rating: 0,
    credit_limit: 0,
    payment_term: "T/T",
    currency: "USD",
    email: "",
    phone: "",
    source: "Other",
    notes: "",
    tags: [] as string[],
  })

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

      setFormData({
        name: data.name || "",
        short_name: data.short_name || "",
        name_cn: data.name_cn || "",
        type: data.type || "Prospect",
        industry: data.industry || "",
        country: data.country || "",
        city: data.city || "",
        address: data.address || "",
        website: data.website || "",
        tax_id: data.tax_id || "",
        rating: data.rating || 0,
        credit_limit: data.credit_limit || 0,
        payment_term: data.payment_term || "T/T",
        currency: data.currency || "USD",
        email: data.email || "",
        phone: data.phone || "",
        source: data.source || "Other",
        notes: data.notes || "",
        tags: data.tags || [],
      })
    } catch (error) {
      console.error("Error loading customer:", error)
      toast({
        title: "Error",
        description: "Failed to load customer data",
        variant: "destructive",
      })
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

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // 验证必填字段
    if (!formData.name || !formData.country) {
      toast({
        title: "Validation Error",
        description: "Name and Country are required fields",
        variant: "destructive",
      })
      return
    }

    // 验证联系人
    if (contacts.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please add at least one contact person",
        variant: "destructive",
      })
      return
    }

    // 验证主要联系人
    const hasPrimary = contacts.some(c => c.is_primary)
    if (!hasPrimary) {
      toast({
        title: "Validation Error",
        description: "Please set one contact as primary",
        variant: "destructive",
      })
      return
    }

    // 验证联系人必填字段
    for (let i = 0; i < contacts.length; i++) {
      if (!contacts[i].name || !contacts[i].email) {
        toast({
          title: "Validation Error",
          description: `Contact ${i + 1}: Name and email are required`,
          variant: "destructive",
        })
        return
      }
    }

    setSaving(true)
    try {
      // 1. 更新客户
      const { error: customerError } = await supabase
        .from("customers")
        .update(formData)
        .eq("id", params.id)

      if (customerError) throw customerError

      // 2. 删除旧联系人
      const { error: deleteError } = await supabase
        .from("customer_contacts")
        .delete()
        .eq("customer_id", params.id)

      if (deleteError) throw deleteError

      // 3. 创建新联系人
      const contactsData = contacts.map(contact => ({
        customer_id: params.id,
        name: contact.name,
        position: contact.position,
        department: contact.department,
        email: contact.email,
        phone: contact.phone,
        mobile: contact.mobile,
        wechat: contact.wechat,
        whatsapp: contact.whatsapp,
        is_primary: contact.is_primary,
        notes: contact.notes,
      }))

      const { error: contactsError } = await supabase
        .from("customer_contacts")
        .insert(contactsData)

      if (contactsError) throw contactsError

      toast({
        title: "Success",
        description: "Customer updated successfully",
      })

      router.push(`/customers/${params.id}`)
    } catch (error: any) {
      console.error("Error updating customer:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to update customer",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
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

  return (
    <MainLayout>
      <div className="p-8 max-w-4xl mx-auto">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <h1 className="text-3xl font-bold">Edit Customer</h1>
          <p className="text-muted-foreground mt-2">
            Update customer information and contacts
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Basic Information */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>Company details and classification</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">
                  Company Name (Full Name) <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  placeholder="e.g., American Import Solutions LLC"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="short_name">Company Short Name</Label>
                  <Input
                    id="short_name"
                    value={formData.short_name}
                    onChange={(e) => handleChange("short_name", e.target.value)}
                    placeholder="e.g., AIS"
                  />
                  <p className="text-xs text-muted-foreground">
                    Used for daily communication
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name_cn">Company Name (Chinese)</Label>
                  <Input
                    id="name_cn"
                    value={formData.name_cn}
                    onChange={(e) => handleChange("name_cn", e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Customer Type</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) => handleChange("type", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Prospect">Prospect</SelectItem>
                      <SelectItem value="Customer">Customer</SelectItem>
                      <SelectItem value="Key Account">Key Account</SelectItem>
                      <SelectItem value="Partner">Partner</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="industry">Industry</Label>
                  <Input
                    id="industry"
                    value={formData.industry}
                    onChange={(e) => handleChange("industry", e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rating">Rating</Label>
                <RatingInput
                  value={formData.rating}
                  onChange={(rating) => handleChange("rating", rating)}
                  showValue
                />
                <p className="text-xs text-muted-foreground">
                  Click stars to rate this customer (0-5)
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
              <CardDescription>Location and contact details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="country">
                    Country <span className="text-destructive">*</span>
                  </Label>
                  <CountrySelect
                    value={formData.country}
                    onChange={(value) => handleChange("country", value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={(e) => handleChange("city", e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => handleChange("address", e.target.value)}
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  type="text"
                  value={formData.website}
                  onChange={(e) => handleChange("website", e.target.value)}
                  placeholder="https://example.com"
                />
              </div>
            </CardContent>
          </Card>

          {/* Business Details */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Business Details</CardTitle>
              <CardDescription>Financial and business information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="payment_term">Payment Terms</Label>
                  <Select
                    value={formData.payment_term}
                    onValueChange={(value) => handleChange("payment_term", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="T/T">T/T (Wire Transfer)</SelectItem>
                      <SelectItem value="L/C">L/C (Letter of Credit)</SelectItem>
                      <SelectItem value="D/P">D/P (Documents against Payment)</SelectItem>
                      <SelectItem value="D/A">D/A (Documents against Acceptance)</SelectItem>
                      <SelectItem value="Net 30">Net 30</SelectItem>
                      <SelectItem value="Net 60">Net 60</SelectItem>
                      <SelectItem value="Net 90">Net 90</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(value) => handleChange("currency", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="CNY">CNY</SelectItem>
                      <SelectItem value="EUR">EUR</SelectItem>
                      <SelectItem value="GBP">GBP</SelectItem>
                      <SelectItem value="JPY">JPY</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="credit_limit">Credit Limit</Label>
                  <Input
                    id="credit_limit"
                    type="number"
                    value={formData.credit_limit}
                    onChange={(e) => handleChange("credit_limit", parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="source">Source</Label>
                  <Select
                    value={formData.source}
                    onValueChange={(value) => handleChange("source", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Website">Website</SelectItem>
                      <SelectItem value="Referral">Referral</SelectItem>
                      <SelectItem value="Exhibition">Exhibition</SelectItem>
                      <SelectItem value="Cold Call">Cold Call</SelectItem>
                      <SelectItem value="Social Media">Social Media</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tax_id">Tax ID / Business Registration Number</Label>
                <Input
                  id="tax_id"
                  value={formData.tax_id}
                  onChange={(e) => handleChange("tax_id", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags">Tags</Label>
                <TagInput
                  value={formData.tags}
                  onChange={(tags) => handleChange("tags", tags)}
                  placeholder="Add tags (press Enter)..."
                  maxTags={10}
                />
                <p className="text-xs text-muted-foreground">
                  Add tags to categorize this customer (e.g., VIP, Retail, Wholesale)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => handleChange("notes", e.target.value)}
                  rows={4}
                  placeholder="Additional information about this customer..."
                />
              </div>
            </CardContent>
          </Card>

          {/* Contacts */}
          <ContactForm
            contacts={contacts}
            onChange={setContacts}
            entityType="customer"
          />

          {/* Form Actions */}
          <div className="flex justify-end gap-4 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              <Save className="mr-2 h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </MainLayout>
  )
}
