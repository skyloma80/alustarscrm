"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Calculator, TrendingUp, AlertCircle, Download } from "lucide-react"

interface Product {
  id: string
  name: string
  sku: string
  quantity: number
  unit_price: number
  weight?: number
  volume?: number
}

interface CostAllocationCalculatorProps {
  projectId: string
  totalProductCost: number
  totalOtherCosts: number
}

type AllocationMethod = 'quantity' | 'value' | 'weight' | 'volume' | 'equal'

export default function CostAllocationCalculator({
  projectId,
  totalProductCost,
  totalOtherCosts,
}: CostAllocationCalculatorProps) {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [allocationMethod, setAllocationMethod] = useState<AllocationMethod>('value')
  const [allocatedCosts, setAllocatedCosts] = useState<Record<string, number>>({})

  useEffect(() => {
    loadProducts()
  }, [projectId])

  useEffect(() => {
    if (products.length > 0) {
      calculateAllocation()
    }
  }, [products, allocationMethod, totalOtherCosts])

  const loadProducts = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/projects/${projectId}/products`)
      if (response.ok) {
        const data = await response.json()
        setProducts(data.products || [])
      }
    } catch (error) {
      console.error('加载产品失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const calculateAllocation = () => {
    const allocated: Record<string, number> = {}
    
    switch (allocationMethod) {
      case 'quantity':
        // 按数量分摊
        const totalQuantity = products.reduce((sum, p) => sum + p.quantity, 0)
        products.forEach(p => {
          allocated[p.id] = totalOtherCosts * (p.quantity / totalQuantity)
        })
        break
        
      case 'value':
        // 按产品价值分摊
        const totalValue = products.reduce((sum, p) => sum + (p.quantity * p.unit_price), 0)
        products.forEach(p => {
          const productValue = p.quantity * p.unit_price
          allocated[p.id] = totalOtherCosts * (productValue / totalValue)
        })
        break
        
      case 'weight':
        // 按重量分摊
        const totalWeight = products.reduce((sum, p) => sum + ((p.weight || 0) * p.quantity), 0)
        if (totalWeight > 0) {
          products.forEach(p => {
            const productWeight = (p.weight || 0) * p.quantity
            allocated[p.id] = totalOtherCosts * (productWeight / totalWeight)
          })
        }
        break
        
      case 'volume':
        // 按体积分摊
        const totalVolume = products.reduce((sum, p) => sum + ((p.volume || 0) * p.quantity), 0)
        if (totalVolume > 0) {
          products.forEach(p => {
            const productVolume = (p.volume || 0) * p.quantity
            allocated[p.id] = totalOtherCosts * (productVolume / totalVolume)
          })
        }
        break
        
      case 'equal':
        // 平均分摊
        const costPerProduct = totalOtherCosts / products.length
        products.forEach(p => {
          allocated[p.id] = costPerProduct
        })
        break
    }
    
    setAllocatedCosts(allocated)
  }

  const getProductCost = (product: Product) => {
    return product.quantity * product.unit_price
  }

  const getAllocatedCost = (productId: string) => {
    return allocatedCosts[productId] || 0
  }

  const getTotalCost = (product: Product) => {
    return getProductCost(product) + getAllocatedCost(product.id)
  }

  const getUnitCost = (product: Product) => {
    return getTotalCost(product) / product.quantity
  }

  const exportToExcel = () => {
    // TODO: 导出到Excel
    alert('导出功能开发中...')
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="py-6">
          <div className="text-center text-muted-foreground">加载中...</div>
        </CardContent>
      </Card>
    )
  }

  if (products.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            费用分摊计算器
          </CardTitle>
          <CardDescription>将费用合理分摊到各产品，辅助毛利率计算</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              该项目暂无产品数据。请先添加产品后再使用费用分摊计算器。
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    )
  }

  const methodLabels: Record<AllocationMethod, string> = {
    quantity: '按数量',
    value: '按价值',
    weight: '按重量',
    volume: '按体积',
    equal: '平均分摊',
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              费用分摊计算器
            </CardTitle>
            <CardDescription>
              将其他费用（¥{totalOtherCosts.toLocaleString()}）合理分摊到 {products.length} 个产品
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={exportToExcel}>
            <Download className="h-4 w-4 mr-2" />
            导出
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 分摊方法选择 */}
        <div className="flex items-center gap-4">
          <Label>分摊方法：</Label>
          <Select value={allocationMethod} onValueChange={(v) => setAllocationMethod(v as AllocationMethod)}>
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="quantity">按数量分摊</SelectItem>
              <SelectItem value="value">按价值分摊（推荐）</SelectItem>
              <SelectItem value="weight">按重量分摊</SelectItem>
              <SelectItem value="volume">按体积分摊</SelectItem>
              <SelectItem value="equal">平均分摊</SelectItem>
            </SelectContent>
          </Select>
          <Badge variant="outline">{methodLabels[allocationMethod]}</Badge>
        </div>

        {/* 说明 */}
        <Alert>
          <TrendingUp className="h-4 w-4" />
          <AlertDescription className="text-sm">
            {allocationMethod === 'quantity' && '按产品数量比例分摊其他费用'}
            {allocationMethod === 'value' && '按产品价值（数量×单价）比例分摊其他费用，适用于大多数情况'}
            {allocationMethod === 'weight' && '按产品重量比例分摊其他费用，适用于运费计算'}
            {allocationMethod === 'volume' && '按产品体积比例分摊其他费用，适用于体积较大的商品'}
            {allocationMethod === 'equal' && '将其他费用平均分摊到所有产品'}
          </AlertDescription>
        </Alert>

        {/* 分摊结果表格 */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>产品</TableHead>
                <TableHead className="text-right">数量</TableHead>
                <TableHead className="text-right">产品成本</TableHead>
                <TableHead className="text-right">分摊费用</TableHead>
                <TableHead className="text-right">总成本</TableHead>
                <TableHead className="text-right">单位成本</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => {
                const productCost = getProductCost(product)
                const allocatedCost = getAllocatedCost(product.id)
                const totalCost = getTotalCost(product)
                const unitCost = getUnitCost(product)
                
                return (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{product.name}</div>
                        <div className="text-xs text-muted-foreground">{product.sku}</div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">{product.quantity}</TableCell>
                    <TableCell className="text-right">¥{productCost.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-orange-600">
                      +¥{allocatedCost.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      ¥{totalCost.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      ¥{unitCost.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </TableCell>
                  </TableRow>
                )
              })}
              
              {/* 合计行 */}
              <TableRow className="bg-muted/50 font-semibold">
                <TableCell>合计</TableCell>
                <TableCell className="text-right">
                  {products.reduce((sum, p) => sum + p.quantity, 0)}
                </TableCell>
                <TableCell className="text-right">
                  ¥{totalProductCost.toLocaleString()}
                </TableCell>
                <TableCell className="text-right text-orange-600">
                  +¥{totalOtherCosts.toLocaleString()}
                </TableCell>
                <TableCell className="text-right">
                  ¥{(totalProductCost + totalOtherCosts).toLocaleString()}
                </TableCell>
                <TableCell className="text-right">-</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        {/* 说明文字 */}
        <div className="text-xs text-muted-foreground space-y-1">
          <p>• 产品成本：产品采购价格 = 数量 × 单价</p>
          <p>• 分摊费用：其他费用（物流、质检、认证等）按{methodLabels[allocationMethod]}分摊到各产品</p>
          <p>• 总成本：产品成本 + 分摊费用</p>
          <p>• 单位成本：总成本 / 数量，用于计算毛利率</p>
        </div>
      </CardContent>
    </Card>
  )
}
