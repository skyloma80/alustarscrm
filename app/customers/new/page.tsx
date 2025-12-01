"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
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
import { generateCustomerNumber } from "@/lib/utils/number-generator"
import { checkCustomerDuplicate } from "@/lib/utils/duplicate-check"

export default function NewCustomerPage() {
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [contacts, setContacts] = useState<Contact[]>([])
  const [duplicateWarnings, setDuplicateWarnings] = useState<string[]>([])
  const [checkingDuplicate, setCheckingDuplicate] = useState(false)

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

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    
    // 清除重复警告
    if (field === 'name' || field === 'email') {
      setDuplicateWarnings([])
    }
  }

  // 检查重复
  const handleBlurCheck = async (field: 'name' | 'email') => {
    const value = formData[field]
    if (!value) return

    setCheckingDuplicate(true)
    try {
      const duplicates = await checkCustomerDuplicate(
        field === 'name' ? value : formData.name,
        field === 'email' ? value : formData.email
      )

      const warnings: string[] = []
      duplicates.forEach((dup) => {
        if (dup.isDuplicate) {
          if (dup.field === 'name') {
            warnings.push(`A customer named "${dup.existingName}" already exists`)
          } else if (dup.field === 'email') {
            warnings.push(`Email "${formData.email}" is already used by "${dup.existingName}"`)
          }
        }
      })

      setDuplicateWarnings(warnings)
    } catch (error) {
      console.error('Error checking duplicate:', error)
    } finally {
      setCheckingDuplicate(false)
    }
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

    // 如果有重复警告，询问用户是否继续
    if (duplicateWarnings.length > 0) {
      const confirmed = confirm(
        `Warning: ${duplicateWarnings.join('. ')}. Do you want to continue?`
      )
      if (!confirmed) return
    }

    setSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      // 使用新的编号生成器
      const customerNumber = await generateCustomerNumber()

      // 1. 创建客户
      const { data: customer, error: customerError } = await supabase
        .from("customers")
        .insert([
          {
            ...formData,
            customer_number: customerNumber,
            owner_id: user.id,
            created_by: user.id,
          },
        ])
        .select()
        .single()

      if (customerError) throw customerError

      // 2. 创建联系人
      const contactsData = contacts.map(contact => ({
        customer_id: customer.id,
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
        description: `Customer and ${contacts.length} contact(s) created successfully`,
      })

      router.push(`/customers/${customer.id}`)
    } catch (error: any) {
      console.error("Error creating customer:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to create customer",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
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
          <h1 className="text-3xl font-bold">Create New Customer</h1>
          <p className="text-muted-foreground mt-2">
            Add a new customer to your CRM system
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Duplicate Warning */}
          {duplicateWarnings.length > 0 && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <ul className="list-disc list-inside">
                  {duplicateWarnings.map((warning, idx) => (
                    <li key={idx}>{warning}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {/* Basic Information */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>Essential customer details</CardDescription>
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
                  onBlur={() => handleBlurCheck('name')}
                  placeholder="e.g., American Import Solutions LLC"
                  required
                />
                {checkingDuplicate && (
                  <p className="text-xs text-muted-foreground">Checking for duplicates...</p>
                )}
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
                      <SelectItem value="VIP">VIP Customer</SelectItem>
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
                    placeholder="e.g., Electronics, Textile"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="source">Lead Source</Label>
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
                    onBlur={() => handleBlurCheck('email')}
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
                    min="0"
                    step="0.01"
                    value={formData.credit_limit}
                    onChange={(e) => handleChange("credit_limit", parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tax_id">Tax ID</Label>
                  <Input
                    id="tax_id"
                    value={formData.tax_id}
                    onChange={(e) => handleChange("tax_id", e.target.value)}
                  />
                </div>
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
              {saving ? "Creating..." : "Create Customer"}
            </Button>
          </div>
        </form>
      </div>
    </MainLayout>
  )
}
