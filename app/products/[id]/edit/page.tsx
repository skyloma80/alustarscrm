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
import { ArrowLeft, Save, Loader2, Upload, X, FileText, Image as ImageIcon, ExternalLink } from "lucide-react"

type Category = {
  id: string
  name: string
}

type Unit = {
  code: string
  name: string
}

type Supplier = {
  id: string
  name: string
}

export default function EditProductPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingImages, setUploadingImages] = useState(false)
  const [uploadingDocs, setUploadingDocs] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [images, setImages] = useState<string[]>([])
  const [attachments, setAttachments] = useState<string[]>([])

  const [formData, setFormData] = useState({
    sku: "",
    part_number: "",
    name: "",
    name_cn: "",
    description: "",
    description_cn: "",
    category_id: "",
    supplier_id: "",
    unit: "pcs",
    moq: "1",
    price_with_tax: "",
    price_without_tax: "",
    tax_refund_rate: "",
    currency: "USD",
    hs_code: "",
    packaging_info: "",
    weight: "",
    volume: "",
    status: "Active",
    notes: "",
  })

  useEffect(() => {
    loadData()
  }, [params.id])

  const loadData = async () => {
    try {
      // Load product
      const { data: product, error: productError } = await supabase
        .from("products")
        .select("*")
        .eq("id", params.id)
        .single()

      if (productError) throw productError

      setFormData({
        sku: product.sku || "",
        part_number: product.part_number || "",
        name: product.name || "",
        name_cn: product.name_cn || "",
        description: product.description || "",
        description_cn: product.description_cn || "",
        category_id: product.category_id || "",
        supplier_id: product.supplier_id || "",
        unit: product.unit || "pcs",
        moq: product.moq?.toString() || "1",
        price_with_tax: product.price_with_tax?.toString() || "",
        price_without_tax: product.price_without_tax?.toString() || "",
        tax_refund_rate: product.tax_refund_rate?.toString() || "",
        currency: product.currency || "USD",
        hs_code: product.hs_code || "",
        packaging_info: product.packaging_info || "",
        weight: product.weight?.toString() || "",
        volume: product.volume?.toString() || "",
        status: product.status || "Active",
        notes: product.notes || "",
      })

      setImages(product.images || [])
      setAttachments(product.attachments || [])

      // Load categories
      const { data: categoriesData } = await supabase
        .from("product_categories")
        .select("id, name")
        .order("name")

      setCategories(categoriesData || [])

      // Load units
      const { data: unitsData } = await supabase
        .from("units_of_measurement")
        .select("code, name")
        .order("name")

      setUnits(unitsData || [])

      // Load suppliers
      const { data: suppliersData } = await supabase
        .from("suppliers")
        .select("id, name")
        .order("name")

      setSuppliers(suppliersData || [])
    } catch (error: any) {
      console.error("Error loading data:", error)
      toast({
        title: "Error",
        description: "Failed to load product data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploadingImages(true)
    try {
      const uploadedUrls: string[] = []

      for (const file of Array.from(files)) {
        // Validate file type
        if (!file.type.startsWith('image/')) {
          toast({
            title: "Invalid file type",
            description: `${file.name} is not an image file`,
            variant: "destructive",
          })
          continue
        }

        // Upload to Supabase Storage
        const fileExt = file.name.split('.').pop()
        const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`
        const filePath = `products/${fileName}`

        const { error: uploadError } = await supabase.storage
          .from('products')
          .upload(filePath, file)

        if (uploadError) throw uploadError

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('products')
          .getPublicUrl(filePath)

        uploadedUrls.push(publicUrl)
      }

      setImages((prev) => [...prev, ...uploadedUrls])
      toast({
        title: "Success",
        description: `${uploadedUrls.length} image(s) uploaded`,
      })
    } catch (error: any) {
      console.error('Error uploading images:', error)
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setUploadingImages(false)
      e.target.value = '' // Reset input
    }
  }

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    // 允许的文件扩展名白名单
    const allowedExtensions = [
      // 文档
      'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv',
      // 图片
      'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg', 'tiff',
      // CAD/3D
      'dwg', 'stp', 'step',
      // 压缩包
      'zip', 'rar', '7z'
    ]

    setUploadingDocs(true)
    try {
      const uploadedUrls: string[] = []
      const rejectedFiles: string[] = []

      for (const file of Array.from(files)) {
        // 检查文件扩展名
        const fileExt = file.name.split('.').pop()?.toLowerCase()
        if (!fileExt || !allowedExtensions.includes(fileExt)) {
          rejectedFiles.push(file.name)
          continue
        }

        // Upload to Supabase Storage
        const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`
        const filePath = `products/docs/${fileName}`

        const { error: uploadError } = await supabase.storage
          .from('products')
          .upload(filePath, file)

        if (uploadError) throw uploadError

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('products')
          .getPublicUrl(filePath)

        uploadedUrls.push(publicUrl)
      }

      setAttachments((prev) => [...prev, ...uploadedUrls])
      
      // 显示上传结果
      if (uploadedUrls.length > 0) {
        toast({
          title: "Success",
          description: `${uploadedUrls.length} document(s) uploaded`,
        })
      }
      
      // 如果有被拒绝的文件，显示警告
      if (rejectedFiles.length > 0) {
        toast({
          title: "Some files were rejected",
          description: `不支持的文件类型: ${rejectedFiles.join(', ')}`,
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error('Error uploading documents:', error)
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setUploadingDocs(false)
      e.target.value = '' // Reset input
    }
  }

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!formData.name) {
      toast({
        title: "Validation Error",
        description: "Product Name is required",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      // 🔧 自动生成 SKU（如果为空）
      let generatedSku = formData.sku;
      if (!generatedSku || generatedSku.trim() === '') {
        // 查询最新的产品编号
        const { data: lastProducts } = await supabase
          .from('products')
          .select('sku')
          .like('sku', 'PRD-%')
          .order('created_at', { ascending: false })
          .limit(1);

        let nextNumber = 1000;
        if (lastProducts && lastProducts.length > 0) {
          const match = lastProducts[0].sku.match(/PRD-(\d+)/);
          if (match) {
            nextNumber = parseInt(match[1]) + 1;
          }
        }

        const currentYear = new Date().getFullYear();
        generatedSku = `PRD-${currentYear}-${nextNumber}`;
        console.log(`🔢 自动生成产品 SKU: ${generatedSku} (产品: ${formData.name})`);
      }

      // Prepare data for update
      const productData = {
        sku: generatedSku,
        part_number: formData.part_number || null,
        name: formData.name,
        name_cn: formData.name_cn || null,
        description: formData.description || null,
        description_cn: formData.description_cn || null,
        category_id: formData.category_id || null,
        supplier_id: formData.supplier_id || null,
        unit: formData.unit,
        moq: parseInt(formData.moq) || 1,
        price_with_tax: formData.price_with_tax ? parseFloat(formData.price_with_tax) : null,
        price_without_tax: formData.price_without_tax ? parseFloat(formData.price_without_tax) : null,
        tax_refund_rate: formData.tax_refund_rate ? parseFloat(formData.tax_refund_rate) : null,
        currency: formData.currency,
        hs_code: formData.hs_code || null,
        packaging_info: formData.packaging_info || null,
        weight: formData.weight ? parseFloat(formData.weight) : null,
        volume: formData.volume ? parseFloat(formData.volume) : null,
        status: formData.status,
        notes: formData.notes || null,
        images: images,
        attachments: attachments,
      }

      const { error } = await supabase
        .from("products")
        .update(productData)
        .eq("id", params.id)

      if (error) throw error

      toast({
        title: "Success",
        description: "Product updated successfully",
      })

      router.push(`/products/${params.id}`)
    } catch (error: any) {
      console.error("Error updating product:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to update product",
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
          <h1 className="text-3xl font-bold">Edit Product</h1>
          <p className="text-muted-foreground mt-2">
            Update product information, images, and documents
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Basic Information */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="sku">
                    SKU <span className="text-xs text-muted-foreground">(留空自动生成)</span>
                  </Label>
                  <Input
                    id="sku"
                    name="sku"
                    value={formData.sku}
                    onChange={handleChange}
                    placeholder="留空自动生成 (如: PRD-2025-1000)"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="part_number">Part Number</Label>
                  <Input
                    id="part_number"
                    name="part_number"
                    value={formData.part_number}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">
                    Product Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name_cn">Product Name (Chinese)</Label>
                  <Input
                    id="name_cn"
                    name="name_cn"
                    value={formData.name_cn}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description_cn">Description (Chinese)</Label>
                  <Textarea
                    id="description_cn"
                    name="description_cn"
                    value={formData.description_cn}
                    onChange={handleChange}
                    rows={3}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category_id">Category</Label>
                  <Select
                    value={formData.category_id}
                    onValueChange={(value) => handleSelectChange("category_id", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="supplier_id">Supplier</Label>
                  <Select
                    value={formData.supplier_id}
                    onValueChange={(value) => handleSelectChange("supplier_id", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select supplier" />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers.map((supplier) => (
                        <SelectItem key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => handleSelectChange("status", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                      <SelectItem value="Discontinued">Discontinued</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pricing & Inventory */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Pricing & Inventory</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price_with_tax">Price (With Tax)</Label>
                  <Input
                    id="price_with_tax"
                    name="price_with_tax"
                    type="number"
                    step="0.01"
                    value={formData.price_with_tax}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="price_without_tax">Price (Without Tax)</Label>
                  <Input
                    id="price_without_tax"
                    name="price_without_tax"
                    type="number"
                    step="0.01"
                    value={formData.price_without_tax}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tax_refund_rate">Tax Refund Rate (%)</Label>
                  <Input
                    id="tax_refund_rate"
                    name="tax_refund_rate"
                    type="number"
                    step="0.01"
                    value={formData.tax_refund_rate}
                    onChange={handleChange}
                    placeholder="13.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(value) => handleSelectChange("currency", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="CNY">CNY</SelectItem>
                      <SelectItem value="EUR">EUR</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="unit">Unit</Label>
                  <Select
                    value={formData.unit}
                    onValueChange={(value) => handleSelectChange("unit", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {units.map((unit) => (
                        <SelectItem key={unit.code} value={unit.code}>
                          {unit.name} ({unit.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="moq">MOQ</Label>
                  <Input
                    id="moq"
                    name="moq"
                    type="number"
                    value={formData.moq}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Shipping & Logistics */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Shipping & Logistics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input
                    id="weight"
                    name="weight"
                    type="number"
                    step="0.001"
                    value={formData.weight}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="volume">Volume (m³)</Label>
                  <Input
                    id="volume"
                    name="volume"
                    type="number"
                    step="0.001"
                    value={formData.volume}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="hs_code">HS Code</Label>
                    {(formData.name_cn || formData.name) ? (
                      <a
                        href={`https://www.hsbianma.com/search?keywords=${encodeURIComponent(formData.name_cn || formData.name)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
                        title={`查询: ${formData.name_cn || formData.name}`}
                      >
                        <ExternalLink className="h-3 w-3" />
                        查询海关编码
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        请先填写产品名称
                      </span>
                    )}
                  </div>
                  <Input
                    id="hs_code"
                    name="hs_code"
                    value={formData.hs_code}
                    onChange={handleChange}
                    placeholder="例如：8471.30.00"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="packaging_info">Packaging Information</Label>
                <Textarea
                  id="packaging_info"
                  name="packaging_info"
                  value={formData.packaging_info}
                  onChange={handleChange}
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

          {/* Images & Documents */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Images & Documents</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Product Images */}
              <div className="space-y-3">
                <Label>Product Images</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="image-upload"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    disabled={uploadingImages}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('image-upload')?.click()}
                    disabled={uploadingImages}
                    className="flex items-center gap-2"
                  >
                    {uploadingImages ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    Upload Images
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {images.length} image(s)
                  </span>
                </div>
                {images.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                    {images.map((url, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={url}
                          alt={`Product ${index + 1}`}
                          className="w-full h-32 object-cover rounded-lg border"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeImage(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Documents */}
              <div className="space-y-3">
                <Label>Product Documents</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="doc-upload"
                    type="file"
                    multiple
                    onChange={handleDocumentUpload}
                    disabled={uploadingDocs}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('doc-upload')?.click()}
                    disabled={uploadingDocs}
                    className="flex items-center gap-2"
                  >
                    {uploadingDocs ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    Upload Documents
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {attachments.length} document(s)
                  </span>
                </div>
                {attachments.length > 0 && (
                  <div className="space-y-2 mt-4">
                    {attachments.map((url, index) => {
                      const fileName = url.split('/').pop() || `Document ${index + 1}`
                      return (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
                        >
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm hover:underline"
                            >
                              {fileName}
                            </a>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => removeAttachment(index)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Additional Information */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Additional Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  rows={4}
                />
              </div>
            </CardContent>
          </Card>

          {/* Form Actions */}
          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </MainLayout>
  )
}
