"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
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
import { Factory, Plus, Trash2, FolderKanban, FileText } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth-provider"
import { SupplierSingleSelectDialog, type Supplier } from "@/components/purchase-order/supplier-single-select-dialog"
import { ProductSelectDialog, type Product, type ProductSelectItem } from "@/components/product/product-select-dialog"
import { ProjectSelectDialog, type Project as ProjectType } from "@/components/project/project-select-dialog"
import { TermsSelectDialog } from "@/components/quotation/terms-select-dialog"
import { OrderSelectDialog, type Order } from "@/components/purchase-order/order-select-dialog"

interface ProductItem {
  id: string
  product_name: string
  sku: string
  quantity: number
  unit_cost: number
  total: number
}

// 内部组件，包含所有使用 useSearchParams 的逻辑
function NewPurchaseOrderContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const { toast } = useToast()
  const { user } = useAuth()

  // URL 参数中的项目 ID
  const urlProjectId = searchParams?.get("project_id") || ""

  // 状态管理
  const [loading, setLoading] = useState(false)
  const [selectedProjectId, setSelectedProjectId] = useState<string>(urlProjectId)
  const [selectedProject, setSelectedProject] = useState<ProjectType | null>(null)
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  
  const [projectDialogOpen, setProjectDialogOpen] = useState(false)
  const [supplierDialogOpen, setSupplierDialogOpen] = useState(false)
  const [productDialogOpen, setProductDialogOpen] = useState(false)
  const [termsDialogOpen, setTermsDialogOpen] = useState(false)
  const [orderDialogOpen, setOrderDialogOpen] = useState(false)
  
  const [orderDate, setOrderDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  )
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState<string>("")
  
  const [poNumber, setPoNumber] = useState("")
  const [taxRate, setTaxRate] = useState(10) // 默认税率 10%
  
  const [items, setItems] = useState<ProductItem[]>([])
  const [notes, setNotes] = useState("")
  const [terms, setTerms] = useState("")
  
  // 计算金额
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
            project_number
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

  // 生成 PO 编号
  useEffect(() => {
    const generatePONumber = async () => {
      try {
        const year = new Date().getFullYear()
        const { count } = await supabase
          .from("purchase_orders")
          .select("*", { count: "exact", head: true })
          .ilike("po_number", `PO-${year}-%`)
        
        const nextNumber = ((count || 0) + 1).toString().padStart(5, "0")
        setPoNumber(`PO-${year}-${nextNumber}`)
      } catch (error) {
        console.error("生成 PO 编号失败:", error)
        setPoNumber("")
      }
    }
    generatePONumber()
  }, [supabase])

  // Open product selection dialog
  const handleAddProduct = () => {
    setProductDialogOpen(true)
  }

  // Handle product selection from dialog
  const handleSelectProducts = async (selectedProducts: ProductSelectItem[]) => {
    console.log('🔍 开始处理产品选择:', selectedProducts);
    console.log('📦 已选供应商:', selectedSupplier);
    
    // 如果已选择供应商，尝试从RFQ报价中获取价格
    let quotationPrices: Record<string, number> = {};
    let findPriceFunc: ((sku: string, productName: string, partNumber?: string) => { price: number, source: string } | null) | null = null;
    
    if (selectedSupplier?.id) {
      try {
        console.log('🔎 查询供应商报价, supplier_id:', selectedSupplier.id);
        
        // 查询该供应商的最新报价
        const { data: quotations, error } = await supabase
          .from('rfq_suppliers')
          .select('quotation, replied_at')
          .eq('supplier_id', selectedSupplier.id)
          .eq('reply_status', 'replied')
          .not('quotation', 'is', null)
          .order('replied_at', { ascending: false })
          .limit(10);
        
        console.log('📋 查询结果:', { quotations, error });
        
        if (quotations && quotations.length > 0) {
          console.log(`✅ 找到 ${quotations.length} 条报价记录`);
          
          // 从所有报价中提取产品价格（按SKU匹配）
          const priceMap: Record<string, { price: number, source: string }> = {};
          
          for (const record of quotations) {
            const quotation = record.quotation as any;
            console.log('📄 处理报价记录:', quotation);
            
            if (quotation?.items && Array.isArray(quotation.items)) {
              console.log(`  包含 ${quotation.items.length} 个产品`);
              
              for (const item of quotation.items) {
                const sku = item.sku || item.product_sku;
                const partNumber = item.part_number || item.partNumber;
                const unitPrice = item.unit_price;
                
                console.log('  📦 产品:', { sku, part_number: partNumber, product_name: item.product_name, unit_price: unitPrice });
                
                // 保存价格：支持SKU或Part Number
                if (unitPrice) {
                  if (sku) {
                    priceMap[`sku:${sku}`] = { price: unitPrice, source: `SKU:${sku}` };
                    console.log(`    ✅ 按SKU保存: ${sku} = ${unitPrice}`);
                  }
                  if (partNumber) {
                    priceMap[`pn:${partNumber}`] = { price: unitPrice, source: `Part#:${partNumber}` };
                    console.log(`    ✅ 按Part Number保存: ${partNumber} = ${unitPrice}`);
                  }
                  if (!sku && !partNumber) {
                    console.log(`    ⚠️ 跳过：缺少SKU和Part Number`);
                  }
                } else {
                  console.log(`    ⚠️ 跳过：缺少单价`);
                }
              }
            }
          }
          
          // 构建智能匹配查询函数：支持SKU和Part Number
          findPriceFunc = (sku: string, productName: string, partNumber?: string) => {
            // 1. 优先按SKU匹配
            if (sku && priceMap[`sku:${sku}`]) {
              console.log(`  🎯 SKU匹配成功: ${sku} = ${priceMap[`sku:${sku}`].price}`);
              return priceMap[`sku:${sku}`];
            }
            
            // 2. 其次按Part Number匹配
            if (partNumber && priceMap[`pn:${partNumber}`]) {
              console.log(`  🎯 Part Number匹配成功: ${partNumber} = ${priceMap[`pn:${partNumber}`].price}`);
              return priceMap[`pn:${partNumber}`];
            }
            
            console.log(`  ❌ 未找到报价: SKU=${sku}, Part#=${partNumber}`);
            return null;
          };
          
          console.log('💰 汇总的报价数据:', Object.keys(priceMap).length, '条SKU');
        } else {
          console.log('⚠️ 未找到该供应商的报价记录');
        }
      } catch (error) {
        console.error('❌ 查询报价出错:', error);
      }
    } else {
      console.log('⚠️ 未选择供应商，跳过报价查询');
    }
    
    let quotedCount = 0;
    
    const newItems: ProductItem[] = selectedProducts.map(product => {
      // 优先使用RFQ报价，其次使用产品表价格
      let quotationPrice = 0;
      let priceSource = '';
      let usedQuotation = false;
      
      if (findPriceFunc) {
        const partNumber = (product as any).part_number;
        const result = findPriceFunc(product.sku, product.product_name, partNumber);
        if (result) {
          quotationPrice = result.price;
          priceSource = result.source;
          usedQuotation = true;
          quotedCount++;
        }
      }
      
      const defaultPrice = (product as any).price_without_tax || (product as any).price_with_tax || 0;
      const unit_cost = quotationPrice || defaultPrice;
      
      const partNumber = (product as any).part_number;
      console.log(`💵 产品 ${product.product_name} (SKU:${product.sku}, Part#:${partNumber}):`, {
        quotationPrice,
        priceSource,
        defaultPrice,
        unit_cost,
        usedQuotation
      });
      
      return {
        id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
        product_name: product.product_name,
        sku: product.sku,
        quantity: product.quantity || 1,
        unit_cost: unit_cost,
        total: (product.quantity || 1) * unit_cost,
      };
    });
    
    console.log('📦 最终产品列表:', newItems);
    setItems([...items, ...newItems]);
    
    // 如果有从报价获取的价格，显示提示
    if (quotedCount > 0) {
      console.log(`✅ 成功应用 ${quotedCount} 个产品的报价`);
      toast({
        title: "已应用供应商报价",
        description: `${quotedCount} 个产品使用了该供应商在RFQ中的最新报价`,
      });
    }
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
            updated.total = Number(updated.quantity) * Number(updated.unit_cost)
          }
          return updated
        }
        return item
      })
    )
  }

  // Handle supplier selection from dialog
  const handleSelectSupplier = (supplier: Supplier) => {
    setSelectedSupplier(supplier)
    setSupplierDialogOpen(false)
  }

  // Handle project selection from dialog
  const handleSelectProject = (project: ProjectType) => {
    setSelectedProject(project)
    setSelectedProjectId(project.id)
    setProjectDialogOpen(false)
  }

  // Handle terms selection from dialog
  const handleSelectTerms = (selectedTerms: string) => {
    setTerms(selectedTerms)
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
      const supplierAddressObj = {
        address: selectedSupplier.address || '',
        city: selectedSupplier.city || '',
        country: selectedSupplier.country || '',
      };

      const { data, error } = await supabase
        .from("purchase_orders")
        .insert({
          po_number: poNumber,
          project_id: selectedProjectId,
          supplier_id: selectedSupplier.id,
          supplier_name: selectedSupplier.name,
          supplier_address: supplierAddressObj,
          order_date: orderDate ? new Date(orderDate).toISOString() : new Date().toISOString(),
          expected_delivery_date: expectedDeliveryDate ? new Date(expectedDeliveryDate).toISOString() : null,
          subtotal: subtotal,
          tax_rate: taxRate,
          tax_amount: taxAmount,
          grand_total: grandTotal,
          status: "Draft",
          created_by: user.id,
          sales_order_id: selectedOrder?.id || null,
          notes: notes,
          terms_and_conditions: terms,
        })
        .select()
        .single()

      if (error) throw error

      // 插入订单明细
      if (items.length > 0 && data) {
        const orderItems = items.map((item, index) => ({
          purchase_order_id: data.id,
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
        description: "采购订单已保存为草稿",
      })

      router.push(`/purchase-orders`)
    } catch (error) {
      console.error("保存失败:", error)
      toast({
        title: "错误",
        description: error instanceof Error ? error.message : "保存采购订单失败",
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
      const supplierAddressObj = {
        address: selectedSupplier.address || '',
        city: selectedSupplier.city || '',
        country: selectedSupplier.country || '',
      };

      const { data, error } = await supabase
        .from("purchase_orders")
        .insert({
          po_number: poNumber,
          project_id: selectedProjectId,
          supplier_id: selectedSupplier.id,
          supplier_name: selectedSupplier.name,
          supplier_address: supplierAddressObj,
          order_date: orderDate ? new Date(orderDate).toISOString() : new Date().toISOString(),
          expected_delivery_date: expectedDeliveryDate ? new Date(expectedDeliveryDate).toISOString() : null,
          subtotal: subtotal,
          tax_rate: taxRate,
          tax_amount: taxAmount,
          grand_total: grandTotal,
          status: "Sent",
          created_by: user.id,
          sales_order_id: selectedOrder?.id || null,
          notes: notes,
          terms_and_conditions: terms,
        })
        .select()
        .single()

      if (error) throw error

      // 插入订单明细
      if (items.length > 0 && data) {
        const orderItems = items.map((item, index) => ({
          purchase_order_id: data.id,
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
        description: "采购订单已保存并发送",
      })

      router.push(`/purchase-orders/${data.id}`)
    } catch (error) {
      console.error("保存失败:", error)
      toast({
        title: "错误",
        description: error instanceof Error ? error.message : "保存采购订单失败",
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
              创建采购订单
            </h1>
          </div>

          <Card className="rounded-xl shadow-sm border border-border">
            <CardContent className="p-6 md:p-8 space-y-8">
              {/* PO Details */}
              <section>
                <div className="space-y-6">
                  {/* Project Selection - 单独一行 */}
                  <div className="flex flex-col">
                    <Label className="text-sm font-medium pb-2 text-foreground">
                      项目 {urlProjectId && <span className="text-xs text-blue-600 dark:text-blue-400">(已自动加载)</span>}
                    </Label>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setProjectDialogOpen(true)}
                      disabled={loading || !!urlProjectId}
                      className="w-full justify-start"
                    >
                      <FolderKanban className="mr-2 h-4 w-4" />
                      {selectedProject ? selectedProject.name : "选择项目（可选）"}
                    </Button>
                  </div>

                  {/* PO Number, Order Date, Expected Delivery Date - 同一行 */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* PO Number */}
                    <div className="flex flex-col">
                      <Label className="text-sm font-medium pb-2 text-foreground">
                        PO 编号
                      </Label>
                      <Input
                        type="text"
                        value={poNumber}
                        readOnly
                        className="bg-muted/50"
                      />
                    </div>

                    {/* Order Date */}
                    <div className="flex flex-col">
                      <Label className="text-sm font-medium pb-2 text-foreground">
                        订单日期
                      </Label>
                      <Input
                        type="date"
                        value={orderDate}
                        onChange={(e) => setOrderDate(e.target.value)}
                        disabled={loading}
                      />
                    </div>

                    {/* Expected Delivery Date */}
                    <div className="flex flex-col">
                      <Label className="text-sm font-medium pb-2 text-foreground">
                        预计交货日期
                      </Label>
                      <Input
                        type="date"
                        value={expectedDeliveryDate}
                        onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                        min={orderDate}
                        disabled={loading}
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* Supplier Information */}
              <section>
                <div className="space-y-4">
                  <div className="flex flex-col">
                    <Label className="text-sm font-medium pb-2 text-foreground">
                      供应商 <span className="text-destructive">*</span>
                    </Label>
                    
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSupplierDialogOpen(true)}
                      disabled={loading}
                      className="w-full justify-start"
                    >
                      <Factory className="mr-2 h-4 w-4" />
                      {selectedSupplier ? selectedSupplier.name : "选择供应商"}
                    </Button>
                  </div>

                  {selectedSupplier && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/20 rounded-md">
                      <div>
                        <h4 className="font-medium">{selectedSupplier.name}</h4>
                        {selectedSupplier.email && (
                          <p className="text-sm">邮箱: {selectedSupplier.email}</p>
                        )}
                        {selectedSupplier.phone && (
                          <p className="text-sm">电话: {selectedSupplier.phone}</p>
                        )}
                      </div>
                      {(selectedSupplier.address || selectedSupplier.city || selectedSupplier.country) && (
                        <div className="text-sm">
                          <div className="text-muted-foreground">地址</div>
                          <div>
                            {[selectedSupplier.address, selectedSupplier.city, selectedSupplier.country]
                              .filter(Boolean)
                              .join(', ')}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </section>

              {/* Sales Order (Optional) */}
              <section>
                <div className="space-y-4">
                  <div className="flex flex-col">
                    <Label className="text-sm font-medium pb-2 text-foreground">
                      关联销售订单 <span className="text-muted-foreground">(可选)</span>
                    </Label>
                    <p className="text-xs text-muted-foreground mb-2">
                      💡 提示：可以先保存为草稿，稍后在采购订单详情页或销售订单的采购管理Tab中关联
                    </p>
                    
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setOrderDialogOpen(true)}
                      disabled={loading || !selectedProjectId}
                      className="w-full justify-start"
                    >
                      <FileText className="mr-2 h-4 w-4" />
                      {selectedOrder ? selectedOrder.order_number : "选择销售订单"}
                    </Button>
                    {!selectedProjectId && (
                      <p className="text-xs text-muted-foreground mt-1">
                        请先选择项目
                      </p>
                    )}
                  </div>

                  {selectedOrder && (
                    <div className="p-4 bg-muted/20 rounded-md">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium">{selectedOrder.order_number}</h4>
                          <p className="text-sm text-muted-foreground">
                            金额: {selectedOrder.currency} {selectedOrder.total_amount.toFixed(2)}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedOrder(null)}
                        >
                          取消关联
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Items */}
              <section>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-foreground">
                    产品明细
                  </h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddProduct}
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
                        <TableHead className="w-[40%]">产品</TableHead>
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
                                  ¥
                                </span>
                                <Input
                                  type="text"
                                  inputMode="decimal"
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
                                  className="pl-6 border-0 focus-visible:ring-1 text-right"
                                  disabled={loading}
                                />
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              ¥{item.total.toFixed(2)}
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
                            暂无产品。点击"添加产品"开始添加。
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
                    <span className="text-muted-foreground">小计:</span>
                    <span>¥{subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <div className="flex items-center">
                      <span className="text-muted-foreground">税率:</span>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={taxRate}
                        onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                        className="w-20 h-8 mx-2 px-2 py-1 text-right"
                        disabled={loading}
                      />
                      <span>%</span>
                    </div>
                    <span>¥{taxAmount.toFixed(2)}</span>
                  </div>
                  <div className="border-t pt-2 mt-2">
                    <div className="flex justify-between font-semibold">
                      <span>总计:</span>
                      <span>¥{grandTotal.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Notes & Terms */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="notes" className="text-sm font-medium">
                    备注（内部）
                  </Label>
                  <Textarea
                    id="notes"
                    placeholder="关于此采购订单的内部备注..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    disabled={loading}
                    className="min-h-[100px]"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="terms" className="text-sm font-medium">
                      条款和条件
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
                    placeholder="付款条款、交货条款等..."
                    value={terms}
                    onChange={(e) => setTerms(e.target.value)}
                    disabled={loading}
                    className="min-h-[100px]"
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
                  variant="outline"
                  onClick={handleSaveDraft}
                  disabled={loading || items.length === 0}
                >
                  {loading ? "保存中..." : "保存为草稿"}
                </Button>
                <Button
                  type="button"
                  onClick={handleSaveAndSend}
                  disabled={loading || items.length === 0}
                >
                  {loading ? "发送中..." : "保存并发送 PO"}
                </Button>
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
        description="为此采购订单选择一个项目（可选）。"
      />

      {/* Supplier Selection Dialog */}
      <SupplierSingleSelectDialog
        open={supplierDialogOpen}
        onOpenChange={setSupplierDialogOpen}
        onSelectSupplier={handleSelectSupplier}
        selectedSupplierId={selectedSupplier?.id}
        title="选择供应商"
        description="为此采购订单选择一个供应商"
      />

      {/* Product Selection Dialog */}
      <ProductSelectDialog
        open={productDialogOpen}
        onOpenChange={setProductDialogOpen}
        onSelectProducts={handleSelectProducts}
        projectId={selectedProjectId}
        excludeItems={items}
        title="选择产品"
        description="从产品库中选择要添加到采购订单的产品。已添加的产品不会重复显示。"
        showChinese={true}
        transformProduct={(product: Product) => ({
          product_id: product.id,
          product_name: product.name_cn || product.name,
          sku: product.sku,
          part_number: product.part_number || '',
          quantity: product.moq || 1,
          unit: product.unit || 'pcs',
          price: product.cost || product.price || 0,
        })}
      />

      {/* Terms Selection Dialog */}
      <TermsSelectDialog
        open={termsDialogOpen}
        onOpenChange={setTermsDialogOpen}
        onSelectTerms={handleSelectTerms}
      />

      {/* Order Selection Dialog */}
      <OrderSelectDialog
        open={orderDialogOpen}
        onOpenChange={setOrderDialogOpen}
        onSelect={setSelectedOrder}
        projectId={selectedProjectId}
      />
    </>
  )
}

// 主导出组件，用 Suspense 包裹内容
export default function NewPurchaseOrderPage() {
  return (
    <Suspense
      fallback={
        <MainLayout>
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-8">
              <h1 className="text-3xl font-black tracking-tight text-foreground">
                创建采购订单
              </h1>
            </div>
            <Card className="rounded-xl shadow-sm border border-border">
              <CardContent className="p-6 md:p-8">
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  <span className="ml-3 text-muted-foreground">加载中...</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </MainLayout>
      }
    >
      <NewPurchaseOrderContent />
    </Suspense>
  )
}
