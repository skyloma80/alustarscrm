'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Plus, DollarSign, ChevronDown, ChevronRight, Check, History } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

type ProductCost = {
  id: string
  product_sku: string
  product_name: string
  product_id?: string
  supplier_id?: string
  supplier_name?: string
  purchase_order_id?: string
  po_number?: string
  unit_cost: number
  currency: string
  quantity: number
  total_cost: number
  tax_included: boolean
  tax_rate?: number
  order_date: string
  is_active: boolean
  notes?: string
  created_at: string
}

type ProductCostFormData = {
  product_id: string
  supplier_id: string
  unit_cost: string
  currency: string
  quantity: string
  tax_included: boolean
  tax_rate: string
  order_date: string
  notes: string
}

export default function ProductCostTab({ projectId }: { projectId: string }) {
  const [costs, setCosts] = useState<ProductCost[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingCost, setEditingCost] = useState<ProductCost | null>(null)
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())
  const [formData, setFormData] = useState<ProductCostFormData>({
    product_id: '',
    supplier_id: '',
    unit_cost: '',
    currency: 'CNY',
    quantity: '1',
    tax_included: true,
    tax_rate: '13',
    order_date: new Date().toISOString().split('T')[0],
    notes: '',
  })
  const { toast } = useToast()
  const supabase = createClient()

  useEffect(() => {
    loadData()
  }, [projectId])

  const loadData = async () => {
    try {
      setLoading(true)

      // 加载项目产品
      const { data: projectProducts } = await supabase
        .from('products_projects')
        .select('product_id, products(id, name, sku)')
        .eq('project_id', projectId)

      const productList = (projectProducts || [])
        .map((pp: any) => pp.products)
        .filter(Boolean)
      setProducts(productList)

      const productIds = productList.map((p: any) => p.id)

      if (productIds.length === 0) {
        setCosts([])
        setLoading(false)
        return
      }

      // 获取项目产品的 SKU 列表
      const productSkus = productList
        .map((p: any) => p.sku)
        .filter(Boolean)

      if (productSkus.length === 0) {
        setCosts([])
        setLoading(false)
        return
      }

      // 加载成本历史（基于 SKU）
      const { data: costData } = await supabase
        .from('product_cost_history')
        .select(`
          *,
          suppliers(name),
          purchase_orders(po_number)
        `)
        .in('product_sku', productSkus)
        .order('order_date', { ascending: false })

      const formattedCosts = (costData || []).map((c: any) => ({
        ...c,
        supplier_name: c.suppliers?.name,
        po_number: c.purchase_orders?.po_number,
      }))

      setCosts(formattedCosts)

      // 加载供应商
      const { data: supplierData } = await supabase
        .from('suppliers')
        .select('id, name')
        .eq('is_active', true)
        .order('name')

      setSuppliers(supplierData || [])
    } catch (error) {
      console.error('Error loading product costs:', error)
      toast({
        title: '加载失败',
        description: '无法加载产品单价数据',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const openAddDialog = () => {
    setEditingCost(null)
    setFormData({
      product_id: products[0]?.id || '',
      supplier_id: '',
      unit_cost: '',
      currency: 'CNY',
      quantity: '1',
      tax_included: false,
      tax_rate: '',
      order_date: new Date().toISOString().split('T')[0],
      notes: '',
    })
    setDialogOpen(true)
  }

  // 编辑功能已移除，所有记录只读

  const handleSave = async () => {
    try {
      const unitCost = parseFloat(formData.unit_cost)
      
      if (!unitCost || unitCost <= 0) {
        toast({
          title: '保存失败',
          description: '请输入有效的单价',
          variant: 'destructive',
        })
        return
      }

      // 获取选中产品的 SKU 和名称
      const selectedProduct = products.find((p: any) => p.id === formData.product_id)
      if (!selectedProduct?.sku) {
        toast({
          title: '保存失败',
          description: '所选产品没有SKU，无法记录成本',
          variant: 'destructive',
        })
        return
      }

      const costData = {
        product_sku: selectedProduct.sku,
        product_name: selectedProduct.name,
        product_id: formData.product_id,
        supplier_id: formData.supplier_id || null,
        unit_cost: unitCost,
        currency: formData.currency,
        quantity: 1, // 固定为1，因为只关注单价
        total_cost: unitCost, // 总成本等于单价
        tax_included: false,
        tax_rate: null,
        cost_without_tax: null,
        order_date: new Date().toISOString().split('T')[0],
        is_active: !editingCost, // 新增记录设为活跃
        notes: formData.notes || null,
      }

      if (editingCost) {
        // 更新现有记录
        const { error } = await supabase
          .from('product_cost_history')
          .update(costData)
          .eq('id', editingCost.id)

        if (error) throw error

        toast({
          title: '更新成功',
          description: '产品单价已更新',
        })
      } else {
        // 新增记录
        const { data: { user } } = await supabase.auth.getUser()
        
        // 将同SKU的旧记录设为非活跃
        await supabase
          .from('product_cost_history')
          .update({ is_active: false })
          .eq('product_sku', selectedProduct.sku)
          .eq('is_active', true)

        // 插入新记录
        const { error } = await supabase
          .from('product_cost_history')
          .insert({
            ...costData,
            is_active: true,
            created_by: user?.id,
          })

        if (error) throw error

        toast({
          title: '设置成功',
          description: '产品单价已设置',
        })
      }

      setDialogOpen(false)
      loadData()
    } catch (error: any) {
      console.error('Error saving cost:', error)
      toast({
        title: '保存失败',
        description: error.message || '无法保存单价信息',
        variant: 'destructive',
      })
    }
  }

  // 删除功能已移除，保护历史数据完整性

  const formatCurrency = (amount: number, currency: string = 'CNY') => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: currency,
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN')
  }

  // 切换行展开/收起
  const toggleRow = (sku: string) => {
    setExpandedRows((prev: Set<string>) => {
      const newSet = new Set(prev)
      if (newSet.has(sku)) {
        newSet.delete(sku)
      } else {
        newSet.add(sku)
      }
      return newSet
    })
  }

  // 按产品分组
  const costsByProduct = costs.reduce((acc, cost) => {
    if (!acc[cost.product_sku]) {
      acc[cost.product_sku] = []
    }
    acc[cost.product_sku].push(cost)
    return acc
  }, {} as Record<string, ProductCost[]>)

  // 只显示当前有效价格，历史记录通过展开查看
  const displayedCosts = costs.filter(c => c.is_active)

  // 激活某个历史报价为当前价格
  const handleActivateCost = async (cost: ProductCost) => {
    if (cost.is_active) return // 已经是当前价格

    try {
      // 将同SKU的所有记录设为非活跃
      await supabase
        .from('product_cost_history')
        .update({ is_active: false })
        .eq('product_sku', cost.product_sku)

      // 激活选中的记录
      const { error } = await supabase
        .from('product_cost_history')
        .update({ is_active: true })
        .eq('id', cost.id)

      if (error) throw error

      toast({
        title: '设置成功',
        description: `已将此成本价设为当前成本价`,
      })

      loadData()
    } catch (error: any) {
      console.error('Error activating cost:', error)
      toast({
        title: '设置失败',
        description: error.message || '无法设置为当前成本价',
        variant: 'destructive',
      })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <DollarSign className="h-6 w-6 text-primary" />
              <CardTitle className="text-xl">产品成本价管理</CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="px-2 py-1">
                  📊 共 {costs.length} 条记录
                </Badge>
                <Badge variant="default" className="bg-green-500 px-2 py-1">
                  ✓ {costs.filter(c => c.is_active).length} 当前
                </Badge>
                <Badge variant="secondary" className="bg-orange-100 text-orange-700 px-2 py-1">
                  📜 {costs.filter(c => !c.is_active).length} 历史
                </Badge>
              </div>
            </div>
            <Button onClick={openAddDialog} disabled={products.length === 0} className="bg-primary hover:bg-primary/90">
              <Plus className="h-4 w-4 mr-2" />
              录入成本价
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {products.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">该项目还没有产品，请先添加产品</p>
            </div>
          ) : costs.length === 0 ? (
            <div className="text-center py-12">
              <DollarSign className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">还未设置产品单价</h3>
              <p className="text-sm text-muted-foreground mb-4">
                请为项目产品录入成本价，用于成本核算和利润分析
              </p>
              <Button onClick={openAddDialog}>
                <Plus className="h-4 w-4 mr-2" />
                录入成本价
              </Button>
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10 text-center">{/* 展开 */}</TableHead>
                    <TableHead className="min-w-[150px]">产品名称</TableHead>
                    <TableHead className="min-w-[120px]">SKU</TableHead>
                    <TableHead className="min-w-[150px]">供应商</TableHead>
                    <TableHead className="text-right min-w-[100px]">单价</TableHead>
                    <TableHead className="min-w-[60px]">货币</TableHead>
                    <TableHead className="min-w-[100px]">状态</TableHead>
                    <TableHead className="min-w-[200px]">备注</TableHead>
                    <TableHead className="text-right min-w-[120px]">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayedCosts.map((cost) => {
                    const historyCosts = costsByProduct[cost.product_sku]?.filter(c => !c.is_active) || []
                    const hasHistory = historyCosts.length > 0
                    const isExpanded = expandedRows.has(cost.product_sku)
                    
                    return (
                      <React.Fragment key={cost.id}>
                        {/* 主行 */}
                        <TableRow className={cost.is_active ? 'hover:bg-muted/50' : 'bg-muted/30 hover:bg-muted/40'}>
                          <TableCell className="text-center">
                            {cost.is_active && hasHistory ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleRow(cost.product_sku)}
                                className="h-8 w-8 p-0 hover:bg-primary/10"
                                title={isExpanded ? '收起历史记录' : `展开 ${historyCosts.length} 条历史记录`}
                              >
                                {isExpanded ? (
                                  <ChevronDown className="h-5 w-5 text-primary" />
                                ) : (
                                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                                )}
                              </Button>
                            ) : (
                              <div className="h-8 w-8" />
                            )}
                          </TableCell>
                          <TableCell className="font-medium">
                            {cost.product_name}
                          </TableCell>
                          <TableCell>
                            <code className="text-xs bg-muted px-1 py-0.5 rounded">
                              {cost.product_sku}
                            </code>
                          </TableCell>
                          <TableCell>{cost.supplier_name || '-'}</TableCell>
                          <TableCell className="text-right font-medium text-lg">
                            {cost.unit_cost.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{cost.currency}</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {cost.is_active ? (
                                <Badge className="bg-green-500 text-white font-medium px-2 py-1">✓ 当前</Badge>
                              ) : (
                                <Badge variant="outline" className="text-muted-foreground">历史</Badge>
                              )}
                              {cost.is_active && hasHistory && (
                                <Badge variant="secondary" className="text-xs font-semibold bg-orange-100 text-orange-700">
                                  {historyCosts.length} 条历史
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                            {cost.notes || '-'}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {!cost.is_active && !cost.purchase_order_id && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleActivateCost(cost)}
                                  title="设为当前成本价"
                                  className="border-green-500 text-green-600 hover:bg-green-50"
                                >
                                  <Check className="h-4 w-4 mr-1" />
                                  设为当前
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>

                        {/* 展开的历史记录 */}
                        {cost.is_active && isExpanded && hasHistory && (
                          <TableRow key={`${cost.id}-history`} className="bg-amber-50/50 border-l-4 border-l-orange-400">
                            <TableCell colSpan={9} className="p-0">
                              <div className="px-12 py-4 space-y-2">
                                <div className="text-sm font-semibold text-amber-800 mb-3 flex items-center gap-2">
                                  <History className="h-4 w-4" />
                                  历史成本记录 ({historyCosts.length} 条)
                                </div>
                                {historyCosts.map((historyCost) => (
                                  <div
                                    key={historyCost.id}
                                    className="flex items-center gap-4 text-sm py-3 px-4 rounded-md bg-white border border-amber-200 hover:border-amber-300 hover:shadow-sm transition-all"
                                  >
                                    <div className="w-28 text-muted-foreground font-medium">
                                      📅 {formatDate(historyCost.created_at)}
                                    </div>
                                    <div className="w-44 text-muted-foreground">
                                      🏢 {historyCost.supplier_name || '未指定'}
                                    </div>
                                    <div className="w-36 text-right">
                                      <span className="font-semibold text-base text-gray-900">
                                        {historyCost.unit_cost.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </span>
                                      <span className="text-xs text-muted-foreground ml-1">{historyCost.currency}</span>
                                    </div>
                                    <div className="flex-1 text-muted-foreground text-xs truncate">
                                      {historyCost.notes || '-'}
                                    </div>
                                    <div className="flex items-center gap-1">
                                      {/* 设为当前按钮：所有历史记录都可以设为当前成本价 */}
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleActivateCost(historyCost)}
                                        title="设为当前成本价"
                                        className="border-green-500 text-green-600 hover:bg-green-50 h-8"
                                      >
                                        <Check className="h-3 w-3 mr-1" />
                                        设为当前
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingCost ? '编辑成本价' : '录入成本价'}
            </DialogTitle>
            <DialogDescription>
              录入产品的采购成本价，用于成本核算和利润分析
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="product">产品 *</Label>
              <select
                id="product"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2"
                value={formData.product_id}
                onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
                disabled={!!editingCost}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.sku ? `(${p.sku})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="supplier">参考供应商（可选）</Label>
              <select
                id="supplier"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2"
                value={formData.supplier_id}
                onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
              >
                <option value="">未指定</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="unit_cost">成本单价 *</Label>
                <Input
                  id="unit_cost"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.unit_cost}
                  onChange={(e) => setFormData({ ...formData, unit_cost: e.target.value })}
                  required
                  className="text-lg"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="currency">货币 *</Label>
                <select
                  id="currency"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2"
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                >
                  <option value="CNY">CNY (人民币)</option>
                  <option value="USD">USD (美元)</option>
                  <option value="EUR">EUR (欧元)</option>
                </select>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="notes">备注说明</Label>
              <Input
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="例如：含税价、最近采购价、供应商报价等"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave}>
              {editingCost ? '更新' : '添加'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
