"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Plus, Search, Package, AlertCircle, RefreshCw } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"

interface Product {
  id: string
  product_name: string
  product_code: string
  sku?: string
  part_number?: string
  category: string
  price_with_tax: number
  price_without_tax: number
  moq: number
}

interface Supplier {
  id: string
  company_name: string
}

interface ProductCostManualAddDialogProps {
  projectId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdd: (items: any[]) => void
}

export default function ProductCostManualAddDialog({
  projectId,
  open,
  onOpenChange,
  onAdd,
}: ProductCostManualAddDialogProps) {
  const [loading, setLoading] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set())
  const [productInputs, setProductInputs] = useState<Record<string, {
    quantity: number
    unit_cost: number
    supplier_id: string
  }>>({})

  useEffect(() => {
    if (open) {
      loadProducts()
      loadSuppliers()
    }
  }, [open])

  const loadProducts = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/products')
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

  const loadSuppliers = async () => {
    try {
      const response = await fetch('/api/suppliers')
      if (response.ok) {
        const data = await response.json()
        setSuppliers(data.suppliers || [])
      }
    } catch (error) {
      console.error('加载供应商失败:', error)
    }
  }

  const toggleProduct = (productId: string) => {
    const newSelected = new Set(selectedProducts)
    if (newSelected.has(productId)) {
      newSelected.delete(productId)
      const newInputs = { ...productInputs }
      delete newInputs[productId]
      setProductInputs(newInputs)
    } else {
      newSelected.add(productId)
      const product = products.find(p => p.id === productId)
      setProductInputs({
        ...productInputs,
        [productId]: {
          quantity: product?.moq || 1,
          unit_cost: product?.price_with_tax || 0,
          supplier_id: suppliers[0]?.id || '',
        }
      })
    }
    setSelectedProducts(newSelected)
  }

  const updateProductInput = (productId: string, field: string, value: any) => {
    setProductInputs({
      ...productInputs,
      [productId]: {
        ...productInputs[productId],
        [field]: value,
      }
    })
  }

  const handleAdd = () => {
    const items = Array.from(selectedProducts).map(productId => {
      const product = products.find(p => p.id === productId)
      const inputs = productInputs[productId]
      const supplier = suppliers.find(s => s.id === inputs.supplier_id)
      
      return {
        id: `manual_${Date.now()}_${productId}`,
        product_id: product?.id || productId,
        product_name: product?.product_name || '',
        sku: product?.sku,
        part_number: product?.part_number,
        supplier_name: supplier?.company_name || '',
        quantity: inputs.quantity,
        unit_cost: inputs.unit_cost,
        total_cost: inputs.quantity * inputs.unit_cost,
        stock_sufficient: false,
        current_stock: 0,
        po_generated: false,
      }
    })

    onAdd(items)
    onOpenChange(false)
    
    // 重置状态
    setSelectedProducts(new Set())
    setProductInputs({})
    setSearchTerm("")
  }

  const filteredProducts = products.filter(p =>
    p.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.product_code.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const selectedCount = selectedProducts.size
  const totalCost = Array.from(selectedProducts).reduce((sum, productId) => {
    const inputs = productInputs[productId]
    return sum + (inputs ? inputs.quantity * inputs.unit_cost : 0)
  }, 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            添加产品成本
          </DialogTitle>
          <DialogDescription>
            从产品库选择产品，手动设置数量、单价和供应商。不需要采购计划也可以添加。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* 搜索栏 */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="搜索产品名称或编号..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Badge variant="outline">
              已选择 {selectedCount} 个产品
            </Badge>
            {selectedCount > 0 && (
              <Badge variant="default">
                总计: ¥{totalCost.toLocaleString()}
              </Badge>
            )}
          </div>

          {/* 产品列表 */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <span className="ml-3 text-muted-foreground">加载产品...</span>
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="w-[50px]">选择</TableHead>
                    <TableHead>产品信息</TableHead>
                    <TableHead className="w-[120px] text-right">成本价</TableHead>
                    <TableHead className="w-[120px]">数量</TableHead>
                    <TableHead className="w-[120px]">单价 (¥)</TableHead>
                    <TableHead className="w-[180px]">供应商</TableHead>
                    <TableHead className="w-[120px] text-right">小计</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        {searchTerm ? '未找到匹配的产品' : '暂无产品数据'}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredProducts.map((product) => {
                      const isSelected = selectedProducts.has(product.id)
                      const inputs = productInputs[product.id]
                      
                      return (
                        <TableRow 
                          key={product.id}
                          className={isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'}
                        >
                          <TableCell>
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => toggleProduct(product.id)}
                            />
                          </TableCell>
                          
                          <TableCell>
                            <div>
                              <div className="font-medium">{product.product_name}</div>
                              <div className="text-sm text-muted-foreground flex items-center gap-2">
                                <span className="font-mono">{product.product_code}</span>
                                <Badge variant="outline" className="text-xs">
                                  {product.category}
                                </Badge>
                              </div>
                            </div>
                          </TableCell>
                          
                          <TableCell className="text-right">
                            <div className="text-sm font-mono text-muted-foreground">
                              ¥{product.price_with_tax.toLocaleString()}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              含税价
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            {isSelected ? (
                              <Input
                                type="number"
                                min="1"
                                value={inputs?.quantity || 1}
                                onChange={(e) => updateProductInput(
                                  product.id, 
                                  'quantity', 
                                  parseInt(e.target.value) || 1
                                )}
                                className="w-full"
                              />
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          
                          <TableCell>
                            {isSelected ? (
                              <Input
                                type="number"
                                step="0.01"
                                value={inputs?.unit_cost || 0}
                                onChange={(e) => updateProductInput(
                                  product.id, 
                                  'unit_cost', 
                                  parseFloat(e.target.value) || 0
                                )}
                                className="w-full"
                              />
                            ) : (
                              <span className="text-muted-foreground font-mono">
                                ¥{product.price_with_tax.toLocaleString()}
                              </span>
                            )}
                          </TableCell>
                          
                          <TableCell>
                            {isSelected ? (
                              <Select
                                value={inputs?.supplier_id || ''}
                                onValueChange={(value) => updateProductInput(
                                  product.id, 
                                  'supplier_id', 
                                  value
                                )}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="选择供应商" />
                                </SelectTrigger>
                                <SelectContent>
                                  {suppliers.map((supplier) => (
                                    <SelectItem key={supplier.id} value={supplier.id}>
                                      {supplier.company_name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          
                          <TableCell className="text-right">
                            {isSelected && inputs ? (
                              <span className="font-mono font-semibold">
                                ¥{(inputs.quantity * inputs.unit_cost).toLocaleString()}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}

          {/* 提示信息 */}
          {selectedCount > 0 && (
            <Alert>
              <Package className="h-4 w-4" />
              <AlertDescription>
                <div className="flex items-center justify-between">
                  <span>已选择 {selectedCount} 个产品</span>
                  <span className="font-semibold">
                    总成本: ¥{totalCost.toLocaleString()}
                  </span>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button 
            onClick={handleAdd}
            disabled={selectedCount === 0}
          >
            <Plus className="h-4 w-4 mr-2" />
            添加 {selectedCount > 0 ? `${selectedCount} 个产品` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
