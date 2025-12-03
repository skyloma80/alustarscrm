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
import { Loader2, ExternalLink, Plus } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type Category = {
  id: string
  name: string
}

type Unit = {
  code: string
  name: string
}

interface ProductFormProps {
  supplierId?: string
  defaultSupplierId?: string
  defaultProjectId?: string
  productId?: string  // 产品 ID（编辑模式）
  categories: Category[]
  units: Unit[]
}

export function ProductForm({ supplierId, defaultSupplierId, defaultProjectId, productId, categories, units }: ProductFormProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState("")
  const [localCategories, setLocalCategories] = useState(categories)

  const [formData, setFormData] = useState({
    sku: "",
    part_number: "",
    name: "",
    name_cn: "",
    description: "",
    description_cn: "",
    category_id: "",
    project_id: defaultProjectId || "",
    supplier_id: supplierId || defaultSupplierId || "",
    unit: units.length > 0 ? units[0].code : "pcs",
    moq: "1",
    price_with_tax: "",
    price_without_tax: "",
    tax_refund_rate: "",
    currency: "CNY",
    hs_code: "",
    packaging_info: "",
    weight: "",
    volume: "",
    status: "Active",
    notes: "",
  })

  // 添加新分类
  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      toast({
        title: "错误",
        description: "请输入分类名称",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('product_categories')
        .insert({ name: newCategoryName.trim() })
        .select()
        .single()

      if (error) throw error

      // 更新本地分类列表
      setLocalCategories([...localCategories, data])
      setFormData({ ...formData, category_id: data.id })
      setNewCategoryName("")
      setCategoryDialogOpen(false)

      toast({
        title: "成功",
        description: "分类已添加",
      })
    } catch (error: any) {
      console.error('Error adding category:', error)
      toast({
        title: "添加失败",
        description: error.message,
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


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const supabase = createClient()

      // 🔧 自动生成 SKU（如果为空）
      let generatedSku = formData.sku;
      if (!generatedSku || generatedSku.trim() === '') {
        const currentYear = new Date().getFullYear();
        
        // 查询当前年份的最大编号
        const { data: lastProducts } = await supabase
          .from('products')
          .select('sku')
          .like('sku', `PRD-${currentYear}-%`)
          .order('created_at', { ascending: false })
          .limit(1);

        let nextNumber = 1;
        if (lastProducts && lastProducts.length > 0) {
          // 匹配格式：PRD-YYYY-XXXXX
          const match = lastProducts[0].sku.match(/PRD-\d{4}-(\d+)/);
          if (match) {
            nextNumber = parseInt(match[1]) + 1;
          }
        }

        // 格式化为5位数字（前面补0）
        const paddedNumber = String(nextNumber).padStart(5, '0');
        generatedSku = `PRD-${currentYear}-${paddedNumber}`;
        console.log(`🔢 自动生成产品 SKU: ${generatedSku} (产品: ${formData.name})`);
      }

      // Prepare data for insertion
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
      }

      const { data, error } = await supabase
        .from("products")
        .insert(productData)
        .select()
        .single()

      if (error) throw error

      // 如果有项目ID，创建产品-项目关联
      if (defaultProjectId && data.id) {
        try {
          const relationRes = await fetch('/api/products-projects', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              product_id: data.id,
              project_id: defaultProjectId,
            }),
          });
          
          if (!relationRes.ok) {
            console.error('Failed to link product to project');
          }
        } catch (relationError) {
          console.error('Error linking product to project:', relationError);
          // 不抛出错误，因为产品已经创建成功
        }
      }

      toast({
        title: "Success",
        description: "Product created successfully",
      })

      // Redirect based on where we came from
      if (defaultProjectId) {
        // 如果从项目页面创建，返回项目页面
        router.push(`/projects/${defaultProjectId}?tab=products`)
      } else if (supplierId) {
        router.push(`/suppliers/${supplierId}?tab=products`)
      } else {
        router.push(`/products/${data.id}`)
      }
    } catch (error: any) {
      console.error("Error creating product:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to create product",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid gap-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sku">
                  SKU <span className="text-xs text-muted-foreground">(Leave blank to auto-generate)</span>
                </Label>
                <Input
                  id="sku"
                  name="sku"
                  value={formData.sku}
                  onChange={handleChange}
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category_id">Category</Label>
                <div className="flex gap-2">
                  <Select
                    value={formData.category_id}
                    onValueChange={(value) => handleSelectChange("category_id", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {localCategories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setCategoryDialogOpen(true)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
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
        <Card>
          <CardHeader>
            <CardTitle>Pricing & Inventory</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price_with_tax">Price (With Tax)</Label>
                <Input
                  id="price_with_tax"
                  name="price_with_tax"
                  type="text"
                  inputMode="decimal"
                  value={formData.price_with_tax}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                      handleChange(e);
                    }
                  }}
                  placeholder="0.00"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="price_without_tax">Price (Without Tax)</Label>
                <Input
                  id="price_without_tax"
                  name="price_without_tax"
                  type="text"
                  inputMode="decimal"
                  value={formData.price_without_tax}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                      handleChange(e);
                    }
                  }}
                  placeholder="0.00"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tax_refund_rate">Tax Refund Rate (%)</Label>
                <Input
                  id="tax_refund_rate"
                  name="tax_refund_rate"
                  type="text"
                  inputMode="decimal"
                  value={formData.tax_refund_rate}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                      handleChange(e);
                    }
                  }}
                  placeholder="0.00"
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
                    <SelectItem value="CNY">CNY (人民币)</SelectItem>
                    <SelectItem value="USD">USD (美元)</SelectItem>
                    <SelectItem value="EUR">EUR (欧元)</SelectItem>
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
                <Label htmlFor="moq">MOQ (Minimum Order Quantity)</Label>
                <Input
                  id="moq"
                  name="moq"
                  type="text"
                  inputMode="numeric"
                  value={formData.moq}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '' || /^[1-9]\d*$/.test(value)) {
                      handleChange(e);
                    }
                  }}
                  placeholder="1"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Shipping & Logistics */}
        <Card>
          <CardHeader>
            <CardTitle>Shipping & Logistics</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="weight">Weight (kg)</Label>
                <Input
                  id="weight"
                  name="weight"
                  type="text"
                  inputMode="decimal"
                  value={formData.weight}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                      handleChange(e);
                    }
                  }}
                  placeholder="0.000"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="volume">Volume (m³)</Label>
                <Input
                  id="volume"
                  name="volume"
                  type="text"
                  inputMode="decimal"
                  value={formData.volume}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                      handleChange(e);
                    }
                  }}
                  placeholder="0.000"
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

        {/* Additional Information */}
        <Card>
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
            disabled={loading}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Product
          </Button>
        </div>
      </div>

      {/* 添加分类对话框 */}
      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>添加产品分类</DialogTitle>
            <DialogDescription>
              创建一个新的产品分类
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="category_name">分类名称</Label>
              <Input
                id="category_name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="例如：Electronics, Textiles"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddCategory()
                  }
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCategoryDialogOpen(false)
                setNewCategoryName("")
              }}
              disabled={loading}
            >
              取消
            </Button>
            <Button onClick={handleAddCategory} disabled={loading || !newCategoryName.trim()}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              添加
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  )
}
