"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ArrowLeft, Save, Calendar as CalendarIcon, Plus, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface OrderItem {
  id: string
  product_id?: string
  product_name: string
  product_name_cn?: string
  description?: string
  sku?: string
  part_number?: string
  quantity: number
  unit: string
  unit_price: number
  currency: string
  subtotal: number
}

function NewOrderPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [customers, setCustomers] = useState<any[]>([])
  const [projects, setProjects] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])

  // Form fields
  const [customerId, setCustomerId] = useState("")
  const [projectId, setProjectId] = useState("")
  const [orderDate, setOrderDate] = useState<Date>(new Date())
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState<Date>()
  const [currency, setCurrency] = useState("CNY")
  const [incoterm, setIncoterm] = useState("FOB")
  const [portOfLoading, setPortOfLoading] = useState("")
  const [portOfDestination, setPortOfDestination] = useState("")
  const [shippingMethod, setShippingMethod] = useState("")
  const [paymentTerm, setPaymentTerm] = useState("T/T")
  const [notes, setNotes] = useState("")
  const [items, setItems] = useState<OrderItem[]>([])

  useEffect(() => {
    loadCustomers()
    loadProducts()
  }, [])

  useEffect(() => {
    if (customerId) {
      loadProjects(customerId)
    } else {
      setProjects([])
      setProjectId("")
    }
  }, [customerId])

  const loadCustomers = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('id, name, short_name')
        .eq('is_active', true)
        .order('name')

      if (error) throw error
      setCustomers(data || [])
    } catch (error) {
      console.error('Error loading customers:', error)
    }
  }

  const loadProjects = async (customerId: string) => {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('id, name, project_number')
        .eq('customer_id', customerId)
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (error) throw error
      setProjects(data || [])
    } catch (error) {
      console.error('Error loading projects:', error)
    }
  }

  const loadProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, name_cn, sku, part_number, description')
        .eq('is_active', true)
        .order('name')

      if (error) throw error
      setProducts(data || [])
    } catch (error) {
      console.error('Error loading products:', error)
    }
  }

  const addItem = () => {
    const newItem: OrderItem = {
      id: `temp-${Date.now()}`,
      product_name: "",
      quantity: 1,
      unit: "pcs",
      unit_price: 0,
      currency: currency,
      subtotal: 0,
    }
    setItems([...items, newItem])
  }

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id))
  }

  const updateItem = (id: string, field: keyof OrderItem, value: any) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value }
        // 自动计算小计
        if (field === 'quantity' || field === 'unit_price') {
          updated.subtotal = updated.quantity * updated.unit_price
        }
        return updated
      }
      return item
    }))
  }

  const selectProduct = (itemId: string, productId: string) => {
    const product = products.find(p => p.id === productId)
    if (!product) return

    updateItem(itemId, 'product_id', productId)
    updateItem(itemId, 'product_name', product.name)
    updateItem(itemId, 'product_name_cn', product.name_cn)
    updateItem(itemId, 'sku', product.sku)
    updateItem(itemId, 'part_number', product.part_number)
    updateItem(itemId, 'description', product.description)
  }

  const calculateTotal = () => {
    return items.reduce((sum, item) => sum + item.subtotal, 0)
  }

  const handleSave = async () => {
    try {
      // 验证
      if (!customerId) {
        toast({
          title: "请选择客户",
          variant: "destructive",
        })
        return
      }

      if (!projectId) {
        toast({
          title: "请选择项目",
          variant: "destructive",
        })
        return
      }

      if (items.length === 0) {
        toast({
          title: "请添加至少一个产品",
          variant: "destructive",
        })
        return
      }

      // 验证产品名称
      const invalidItems = items.filter(item => !item.product_name.trim())
      if (invalidItems.length > 0) {
        toast({
          title: "请填写所有产品名称",
          variant: "destructive",
        })
        return
      }

      setSaving(true)

      const customer = customers.find(c => c.id === customerId)
      const totalAmount = calculateTotal()

      const orderData = {
        customer_id: customerId,
        customer_name: customer?.name || "",
        project_id: projectId,
        order_date: orderDate.toISOString(),
        expected_delivery_date: expectedDeliveryDate?.toISOString(),
        currency,
        incoterm,
        port_of_loading: portOfLoading,
        port_of_destination: portOfDestination,
        shipping_method: shippingMethod,
        payment_term: paymentTerm,
        notes,
        total_amount: totalAmount,
        items: items.map(item => ({
          product_id: item.product_id,
          product_name: item.product_name,
          product_name_cn: item.product_name_cn,
          description: item.description,
          sku: item.sku,
          part_number: item.part_number,
          quantity: item.quantity,
          unit: item.unit,
          unit_price: item.unit_price,
          currency: item.currency,
          subtotal: item.subtotal,
        })),
      }

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData),
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: "创建成功",
          description: `订单 ${data.order.order_number} 已创建`,
        })
        router.push(`/orders/${data.order.id}`)
      } else {
        toast({
          title: "创建失败",
          description: data.error || "无法创建订单",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error creating order:", error)
      toast({
        title: "创建失败",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const totalAmount = calculateTotal()

  return (
    <MainLayout>
      <div className="container mx-auto py-6 space-y-6 max-w-5xl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">创建销售订单</h1>
              <p className="text-muted-foreground mt-1">手动创建新订单</p>
            </div>
          </div>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "创建中..." : "创建订单"}
          </Button>
        </div>

        {/* Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle>基本信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>客户 *</Label>
                <Select value={customerId} onValueChange={setCustomerId}>
                  <SelectTrigger>
                    <SelectValue placeholder="选择客户" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((customer) => (
                      <SelectItem key={customer.id} value={customer.id}>
                        {customer.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>项目 *</Label>
                <Select 
                  value={projectId} 
                  onValueChange={setProjectId}
                  disabled={!customerId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={customerId ? "选择项目" : "请先选择客户"} />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>订单日期 *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !orderDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {orderDate ? format(orderDate, "yyyy-MM-dd") : <span>选择日期</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={orderDate}
                      onSelect={(date) => date && setOrderDate(date)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>预计交货日期</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !expectedDeliveryDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {expectedDeliveryDate ? (
                        format(expectedDeliveryDate, "yyyy-MM-dd")
                      ) : (
                        <span>选择日期</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={expectedDeliveryDate}
                      onSelect={setExpectedDeliveryDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>币种</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CNY">CNY - 人民币</SelectItem>
                    <SelectItem value="USD">USD - 美元</SelectItem>
                    <SelectItem value="EUR">EUR - 欧元</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Trade Terms */}
        <Card>
          <CardHeader>
            <CardTitle>贸易条款</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Incoterm</Label>
                <Input
                  value={incoterm}
                  onChange={(e) => setIncoterm(e.target.value)}
                  placeholder="FOB, CIF, EXW..."
                />
              </div>

              <div className="space-y-2">
                <Label>付款条款</Label>
                <Input
                  value={paymentTerm}
                  onChange={(e) => setPaymentTerm(e.target.value)}
                  placeholder="T/T, L/C..."
                />
              </div>

              <div className="space-y-2">
                <Label>装货港</Label>
                <Input
                  value={portOfLoading}
                  onChange={(e) => setPortOfLoading(e.target.value)}
                  placeholder="Shanghai, Ningbo..."
                />
              </div>

              <div className="space-y-2">
                <Label>目的港</Label>
                <Input
                  value={portOfDestination}
                  onChange={(e) => setPortOfDestination(e.target.value)}
                  placeholder="Hamburg, Rotterdam..."
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label>运输方式</Label>
                <Input
                  value={shippingMethod}
                  onChange={(e) => setShippingMethod(e.target.value)}
                  placeholder="海运, 空运, 快递..."
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Product Items */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>产品明细</CardTitle>
              <Button size="sm" onClick={addItem}>
                <Plus className="mr-2 h-4 w-4" />
                添加产品
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {items.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>暂无产品，点击"添加产品"开始</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[250px]">产品</TableHead>
                        <TableHead className="w-[100px]">数量</TableHead>
                        <TableHead className="w-[80px]">单位</TableHead>
                        <TableHead className="w-[120px]">单价</TableHead>
                        <TableHead className="w-[120px]">小计</TableHead>
                        <TableHead className="w-[60px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <Select
                              value={item.product_id || ""}
                              onValueChange={(value) => selectProduct(item.id, value)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="选择产品或手动输入" />
                              </SelectTrigger>
                              <SelectContent>
                                {products.map((product) => (
                                  <SelectItem key={product.id} value={product.id}>
                                    {product.name} {product.sku && `(${product.sku})`}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {!item.product_id && (
                              <Input
                                value={item.product_name}
                                onChange={(e) => updateItem(item.id, 'product_name', e.target.value)}
                                placeholder="或手动输入产品名称"
                                className="mt-2"
                              />
                            )}
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              value={item.quantity}
                              onChange={(e) => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                              min="0"
                              step="0.01"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              value={item.unit}
                              onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              value={item.unit_price}
                              onChange={(e) => updateItem(item.id, 'unit_price', parseFloat(e.target.value) || 0)}
                              min="0"
                              step="0.01"
                            />
                          </TableCell>
                          <TableCell className="font-medium">
                            {item.subtotal.toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removeItem(item.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <div className="flex justify-end">
                  <div className="text-right space-y-1">
                    <p className="text-lg font-bold">
                      总计: {currency} {totalAmount.toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notes */}
        <Card>
          <CardHeader>
            <CardTitle>备注</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="添加订单备注..."
              rows={4}
            />
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-4">
          <Button variant="outline" onClick={() => router.back()}>
            取消
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "创建中..." : "创建订单"}
          </Button>
        </div>
      </div>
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
