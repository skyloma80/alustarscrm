"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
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
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Search, Plus, Trash2, Users, FileText, FolderKanban } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth-provider"
import { CustomerSelectDialog } from "@/components/customer-select-dialog"
import { ProductSelectDialog, type Product, type ProductSelectItem } from "@/components/product/product-select-dialog"
import { TermsSelectDialog } from "@/components/quotation/terms-select-dialog"
import { ProjectSelectDialog, type Project as ProjectType } from "@/components/project/project-select-dialog"

interface Project {
  id: string
  name: string
  project_number: string
}

interface Customer {
  id: string
  name: string
  country?: string
  city?: string
  address?: string
  email?: string
  phone?: string
}

interface ProductItem {
  id: string
  product_name: string
  sku: string
  quantity: number
  unit_price: number
  total: number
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
  const [projectsLoading, setProjectsLoading] = useState(true)
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string>(urlProjectId)
  
  const [selectedProject, setSelectedProject] = useState<ProjectType | null>(null)
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [projectDialogOpen, setProjectDialogOpen] = useState(false)
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false)
  const [productDialogOpen, setProductDialogOpen] = useState(false)
  const [termsDialogOpen, setTermsDialogOpen] = useState(false)
  
  const [issueDate, setIssueDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  )
  const [validUntil, setValidUntil] = useState<string>(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  )
  
  const [quotationNumber, setQuotationNumber] = useState("")
  const [taxRate, setTaxRate] = useState(10) // Default tax rate 10%
  
  const [items, setItems] = useState<ProductItem[]>([])
  const [notes, setNotes] = useState("")
  const [terms, setTerms] = useState("")
  
  // Draft auto-save state
  const [draftId, setDraftId] = useState<string | null>(null)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [autoSaving, setAutoSaving] = useState(false)
  const [draftLoaded, setDraftLoaded] = useState(false)
  
  // Calculate amounts
  const subtotal = items.reduce((sum, item) => sum + item.total, 0)
  const taxAmount = (subtotal * taxRate) / 100
  const grandTotal = subtotal + taxAmount

  // Load project from URL if provided
  useEffect(() => {
    const loadProjectFromUrl = async () => {
      if (!urlProjectId) return
      
      try {
        const { data, error } = await supabase
          .from("projects")
          .select(`
            id,
            name,
            project_number,
            customer_id,
            customers:customer_id (
              name
            )
          `)
          .eq("id", urlProjectId)
          .single()
        
        if (error) throw error
        if (data) {
          setSelectedProject(data as ProjectType)
          setSelectedProjectId(data.id)
        }
      } catch (error) {
        console.error("Error loading project:", error)
      }
    }
    loadProjectFromUrl()
  }, [urlProjectId, supabase])

  // Load customer from project if project_id is provided
  useEffect(() => {
    const loadProjectCustomer = async () => {
      if (!selectedProjectId) return
      
      try {
        const { data: project, error } = await supabase
          .from("projects")
          .select(`
            customer_id,
            customers (
              id,
              name,
              country,
              city,
              address,
              email,
              phone
            )
          `)
          .eq("id", selectedProjectId)
          .single()
        
        if (error) throw error
        
        if (project && project.customers) {
          const customer = Array.isArray(project.customers) 
            ? project.customers[0] 
            : project.customers
          setSelectedCustomer(customer as Customer)
        }
      } catch (error) {
        console.error("Error loading project customer:", error)
      }
    }
    loadProjectCustomer()
  }, [selectedProjectId, supabase])

  // Generate quotation number
  useEffect(() => {
    const generateQuotationNumber = async () => {
      try {
        const year = new Date().getFullYear()
        const { count } = await supabase
          .from("quotations")
          .select("*", { count: "exact", head: true })
          .ilike("quotation_number", `QUO-${year}-%`)
        
        const nextNumber = ((count || 0) + 1).toString().padStart(5, "0")
        setQuotationNumber(`QUO-${year}-${nextNumber}`)
      } catch (error) {
        console.error("Error generating quotation number:", error)
        setQuotationNumber("")
      }
    }
    generateQuotationNumber()
  }, [supabase])

  // Load draft when project is selected
  useEffect(() => {
    const loadDraft = async () => {
      if (!selectedProjectId || draftLoaded) return

      try {
        const res = await fetch(`/api/quotations/drafts?project_id=${selectedProjectId}`)
        if (res.ok) {
          const data = await res.json()
          if (data.draft && data.draft.quotation_data) {
            const draftData = data.draft.quotation_data
            
            // 恢复草稿数据
            if (draftData.items) setItems(draftData.items)
            if (draftData.notes) setNotes(draftData.notes)
            if (draftData.terms) setTerms(draftData.terms)
            if (draftData.taxRate) setTaxRate(draftData.taxRate)
            if (draftData.validUntil) setValidUntil(draftData.validUntil)
            
            setDraftId(data.draft.id)
            setLastSaved(new Date(data.draft.updated_at))
            
            toast({
              title: "草稿已加载",
              description: `上次保存: ${new Date(data.draft.updated_at).toLocaleString('zh-CN')}`,
            })
          }
        }
      } catch (error) {
        console.error('Error loading draft:', error)
      } finally {
        setDraftLoaded(true)
      }
    }
    
    loadDraft()
  }, [selectedProjectId, draftLoaded, toast])

  // Auto-save draft function
  const saveDraftAuto = async () => {
    if (!selectedProjectId || !user || items.length === 0) return

    setAutoSaving(true)
    try {
      const quotationData = {
        items,
        notes,
        terms,
        taxRate,
        issueDate,
        validUntil,
        quotationNumber,
        subtotal,
        grandTotal,
      }

      const res = await fetch('/api/quotations/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: selectedProjectId,
          customer_id: selectedCustomer?.id || null,
          quotation_data: quotationData,
          draft_name: `草稿 - ${new Date().toLocaleDateString('zh-CN')}`,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setDraftId(data.draft.id)
        setLastSaved(new Date())
      }
    } catch (error) {
      console.error('Auto-save error:', error)
    } finally {
      setAutoSaving(false)
    }
  }

  // Auto-save timer - every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      saveDraftAuto()
    }, 30000) // 30秒

    return () => clearInterval(timer)
  }, [selectedProjectId, user, items, notes, terms, selectedCustomer])

  // Save on important changes
  useEffect(() => {
    if (draftLoaded && items.length > 0) {
      const debounceTimer = setTimeout(() => {
        saveDraftAuto()
      }, 2000) // 2秒后保存

      return () => clearTimeout(debounceTimer)
    }
  }, [items, notes, terms, draftLoaded])

  // Open product selection dialog
  const handleAddProduct = () => {
    setProductDialogOpen(true)
  }

  // Handle product selection from dialog
  const handleSelectProducts = (selectedProducts: ProductSelectItem[]) => {
    const newItems: ProductItem[] = selectedProducts.map(product => ({
      id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
      product_name: product.product_name,
      sku: product.sku,
      quantity: product.quantity || 1,
      // 销售报价使用含税价格，如果没有则使用不含税价格
      unit_price: (product as any).price_with_tax || (product as any).price_without_tax || 0,
      total: (product.quantity || 1) * ((product as any).price_with_tax || (product as any).price_without_tax || 0),
    }))
    setItems([...items, ...newItems])
  }

  // Remove product item
  const handleRemoveProduct = (id: string) => {
    setItems(items.filter((item) => item.id !== id))
  }

  // Update product item
  const handleItemChange = (id: string, field: keyof ProductItem, value: string | number) => {
    setItems(
      items.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value }
          // Auto-calculate total
          if (field === "quantity" || field === "unit_price") {
            updated.total = Number(updated.quantity) * Number(updated.unit_price)
          }
          return updated
        }
        return item
      })
    )
  }

  // Select customer
  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer)
  }

  // Handle customer selection from dialog
  const handleCustomerSelectFromDialog = (customer: Customer) => {
    setSelectedCustomer(customer)
    setCustomerDialogOpen(false)
  }

  // Handle terms selection from dialog
  const handleSelectTerms = (selectedTerms: string) => {
    setTerms(selectedTerms)
  }

  // Handle project selection from dialog
  const handleSelectProject = (project: ProjectType) => {
    setSelectedProject(project)
    setSelectedProjectId(project.id)
    setProjectDialogOpen(false)
  }

  // Save as draft
  const handleSaveDraft = async () => {
    if (!selectedCustomer) {
      toast({
        title: "错误",
        description: "请选择客户",
        variant: "destructive",
      })
      return
    }

    if (!user) {
      toast({
        title: "Error",
        description: "Please sign in first",
        variant: "destructive",
      })
      return
    }

    if (!quotationNumber) {
      toast({
        title: "错误",
        description: "报价单号生成失败",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      console.log('💾 保存草稿数据:', {
        quotation_number: quotationNumber,
        project_id: selectedProjectId || null,
        customer_id: selectedCustomer.id,
        customer_name: selectedCustomer.name,
        total_amount: subtotal,
        final_amount: grandTotal,
        items_count: items.length
      })

      const { data, error } = await supabase
        .from("quotations")
        .insert({
          quotation_number: quotationNumber,
          project_id: selectedProjectId || null,
          customer_id: selectedCustomer.id,
          customer_name: selectedCustomer.name,
          status: "Draft",
          total_amount: subtotal,
          final_amount: grandTotal,
          notes: notes,
          terms_and_conditions: terms,
          prepared_by: user.id,
          expired_at: validUntil ? new Date(validUntil).toISOString() : null,
        })
        .select()
        .single()

      if (error) throw error

      // Insert quotation items
      if (items.length > 0 && data) {
        const quotationItems = items.map((item, index) => ({
          quotation_id: data.id,
          product_name: item.product_name,
          description: item.sku, // 将SKU存储在description字段中
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total,
          sort_order: index,
        }))

        const { error: itemsError } = await supabase
          .from("quotation_items")
          .insert(quotationItems)

        if (itemsError) throw itemsError
      }

      toast({
        title: "Success",
        description: "Quotation saved as draft",
      })

      router.push(`/quotations`)
    } catch (error: any) {
      console.error("Error saving quotation:", error)
      console.error("Error details:", {
        message: error?.message,
        code: error?.code,
        details: error?.details,
        hint: error?.hint,
        full: JSON.stringify(error)
      })
      
      let errorMessage = "Failed to save quotation"
      if (error?.message) {
        errorMessage = error.message
      } else if (error?.code) {
        errorMessage = `Database error: ${error.code}`
      } else if (error?.hint) {
        errorMessage = error.hint
      } else if (typeof error === 'string') {
        errorMessage = error
      }
      
      toast({
        title: "保存失败",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Save and send
  const handleSaveAndSend = async () => {
    if (!selectedCustomer) {
      toast({
        title: "错误",
        description: "请选择客户",
        variant: "destructive",
      })
      return
    }

    if (items.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one product",
        variant: "destructive",
      })
      return
    }

    if (!user) {
      toast({
        title: "Error",
        description: "Please sign in first",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      const { data, error } = await supabase
        .from("quotations")
        .insert({
          quotation_number: quotationNumber,
          project_id: selectedProjectId || null,
          customer_id: selectedCustomer.id,
          customer_name: selectedCustomer.name,
          status: "Sent",
          total_amount: subtotal,
          final_amount: grandTotal,
          notes: notes,
          terms_and_conditions: terms,
          prepared_by: user.id,
          sent_at: new Date().toISOString(),
          expired_at: validUntil ? new Date(validUntil).toISOString() : null,
        })
        .select()
        .single()

      if (error) throw error

      // Insert quotation items
      if (items.length > 0 && data) {
        const quotationItems = items.map((item, index) => ({
          quotation_id: data.id,
          product_name: item.product_name,
          description: item.sku, // 将SKU存储在description字段中
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total,
          sort_order: index,
        }))

        const { error: itemsError } = await supabase
          .from("quotation_items")
          .insert(quotationItems)

        if (itemsError) throw itemsError
      }

      // TODO: Send email notification to customer
      
      toast({
        title: "Success",
        description: "Quotation has been sent successfully",
      })

      router.push(`/quotations/${data.id}`)
    } catch (error: any) {
      console.error("Error sending quotation:", error)
      const errorMessage = error?.message || error?.error_description || error?.hint || JSON.stringify(error) || "Failed to send quotation"
      toast({
        title: "发送失败",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <MainLayout>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-black tracking-tight text-foreground">
              Create New Quotation
            </h1>
          </div>

        <Card className="rounded-xl shadow-sm border border-border">
          <CardContent className="p-6 md:p-8 space-y-8">
            {/* Quotation Details */}
            <section>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Project Selection - Full Width */}
                <div className="flex flex-col md:col-span-3">
                  <Label className="text-sm font-medium pb-2 text-foreground">
                    Project
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setProjectDialogOpen(true)}
                    disabled={loading || !!urlProjectId}
                    className="w-full justify-start"
                  >
                    <FolderKanban className="mr-2 h-4 w-4" />
                    {selectedProject ? selectedProject.name : "Select Project (Optional)"}
                  </Button>
                  {urlProjectId && selectedProject && (
                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-2 flex items-center gap-1">
                      <span className="inline-block w-1.5 h-1.5 bg-blue-600 dark:bg-blue-400 rounded-full"></span>
                      项目信息已从链接自动加载
                    </p>
                  )}
                </div>

                {/* Quotation Number */}
                <div className="flex flex-col">
                  <Label className="text-sm font-medium pb-2 text-foreground">
                    Quotation Number
                  </Label>
                  <Input
                    type="text"
                    value={quotationNumber}
                    readOnly
                    className="bg-muted/50"
                  />
                </div>

                {/* Issue Date */}
                <div className="flex flex-col">
                  <Label className="text-sm font-medium pb-2 text-foreground">
                    Issue Date
                  </Label>
                  <Input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    disabled={loading}
                  />
                </div>

                {/* Valid Until */}
                <div className="flex flex-col">
                  <Label className="text-sm font-medium pb-2 text-foreground">
                    Valid Until
                  </Label>
                  <Input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    min={issueDate}
                    disabled={loading}
                  />
                </div>
              </div>
            </section>

            {/* Customer Information */}
            <section>
              <div className="space-y-4">
                <div className="flex flex-col">
                  <Label className="text-sm font-medium pb-2 text-foreground">
                    Customer <span className="text-destructive">*</span>
                  </Label>
                 
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCustomerDialogOpen(true)}
                    disabled={loading || !!urlProjectId}
                    className="w-full justify-start"
                  >
                    <Users className="mr-2 h-4 w-4" />
                    {selectedCustomer ? selectedCustomer.name : "Select Customer"}
                  </Button>
                   {urlProjectId && (
                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-2 flex items-center gap-1">
                      <span className="inline-block w-1.5 h-1.5 bg-blue-600 dark:bg-blue-400 rounded-full"></span>
                      客户信息已从所选项目自动加载
                    </p>
                  )}
                </div>

                {selectedCustomer && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/20 rounded-md">
                    <div>
                      <h4 className="font-medium">{selectedCustomer.name}</h4>
                      {selectedCustomer.email && (
                        <p className="text-sm">Email: {selectedCustomer.email}</p>
                      )}
                      {selectedCustomer.phone && (
                        <p className="text-sm">Phone: {selectedCustomer.phone}</p>
                      )}
                    </div>
                    {selectedCustomer.address && (
                      <div className="text-sm">
                        <div>{selectedCustomer.address}</div>
                        {selectedCustomer.city && (
                          <div>
                            {selectedCustomer.city}
                            {selectedCustomer.country && `, ${selectedCustomer.country}`}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Quotation Items */}
            <section>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-foreground">
                  Items
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddProduct}
                  disabled={loading}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Item
                </Button>
              </div>

              <div className="border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[40%]">Product</TableHead>
                      <TableHead className="w-[15%]">SKU</TableHead>
                      <TableHead className="w-[10%] text-right">Qty</TableHead>
                      <TableHead className="w-[15%] text-right">Unit Price</TableHead>
                      <TableHead className="w-[15%] text-right">Total</TableHead>
                      <TableHead className="w-[5%]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.length > 0 ? (
                      items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <Input
                              type="text"
                              value={item.product_name}
                              onChange={(e) =>
                                handleItemChange(item.id, "product_name", e.target.value)
                              }
                              placeholder="Product name"
                              className="border-0 focus-visible:ring-1"
                              disabled={loading}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="text"
                              value={item.sku}
                              onChange={(e) =>
                                handleItemChange(item.id, "sku", e.target.value)
                              }
                              placeholder="SKU"
                              className="border-0 focus-visible:ring-1"
                              disabled={loading}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="text"
                              inputMode="numeric"
                              value={item.quantity}
                              onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^[1-9]\d*$/.test(value)) {
                                  handleItemChange(item.id, "quantity", value);
                                }
                              }}
                              className="border-0 focus-visible:ring-1 text-right"
                              disabled={loading}
                            />
                          </TableCell>
                          <TableCell>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                                $
                              </span>
                              <Input
                                type="text"
                                inputMode="decimal"
                                value={item.unit_price}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                    handleItemChange(item.id, "unit_price", value);
                                  }
                                }}
                                onBlur={(e) => {
                                  const num = parseFloat(e.target.value) || 0;
                                  handleItemChange(item.id, "unit_price", num.toFixed(2));
                                }}
                                className="pl-6 border-0 focus-visible:ring-1 text-right"
                                disabled={loading}
                              />
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            ${item.total.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleRemoveProduct(item.id)}
                              disabled={loading}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          No items added yet. Click "Add Item" to get started.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>

            {/* Summary */}
            <section className="flex justify-end">
              <div className="w-full md:w-1/3 space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <div className="flex items-center">
                    <span className="text-muted-foreground">Tax Rate:</span>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={taxRate}
                      onChange={(e) => setTaxRate(e.target.value === '' ? 0 : parseFloat(e.target.value))}
                      className="w-20 h-8 mx-2 px-2 py-1 text-right"
                      disabled={loading}
                    />
                    <span>%</span>
                  </div>
                  <span>${taxAmount.toFixed(2)}</span>
                </div>
                <div className="border-t pt-2 mt-2">
                  <div className="flex justify-between font-semibold">
                    <span>Total:</span>
                    <span>${grandTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Notes & Terms */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="notes" className="text-sm font-medium">
                  Notes (Internal)
                </Label>
                <Textarea
                  id="notes"
                  placeholder="Internal notes about this quotation..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={loading}
                  className="min-h-[100px]"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="terms" className="text-sm font-medium">
                    Terms & Conditions
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setTermsDialogOpen(true)}
                    disabled={loading}
                    className="h-7 text-xs"
                  >
                    <FileText className="mr-1 h-3 w-3" />
                    导入模板
                  </Button>
                </div>
                <Textarea
                  id="terms"
                  placeholder="Payment terms, delivery terms, etc..."
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  disabled={loading}
                  className="min-h-[100px]"
                />
              </div>
            </section>

            {/* Actions */}
            <section className="flex justify-between items-center pt-4 border-t">
              {/* Auto-save indicator */}
              <div className="flex items-center gap-2 text-sm text-slate-500">
                {autoSaving ? (
                  <>
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
                    <span>自动保存中...</span>
                  </>
                ) : lastSaved ? (
                  <>
                    <svg className="h-3 w-3 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span>上次保存: {lastSaved.toLocaleTimeString('zh-CN')}</span>
                  </>
                ) : (
                  <span>未保存</span>
                )}
              </div>

              <div className="flex space-x-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={loading}
                >
                  Cancel
                </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleSaveDraft}
                disabled={loading || items.length === 0}
              >
                {loading ? "Saving..." : "Save as Draft"}
              </Button>
              <Button
                type="button"
                onClick={handleSaveAndSend}
                disabled={loading || items.length === 0}
              >
                {loading ? "Sending..." : "Save & Send to Customer"}
              </Button>
              </div>
            </section>
          </CardContent>
        </Card>
        </div>
      </MainLayout>

      {/* Project Selection Dialog */}
      <ProjectSelectDialog
        open={projectDialogOpen}
        onOpenChange={setProjectDialogOpen}
        onSelectProject={handleSelectProject}
        selectedProjectId={selectedProjectId}
        title="选择项目"
        description="为此报价单选择一个项目（可选）。选择项目后可自动关联客户信息。"
      />

      {/* Customer Selection Dialog */}
      <CustomerSelectDialog
        open={customerDialogOpen}
        onOpenChange={setCustomerDialogOpen}
        onSelectCustomer={handleCustomerSelectFromDialog}
        selectedCustomerId={selectedCustomer?.id}
        projectId={selectedProjectId}
        title="Select Customer for Quotation"
        description={selectedProjectId ?
          "Choose a customer for this quotation. If this project has an associated customer, it will be shown first." :
          "Choose a customer for this quotation."
        }
      />

      {/* Product Selection Dialog */}
      <ProductSelectDialog
        open={productDialogOpen}
        onOpenChange={setProductDialogOpen}
        onSelectProducts={handleSelectProducts}
        projectId={selectedProjectId}
        excludeItems={items}
        title="选择报价产品"
        description="从产品库中选择要添加到报价单的产品。已添加的产品不会重复显示。"
        showChinese={true}
        transformProduct={(product: Product) => ({
          product_id: product.id,
          product_name: product.name_cn || product.name,
          sku: product.sku,
          part_number: product.part_number || '',
          quantity: product.moq || 1,
          unit: product.unit || 'pcs',
          price: (product as any).price_with_tax || (product as any).price_without_tax || 0,
        })}
      />

      {/* Terms Selection Dialog */}
      <TermsSelectDialog
        open={termsDialogOpen}
        onOpenChange={setTermsDialogOpen}
        onSelectTerms={handleSelectTerms}
      />
    </>
  )
}

// 主导出组件，用 Suspense 包裹内容
export default function NewQuotationPage() {
  return (
    <Suspense
      fallback={
        <MainLayout>
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-8">
              <h1 className="text-3xl font-black tracking-tight text-foreground">
                Create New Quotation
              </h1>
            </div>
            <Card className="rounded-xl shadow-sm border border-border">
              <CardContent className="p-6 md:p-8">
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  <span className="ml-3 text-muted-foreground">Loading...</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </MainLayout>
      }
    >
      <NewQuotationContent />
    </Suspense>
  )
}
