"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ShoppingCart, RefreshCw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ProductCostItem {
  id: string
  product_id: string
  product_name?: string
  supplier_name: string
  quantity: number
  unit_cost: number
  total_cost: number
  stock_sufficient: boolean
  current_stock: number
  po_generated: boolean
  sku?: string
  part_number?: string
}

interface ProductCostTableProps {
  items: ProductCostItem[]
  totalCost: number
  supplierCount: number
  onUpdateItem: (itemId: string, updates: Partial<ProductCostItem>) => Promise<void>
}

export default function ProductCostTable({
  items,
  totalCost,
  supplierCount,
  onUpdateItem,
}: ProductCostTableProps) {
  const [editingValues, setEditingValues] = useState<Record<string, number>>({})
  const [savingId, setSavingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // 初始化编辑值
  const getEditValue = (itemId: string, item: ProductCostItem) => {
    if (editingValues[itemId] !== undefined) {
      return editingValues[itemId]
    }
    return item.quantity
  }

  const handleQuantityChange = (itemId: string, quantity: number) => {
    setEditingValues({
      ...editingValues,
      [itemId]: quantity,
    })
  }

  const handleBlur = async (itemId: string, item: ProductCostItem) => {
    const currentQuantity = getEditValue(itemId, item)
    // 只有当值发生变化时才保存
    if (currentQuantity !== item.quantity) {
      await saveChanges(itemId, currentQuantity, item.unit_cost)
    }
  }

  const saveChanges = async (itemId: string, quantity: number, unit_cost: number) => {
    setSavingId(itemId)
    try {
      await onUpdateItem(itemId, {
        quantity: quantity,
        unit_cost: unit_cost,
        total_cost: quantity * unit_cost,
      })
    } finally {
      setSavingId(null)
    }
  }

  const handleDelete = async (itemId: string) => {
    if (!confirm('确定要删除这个产品成本项吗？')) return
    
    setDeletingId(itemId)
    try {
      const response = await fetch(`/api/cost-budget-items/${itemId}`, {
        method: 'DELETE',
      })
      
      if (!response.ok) {
        const error = await response.json()
        alert(`删除失败: ${error.error}`)
      } else {
        // 刷新页面或从列表中移除
        window.location.reload()
      }
    } catch (error) {
      console.error('删除失败:', error)
      alert('删除失败，请重试')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* 产品成本明细表格 */}
      <div className="relative w-full overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[30%]">产品名称</TableHead>
              <TableHead className="w-[20%]">供应商</TableHead>
              <TableHead className="text-center w-[15%]">数量</TableHead>
              <TableHead className="text-right w-[15%]">单价</TableHead>
              <TableHead className="w-[10%]">币种</TableHead>
              <TableHead className="text-center w-[10%]">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const isSaving = savingId === item.id
              const isDeleting = deletingId === item.id
              const currentQuantity = getEditValue(item.id, item)

              return (
                <TableRow 
                  key={item.id}
                  className={isSaving ? 'bg-blue-50/30' : isDeleting ? 'bg-red-50/30' : 'hover:bg-gray-50/50'}
                >
                  <TableCell className="font-medium">
                    {item.product_name || '-'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.supplier_name || '-'}
                  </TableCell>
                  <TableCell className="text-center">
                    <Input
                      type="number"
                      min="1"
                      value={currentQuantity}
                      onChange={(e) => handleQuantityChange(item.id, parseInt(e.target.value) || 0)}
                      onBlur={() => handleBlur(item.id, item)}
                      disabled={isSaving || isDeleting}
                      className="h-8 w-20 text-center mx-auto"
                    />
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {item.unit_cost.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    {item.currency || 'CNY'}
                  </TableCell>
                  <TableCell className="text-center">
                    {isSaving ? (
                      <RefreshCw className="h-4 w-4 animate-spin text-blue-600 inline-block" />
                    ) : isDeleting ? (
                      <RefreshCw className="h-4 w-4 animate-spin text-red-600 inline-block" />
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(item.id)}
                        disabled={isSaving || isDeleting}
                        className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {/* 空状态 */}
      {items.length === 0 && (
        <div className="text-center py-12 border rounded-lg bg-gray-50">
          <ShoppingCart className="h-12 w-12 mx-auto text-gray-400 mb-3" />
          <div className="space-y-2">
            <p className="text-muted-foreground font-medium">暂无产品成本数据</p>
            <p className="text-sm text-muted-foreground">
              创建费用预算时，系统会自动从采购订单同步产品成本数据
            </p>
            <p className="text-xs text-muted-foreground pt-2">
              💡 提示：创建RFQ询价单 → 生成采购订单 → 创建费用预算
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
