"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Package, AlertCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

export interface ProductDetail {
  product_id: string
  sku: string
  name: string
  purchased_quantity: number // 采购数量
  included_quantity: number  // 计入费用数量
  unit_cost: number
  total: number
}

export interface PODetail {
  po_id: string
  po_number: string
  supplier_name: string
  status: string
  total_amount: number
  products: ProductDetail[]
}

interface ProductCostDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  poList: PODetail[]
  onSave: (updatedPoList: PODetail[]) => void
}

export default function ProductCostDetailDialog({
  open,
  onOpenChange,
  poList,
  onSave,
}: ProductCostDetailDialogProps) {
  const [editedPoList, setEditedPoList] = useState<PODetail[]>([])

  useEffect(() => {
    if (open && poList) {
      // 初始化编辑数据，如果没有included_quantity，默认等于purchased_quantity
      const initialized = poList.map(po => ({
        ...po,
        products: po.products.map(product => ({
          ...product,
          included_quantity: product.included_quantity ?? product.purchased_quantity,
          total: (product.included_quantity ?? product.purchased_quantity) * product.unit_cost
        }))
      }))
      setEditedPoList(initialized)
    }
  }, [open, poList])

  const handleQuantityChange = (poIndex: number, productIndex: number, value: string) => {
    const quantity = parseFloat(value) || 0
    const purchasedQty = editedPoList[poIndex].products[productIndex].purchased_quantity
    
    // 计入数量不能超过采购数量
    const includedQty = Math.min(Math.max(0, quantity), purchasedQty)
    
    setEditedPoList(prev => {
      const updated = [...prev]
      const product = updated[poIndex].products[productIndex]
      product.included_quantity = includedQty
      product.total = includedQty * product.unit_cost
      
      // 重新计算PO总额
      updated[poIndex].total_amount = updated[poIndex].products.reduce(
        (sum, p) => sum + p.total, 0
      )
      
      return updated
    })
  }

  const handleSave = () => {
    onSave(editedPoList)
    onOpenChange(false)
  }

  const totalCost = editedPoList.reduce((sum, po) => sum + po.total_amount, 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            产品成本明细 - 调整计入数量
          </DialogTitle>
          <DialogDescription>
            采购数量可能大于订单需要的数量（备货）。您可以调整计入费用预算的数量。
          </DialogDescription>
        </DialogHeader>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>说明：</strong>采购数量为PO中的实际采购数，计入数量为本订单实际使用的数量。
            计入数量不能超过采购数量。
          </AlertDescription>
        </Alert>

        <ScrollArea className="max-h-[50vh] pr-4">
          <div className="space-y-6">
            {editedPoList.map((po, poIndex) => (
              <div key={po.po_id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{po.po_number}</span>
                    <Badge variant="outline">{po.supplier_name}</Badge>
                    <Badge variant={po.status === 'DRAFT' ? 'outline' : 'secondary'}>
                      {po.status === 'DRAFT' ? '草稿' : po.status === 'CONFIRMED' ? '已确认' : '已完成'}
                    </Badge>
                  </div>
                  <div className="text-lg font-bold">
                    ¥{po.total_amount.toLocaleString()}
                  </div>
                </div>

                {/* 产品明细表 */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="text-left p-2">SKU</th>
                        <th className="text-left p-2">产品名称</th>
                        <th className="text-right p-2">采购数量</th>
                        <th className="text-right p-2 bg-blue-50">计入数量</th>
                        <th className="text-right p-2">单价</th>
                        <th className="text-right p-2 bg-blue-50">小计</th>
                      </tr>
                    </thead>
                    <tbody>
                      {po.products.map((product, productIndex) => {
                        const isModified = product.included_quantity !== product.purchased_quantity
                        const isExceedLimit = product.included_quantity > product.purchased_quantity
                        
                        return (
                          <tr key={product.product_id} className="border-b">
                            <td className="p-2 font-mono text-xs">{product.sku}</td>
                            <td className="p-2">{product.name}</td>
                            <td className="p-2 text-right text-muted-foreground">
                              {product.purchased_quantity}
                            </td>
                            <td className="p-2 bg-blue-50/50">
                              <Input
                                type="number"
                                min={0}
                                max={product.purchased_quantity}
                                value={product.included_quantity}
                                onChange={(e) => handleQuantityChange(poIndex, productIndex, e.target.value)}
                                className={`text-right w-24 ${
                                  isModified ? 'border-orange-500 bg-orange-50' : ''
                                } ${isExceedLimit ? 'border-red-500 bg-red-50' : ''}`}
                              />
                            </td>
                            <td className="p-2 text-right">
                              ¥{product.unit_cost.toLocaleString()}
                            </td>
                            <td className="p-2 text-right font-semibold bg-blue-50/50">
                              ¥{product.total.toLocaleString()}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        <DialogFooter className="border-t pt-4">
          <div className="flex items-center justify-between w-full">
            <div className="text-lg">
              <span className="text-muted-foreground">总计入成本：</span>
              <span className="font-bold text-2xl ml-2">¥{totalCost.toLocaleString()}</span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                取消
              </Button>
              <Button onClick={handleSave}>
                保存调整
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
