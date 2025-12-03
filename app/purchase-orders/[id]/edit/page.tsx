"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams, useParams } from "next/navigation"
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
import { Search, Plus, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth-provider"

interface Project {
  id: string
  name: string
  project_number: string
}

interface Supplier {
  id: string
  name: string
  address?: {
    address?: string
    city?: string
    state?: string
    postal_code?: string
    country?: string
  }
  contact?: string
}

interface ProductItem {
  id: string
  product_name: string
  sku: string
  quantity: number
  unit_cost: number
  total: number
}

export default function EditPurchaseOrderPage() {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const { toast } = useToast()
  const { user } = useAuth()

  const poId = params?.id as string
  const urlProjectId = searchParams?.get("project_id") || ""

  // 状态管理
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [projectsLoading, setProjectsLoading] = useState(true)
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string>(urlProjectId)
  
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [supplierSearchTerm, setSupplierSearchTerm] = useState("")
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null)
  
  const [orderDate, setOrderDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  )
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState<string>("")
  
  const [poNumber, setPoNumber] = useState("")
  const [taxRate, setTaxRate] = useState(10) // 默认税率 10%
  
  const [items, setItems] = useState<ProductItem[]>([])
  
  // 计算金额
  const subtotal = items.reduce((sum, item) => sum + item.total, 0)
  const taxAmount = (subtotal * taxRate) / 100
  const grandTotal = subtotal + taxAmount

  // 加载项目列表
  useEffect(() => {
    const loadProjects = async () => {
      setProjectsLoading(true)
      try {
        const { data, error } = await supabase
          .from("projects")
          .select("id, name, project_number")
          .order("name")
        
        if (error) throw error
        setProjects(data || [])
      } catch (error) {
        console.error("加载项目失败:", error)
        toast({
          title: "错误",
          description: "加载项目列表失败",
          variant: "destructive",
        })
      } finally {
        setProjectsLoading(false)
      }
    }
    loadProjects()
  }, [supabase, toast])

  // 加载供应商列表（根据搜索词）
  useEffect(() => {
    const loadSuppliers = async () => {
      if (!supplierSearchTerm || supplierSearchTerm.length < 2) {
        setSuppliers([])
        return
      }

      try {
        let query = supabase
          .from("suppliers")
          .select("id, name, address")
          .ilike("name", `%${supplierSearchTerm}%`)
          .limit(10)

        const { data, error } = await query
        if (error) throw error
        setSuppliers(data || [])
      } catch (error: any) {
        console.error("搜索供应商失败:", error)
        // 不显示错误提示，避免干扰用户体验
      }
    }

    const timer = setTimeout(loadSuppliers, 300) // 防抖
    return () => clearTimeout(timer)
  }, [supplierSearchTerm, supabase])

  // 加载现有采购订单数据
  useEffect(() => {
    if (poId) {
      loadPurchaseOrder()
    }
  }, [poId])

  const loadPurchaseOrder = async () => {
    setInitialLoading(true)
    try {
      const res = await fetch(`/api/purchase-orders/${poId}`)
      if (res.ok) {
        const data = await res.json()
        
        // 检查状态，只有草稿状态才能编辑
        if (data.status !== "Draft") {
          toast({
            title: "错误",
            description: "已发送的采购订单不能编辑",
            variant: "destructive",
          })
          router.push(`/purchase-orders/${poId}`)
          return
        }
        
        // 填充表单数据
        setPoNumber(data.po_number || "")
        setSelectedProjectId(data.project_id || "")
        setTaxRate(data.tax_rate || 10)
        setOrderDate(data.order_date ? new Date(data.order_date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0])
        setExpectedDeliveryDate(data.expected_delivery_date ? new Date(data.expected_delivery_date).toISOString().split("T")[0] : "")
        
        // 设置供应商
        if (data.supplier_id) {
          const supplier: Supplier = {
            id: data.supplier_id,
            name: data.supplier_name || "",
            address: data.supplier_address || undefined,
            contact: data.supplier_contact || undefined,
          }
          setSelectedSupplier(supplier)
          setSupplierSearchTerm(supplier.name)
        }
        
        // 设置订单明细
        if (data.purchase_order_items && data.purchase_order_items.length > 0) {
          const loadedItems: ProductItem[] = data.purchase_order_items.map((item: any) => ({
            id: item.id || Date.now().toString() + Math.random(),
            product_name: item.product_name || "",
            sku: item.sku || "",
            quantity: item.quantity || 1,
            unit_cost: parseFloat(item.unit_cost) || 0,
            total: parseFloat(item.total) || 0,
          }))
          setItems(loadedItems)
        }
      } else {
        toast({
          title: "错误",
          description: "加载采购订单失败",
          variant: "destructive",
        })
        router.push("/purchase-orders")
      }
    } catch (error) {
      console.error("加载采购订单失败:", error)
      toast({
        title: "错误",
        description: "加载采购订单失败",
        variant: "destructive",
      })
      router.push("/purchase-orders")
    } finally {
      setInitialLoading(false)
    }
  }

  // 添加产品
  const handleAddProduct = () => {
    const newItem: ProductItem = {
      id: Date.now().toString(),
      product_name: "",
      sku: "",
      quantity: 1,
      unit_cost: 0,
      total: 0,
    }
    setItems([...items, newItem])
  }

  // 删除产品
  const handleRemoveProduct = (id: string) => {
    setItems(items.filter((item) => item.id !== id))
  }

  // 更新产品信息
  const handleItemChange = (id: string, field: keyof ProductItem, value: string | number) => {
    setItems(
      items.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value }
          // 自动计算总价
          if (field === "quantity" || field === "unit_cost") {
            updated.total = updated.quantity * updated.unit_cost
          }
          return updated
        }
        return item
      })
    )
  }

  // 选择供应商
  const handleSelectSupplier = (supplier: Supplier) => {
    setSelectedSupplier(supplier)
    setSupplierSearchTerm(supplier.name)
    setSuppliers([])
  }

  // 保存草稿
  const handleSaveDraft = async () => {
    if (!selectedProjectId || !selectedSupplier) {
      toast({
        title: "错误",
        description: "请选择项目和供应商",
        variant: "destructive",
      })
      return
    }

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
      // 更新采购订单
      const res = await fetch(`/api/purchase-orders/${poId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          po_number: poNumber,
          project_id: selectedProjectId,
          supplier_id: selectedSupplier.id,
          supplier_name: selectedSupplier.name,
          supplier_address: selectedSupplier.address || null,
          supplier_contact: selectedSupplier.contact || null,
          order_date: orderDate ? new Date(orderDate).toISOString() : new Date().toISOString(),
          expected_delivery_date: expectedDeliveryDate ? new Date(expectedDeliveryDate).toISOString() : null,
          subtotal: subtotal,
          tax_rate: taxRate,
          tax_amount: taxAmount,
          grand_total: grandTotal,
          status: "Draft",
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "更新失败")
      }

      // 删除旧的订单明细
      const { error: deleteError } = await supabase
        .from("purchase_order_items")
        .delete()
        .eq("purchase_order_id", poId)

      if (deleteError) throw deleteError

      // 插入新的订单明细
      if (items.length > 0) {
        const orderItems = items.map((item, index) => ({
          purchase_order_id: poId,
          product_name: item.product_name,
          sku: item.sku,
          quantity: item.quantity,
          unit_cost: item.unit_cost,
          total: item.total,
          sort_order: index,
        }))

        const { error: itemsError } = await supabase
          .from("purchase_order_items")
          .insert(orderItems)

        if (itemsError) throw itemsError
      }

      toast({
        title: "成功",
        description: "采购订单已更新为草稿",
      })

      router.push(`/purchase-orders/${poId}`)
    } catch (error) {
      console.error("保存失败:", error)
      toast({
        title: "错误",
        description: error instanceof Error ? error.message : "更新采购订单失败",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // 保存并发送
  const handleSaveAndSend = async () => {
    if (!selectedProjectId || !selectedSupplier) {
      toast({
        title: "错误",
        description: "请选择项目和供应商",
        variant: "destructive",
      })
      return
    }

    if (items.length === 0) {
      toast({
        title: "错误",
        description: "请至少添加一个产品",
        variant: "destructive",
      })
      return
    }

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
      // 更新采购订单
      const res = await fetch(`/api/purchase-orders/${poId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          po_number: poNumber,
          project_id: selectedProjectId,
          supplier_id: selectedSupplier.id,
          supplier_name: selectedSupplier.name,
          supplier_address: selectedSupplier.address || null,
          supplier_contact: selectedSupplier.contact || null,
          order_date: orderDate ? new Date(orderDate).toISOString() : new Date().toISOString(),
          expected_delivery_date: expectedDeliveryDate ? new Date(expectedDeliveryDate).toISOString() : null,
          subtotal: subtotal,
          tax_rate: taxRate,
          tax_amount: taxAmount,
          grand_total: grandTotal,
          status: "Sent",
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "更新失败")
      }

      // 删除旧的订单明细
      const { error: deleteError } = await supabase
        .from("purchase_order_items")
        .delete()
        .eq("purchase_order_id", poId)

      if (deleteError) throw deleteError

      // 插入新的订单明细
      if (items.length > 0) {
        const orderItems = items.map((item, index) => ({
          purchase_order_id: poId,
          product_name: item.product_name,
          sku: item.sku,
          quantity: item.quantity,
          unit_cost: item.unit_cost,
          total: item.total,
          sort_order: index,
        }))

        const { error: itemsError } = await supabase
          .from("purchase_order_items")
          .insert(orderItems)

        if (itemsError) throw itemsError
      }

      toast({
        title: "成功",
        description: "采购订单已更新并发送",
      })

      router.push(`/purchase-orders/${poId}`)
    } catch (error) {
      console.error("保存失败:", error)
      toast({
        title: "错误",
        description: error instanceof Error ? error.message : "更新采购订单失败",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  if (initialLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-black tracking-tight text-foreground">
            编辑采购订单
          </h1>
        </div>

        <Card className="rounded-xl shadow-sm border border-border">
          <CardContent className="p-6 md:p-8 space-y-8">
            {/* PO 详情 */}
            <section>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* 项目选择 */}
                <div className="flex flex-col">
                  <Label className="text-sm font-medium pb-2 text-foreground">
                    选择项目 <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={selectedProjectId}
                    onValueChange={setSelectedProjectId}
                    disabled={projectsLoading}
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue
                        placeholder={
                          projectsLoading
                            ? "加载中..."
                            : projects.length === 0
                            ? "暂无项目"
                            : "请选择项目"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {projectsLoading ? (
                        <div className="py-6 text-center text-sm text-muted-foreground">
                          加载中...
                        </div>
                      ) : projects.length === 0 ? (
                        <div className="py-6 text-center text-sm text-muted-foreground">
                          暂无项目，请先创建项目
                        </div>
                      ) : (
                        projects.map((project) => (
                          <SelectItem key={project.id} value={project.id}>
                            {project.project_number} - {project.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* PO 编号 */}
                <div className="flex flex-col">
                  <Label className="text-sm font-medium pb-2 text-foreground">
                    PO 编号
                  </Label>
                  <Input
                    className="h-11 bg-muted/50"
                    value={poNumber}
                    disabled
                    placeholder="自动生成"
                  />
                </div>

                {/* 订单日期 */}
                <div className="flex flex-col">
                  <Label className="text-sm font-medium pb-2 text-foreground">
                    订单日期
                  </Label>
                  <Input
                    type="date"
                    className="h-11"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                  />
                </div>

                {/* 预计交货日期 */}
                <div className="flex flex-col">
                  <Label className="text-sm font-medium pb-2 text-foreground">
                    预计交货日期
                  </Label>
                  <Input
                    type="date"
                    className="h-11"
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                  />
                </div>
              </div>
            </section>

            <div className="border-t border-border" />

            {/* 供应商信息 */}
            <section>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col">
                  <Label className="text-sm font-medium pb-2 text-foreground">
                    选择供应商 <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                    <Input
                      className="h-11 pl-10 pr-10"
                      placeholder="搜索供应商..."
                      value={supplierSearchTerm}
                      onChange={(e) => setSupplierSearchTerm(e.target.value)}
                    />
                    {suppliers.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-60 overflow-auto">
                        {suppliers.map((supplier) => (
                          <div
                            key={supplier.id}
                            className="px-4 py-2 hover:bg-muted cursor-pointer"
                            onClick={() => handleSelectSupplier(supplier)}
                          >
                            {supplier.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col">
                  <Label className="text-sm font-medium pb-2 text-foreground">
                    供应商详情
                  </Label>
                  <Textarea
                    className="min-h-28 bg-muted/50 border-none"
                    readOnly
                    value={
                      selectedSupplier
                        ? `${selectedSupplier.name}\n${
                            selectedSupplier.address?.address || ""
                          }\n${
                            selectedSupplier.address?.city || ""
                          }${
                            selectedSupplier.address?.state
                              ? `, ${selectedSupplier.address.state}`
                              : ""
                          } ${
                            selectedSupplier.address?.postal_code || ""
                          }\n${selectedSupplier.address?.country || ""}`
                        : ""
                    }
                  />
                </div>
              </div>
            </section>

            <div className="border-t border-border" />

            {/* 产品列表 */}
            <section>
              <h3 className="text-lg font-bold text-foreground mb-4">产品</h3>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-[200px]">产品</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead className="text-center">数量</TableHead>
                      <TableHead className="text-right">单价</TableHead>
                      <TableHead className="text-right">总计</TableHead>
                      <TableHead className="w-[60px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                          暂无产品，请点击下方按钮添加
                        </TableCell>
                      </TableRow>
                    ) : (
                      items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <Input
                              className="border-0 bg-transparent focus-visible:ring-0 p-1 h-auto"
                              value={item.product_name}
                              onChange={(e) =>
                                handleItemChange(item.id, "product_name", e.target.value)
                              }
                              placeholder="产品名称"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              className="w-24 border-0 bg-transparent focus-visible:ring-0 p-1 h-auto"
                              value={item.sku}
                              onChange={(e) =>
                                handleItemChange(item.id, "sku", e.target.value)
                              }
                              placeholder="SKU"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="text"
                              inputMode="numeric"
                              className="w-16 text-center border-0 bg-transparent focus-visible:ring-0 p-1 h-auto"
                              value={item.quantity}
                              onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^[1-9]\d*$/.test(value)) {
                                  handleItemChange(item.id, "quantity", value);
                                }
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="text"
                              inputMode="decimal"
                              className="w-24 text-right border-0 bg-transparent focus-visible:ring-0 p-1 h-auto"
                              value={item.unit_cost}
                              onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                  handleItemChange(item.id, "unit_cost", value);
                                }
                              }}
                              onBlur={(e) => {
                                const num = parseFloat(e.target.value) || 0;
                                handleItemChange(item.id, "unit_cost", num.toFixed(2));
                              }}
                              placeholder="0.00"
                            />
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            ¥{item.total.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="text-center">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                              onClick={() => handleRemoveProduct(item.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              <Button
                variant="ghost"
                className="mt-4 text-primary hover:text-primary hover:bg-primary/10"
                onClick={handleAddProduct}
              >
                <Plus className="mr-2 h-4 w-4" />
                添加产品
              </Button>
            </section>

            {/* 金额汇总 */}
            <div className="flex flex-col items-end gap-4 mt-8">
              <div className="w-full max-w-xs space-y-2">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>小计</span>
                  <span className="text-foreground font-medium">
                    ¥{subtotal.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>税费 ({taxRate}%)</span>
                  <span className="text-foreground font-medium">
                    ¥{taxAmount.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="border-t border-border my-2" />
                <div className="flex justify-between text-base text-foreground font-bold">
                  <span>总计</span>
                  <span>
                    ¥{grandTotal.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 操作按钮 */}
        <div className="flex justify-end gap-3 mt-8">
          <Button
            variant="outline"
            onClick={() => router.back()}
            disabled={loading}
          >
            取消
          </Button>
          <Button
            variant="secondary"
            onClick={handleSaveDraft}
            disabled={loading}
          >
            保存为草稿
          </Button>
          <Button
            onClick={handleSaveAndSend}
            disabled={loading}
          >
            {loading ? "保存中..." : "保存并发送 PO"}
          </Button>
        </div>
      </div>
    </MainLayout>
  )
}

