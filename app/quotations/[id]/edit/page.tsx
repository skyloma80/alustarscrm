"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ArrowLeft, Plus, Trash2, FileText } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth-provider"
import { ProductSelectDialog, type Product, type ProductSelectItem } from "@/components/product/product-select-dialog"
import { TermsSelectDialog } from "@/components/quotation/terms-select-dialog"

interface ProductItem {
  id: string
  product_name: string
  sku: string
  quantity: number
  unit_price: number
  total: number
}

export default function EditQuotationPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const { toast } = useToast()
  const { user } = useAuth()

  const [loading, setLoading] = useState(false)
  const [quotationNumber, setQuotationNumber] = useState("")
  const [projectId, setProjectId] = useState("")
  const [customerId, setCustomerId] = useState("")
  const [customerName, setCustomerName] = useState("")
  const [validUntil, setValidUntil] = useState<string>("")
  const [items, setItems] = useState<ProductItem[]>([])
  const [notes, setNotes] = useState("")
  const [terms, setTerms] = useState("")
  const [productDialogOpen, setProductDialogOpen] = useState(false)
  const [termsDialogOpen, setTermsDialogOpen] = useState(false)

  const subtotal = items.reduce((sum, item) => sum + item.total, 0)
  const grandTotal = subtotal

  useEffect(() => {
    if (params?.id) {
      loadQuotation()
    }
  }, [params?.id])

  const loadQuotation = async () => {
    setLoading(true)
    try {
      const { data: quotation, error: quotationError } = await supabase
        .from("quotations")
        .select("*")
        .eq("id", params?.id as string)
        .single()

      if (quotationError) throw quotationError

      const { data: itemsData, error: itemsError } = await supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", params?.id as string)
        .order("sort_order")

      if (itemsError) throw itemsError

      setQuotationNumber(quotation.quotation_number)
      setProjectId(quotation.project_id)
      setCustomerId(quotation.customer_id)
      setCustomerName(quotation.customer_name)
      setValidUntil(quotation.expired_at ? new Date(quotation.expired_at).toISOString().split("T")[0] : "")
      setNotes(quotation.notes || "")
      setTerms(quotation.terms_and_conditions || "")

      const loadedItems = itemsData.map((item) => ({
        id: item.id,
        product_name: item.product_name,
        sku: item.description || "",
        quantity: item.quantity,
        unit_price: item.unit_price,
        total: item.total_price,
      }))
      setItems(loadedItems)
    } catch (error) {
      console.error("Error loading quotation:", error)
      toast({
        title: "加载失败",
        description: "无法加载报价单信息",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSelectProducts = (selectedProducts: ProductSelectItem[]) => {
    const newItems: ProductItem[] = selectedProducts.map(product => ({
      id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
      product_name: product.product_name,
      sku: product.sku,
      quantity: product.quantity || 1,
      unit_price: (product as any).price_with_tax || (product as any).price_without_tax || 0,
      total: (product.quantity || 1) * ((product as any).price_with_tax || (product as any).price_without_tax || 0),
    }))
    setItems([...items, ...newItems])
  }

  const handleRemoveProduct = (id: string) => {
    setItems(items.filter((item) => item.id !== id))
  }

  const handleItemChange = (id: string, field: keyof ProductItem, value: string | number) => {
    setItems(
      items.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value }
          if (field === "quantity" || field === "unit_price") {
            updated.total = Number(updated.quantity) * Number(updated.unit_price)
          }
          return updated
        }
        return item
      })
    )
  }

  const handleSelectTerms = (selectedTerms: string) => {
    setTerms(selectedTerms)
  }

  const handleSave = async () => {
    if (!user) {
      toast({
        title: "错误",
        description: "请先登录",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      // Update quotation
      const { error: quotationError } = await supabase
        .from("quotations")
        .update({
          total_amount: subtotal,
          final_amount: grandTotal,
          notes: notes,
          terms_and_conditions: terms,
          expired_at: validUntil ? new Date(validUntil).toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", params?.id as string)

      if (quotationError) throw quotationError

      // Delete old items
      const { error: deleteError } = await supabase
        .from("quotation_items")
        .delete()
        .eq("quotation_id", params?.id as string)

      if (deleteError) throw deleteError

      // Insert new items
      if (items.length > 0) {
        const quotationItems = items.map((item, index) => ({
          quotation_id: params?.id as string,
          product_name: item.product_name,
          description: item.sku,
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
        title: "保存成功",
        description: "报价单已更新",
      })

      router.push(`/quotations/${params?.id}`)
    } catch (error: any) {
      console.error("Error saving quotation:", error)
      const errorMessage = error?.message || error?.error_description || error?.hint || "保存失败"
      toast({
        title: "保存失败",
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
            <Button
              variant="ghost"
              onClick={() => router.back()}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              返回
            </Button>
            <h1 className="text-3xl font-black tracking-tight text-foreground">
              编辑报价单 #{quotationNumber}
            </h1>
          </div>

          <Card className="rounded-xl shadow-sm border border-border">
            <CardContent className="p-6 md:p-8 space-y-8">
              {/* Customer Info Display */}
              <section>
                <h3 className="text-lg font-semibold mb-4 text-foreground">客户信息</h3>
                <div className="p-4 bg-muted/20 rounded-md">
                  <p className="font-medium">{customerName}</p>
                </div>
              </section>

              {/* Items */}
              <section>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-foreground">报价明细</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setProductDialogOpen(true)}
                    disabled={loading}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    添加产品
                  </Button>
                </div>

                <div className="border rounded-md">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[40%]">产品名称</TableHead>
                        <TableHead className="w-[15%]">SKU</TableHead>
                        <TableHead className="w-[10%] text-right">数量</TableHead>
                        <TableHead className="w-[15%] text-right">单价</TableHead>
                        <TableHead className="w-[15%] text-right">总计</TableHead>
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
                                placeholder="产品名称"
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
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) =>
                                  handleItemChange(item.id, "quantity", parseInt(e.target.value) || 0)
                                }
                                className="border-0 focus-visible:ring-1 text-right"
                                disabled={loading}
                              />
                            </TableCell>
                            <TableCell>
                              <div className="relative">
                                <span className="absolute left-3 top-2 text-muted-foreground">$</span>
                                <Input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={item.unit_price}
                                  onChange={(e) =>
                                    handleItemChange(item.id, "unit_price", parseFloat(e.target.value) || 0)
                                  }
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
                            暂无产品。点击"添加产品"开始。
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
                    <span className="text-muted-foreground">小计：</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="border-t pt-2 mt-2">
                    <div className="flex justify-between font-semibold">
                      <span>总计：</span>
                      <span>${grandTotal.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Notes & Terms */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="notes" className="text-sm font-medium">
                    内部备注
                  </Label>
                  <Textarea
                    id="notes"
                    placeholder="内部备注..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    disabled={loading}
                    className="min-h-[100px]"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="terms" className="text-sm font-medium">
                      条款与条件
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
                    placeholder="付款条件、交货条款等..."
                    value={terms}
                    onChange={(e) => setTerms(e.target.value)}
                    disabled={loading}
                    className="min-h-[100px]"
                  />
                </div>
              </section>

              {/* Validity */}
              <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex flex-col">
                  <Label className="text-sm font-medium pb-2">
                    有效期至
                  </Label>
                  <Input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </section>

              {/* Actions */}
              <section className="flex justify-end space-x-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={loading}
                >
                  取消
                </Button>
                <Button
                  type="button"
                  onClick={handleSave}
                  disabled={loading || items.length === 0}
                >
                  {loading ? "保存中..." : "保存修改"}
                </Button>
              </section>
            </CardContent>
          </Card>
        </div>
      </MainLayout>

      {/* Product Selection Dialog */}
      <ProductSelectDialog
        open={productDialogOpen}
        onOpenChange={setProductDialogOpen}
        onSelectProducts={handleSelectProducts}
        projectId={projectId}
        excludeItems={items}
        title="选择报价产品"
        description="从产品库中选择要添加到报价单的产品。"
        showChinese={true}
        transformProduct={(product: Product) => ({
          product_id: product.id,
          product_name: product.name_cn || product.name,
          sku: product.sku,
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
