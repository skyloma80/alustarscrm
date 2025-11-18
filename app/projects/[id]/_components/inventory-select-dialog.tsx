"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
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
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Package, AlertCircle, Clock, CheckCircle2 } from "lucide-react"

interface InventoryBatch {
  batch_id: string
  batch_number: string
  remaining_quantity: number
  unit_cost: number
  total_cost: number
  currency: string
  source_type: string
  inbound_date: string
  status: string
}

interface ProductInventory {
  product_id: string
  sku: string
  name: string
  name_cn: string
  total_quantity: number
  available_quantity: number
  reserved_quantity: number
  weighted_avg_cost: number
  inventory_currency: string
  available_batches: InventoryBatch[]
  fifo_cost: number
}

interface InventoryAllocation {
  batch_id: string
  batch_number: string
  quantity: number
  unit_cost: number
  total_cost: number
  currency: string
}

interface InventorySelectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  onSelectInventory: (allocations: InventoryAllocation[], totalCost: number) => void
}

export default function InventorySelectDialog({
  open,
  onOpenChange,
  projectId,
  onSelectInventory,
}: InventorySelectDialogProps) {
  const [products, setProducts] = useState<ProductInventory[]>([])
  const [loading, setLoading] = useState(false)
  const [allocations, setAllocations] = useState<Map<string, { quantity: number, batchIndex: number }>>(new Map())
  const supabase = createClient()

  useEffect(() => {
    if (open) {
      loadInventory()
    }
  }, [open, projectId])

  const loadInventory = async () => {
    try {
      setLoading(true)
      
      // 获取项目关联的产品库存
      const { data, error } = await supabase
        .rpc('get_project_product_inventory', { p_project_id: projectId })
      
      if (error) throw error
      setProducts(data || [])
    } catch (error) {
      console.error('加载库存失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleQuantityChange = (productId: string, batchIndex: number, quantity: string) => {
    const qty = parseFloat(quantity) || 0
    setAllocations(prev => {
      const newMap = new Map(prev)
      const key = `${productId}-${batchIndex}`
      if (qty > 0) {
        newMap.set(key, { quantity: qty, batchIndex })
      } else {
        newMap.delete(key)
      }
      return newMap
    })
  }

  const handleConfirm = () => {
    const result: InventoryAllocation[] = []
    let totalCost = 0

    products.forEach(product => {
      product.available_batches?.forEach((batch, index) => {
        const key = `${product.product_id}-${index}`
        const allocation = allocations.get(key)
        
        if (allocation && allocation.quantity > 0) {
          const allocQty = Math.min(allocation.quantity, batch.remaining_quantity)
          const cost = allocQty * batch.unit_cost
          
          result.push({
            batch_id: batch.batch_id,
            batch_number: batch.batch_number,
            quantity: allocQty,
            unit_cost: batch.unit_cost,
            total_cost: cost,
            currency: batch.currency
          })
          
          totalCost += cost
        }
      })
    })

    onSelectInventory(result, totalCost)
    onOpenChange(false)
  }

  const getTotalAllocatedCost = () => {
    let total = 0
    products.forEach(product => {
      product.available_batches?.forEach((batch, index) => {
        const key = `${product.product_id}-${index}`
        const allocation = allocations.get(key)
        if (allocation) {
          total += Math.min(allocation.quantity, batch.remaining_quantity) * batch.unit_cost
        }
      })
    })
    return total
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            从库存选择产品成本
          </DialogTitle>
          <DialogDescription>
            从现有库存批次中分配产品，系统将按FIFO（先进先出）原则计算成本
          </DialogDescription>
        </DialogHeader>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>成本核算规则：</strong>优先使用最早入库的批次（FIFO），每个批次记录其采购成本，确保成本核算准确。
          </AlertDescription>
        </Alert>

        <ScrollArea className="max-h-[50vh] pr-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                <p className="text-muted-foreground">加载库存中...</p>
              </div>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">该项目暂无库存产品</p>
              <p className="text-sm text-muted-foreground mt-2">
                请先通过PO采购订单入库产品
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {products.map((product) => (
                <div key={product.product_id} className="border rounded-lg p-4 space-y-3">
                  {/* 产品信息 */}
                  <div className="flex items-center justify-between pb-2 border-b">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{product.name_cn || product.name}</span>
                        <Badge variant="outline" className="font-mono text-xs">
                          {product.sku}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        库存总量：{product.total_quantity} | 
                        可用：{product.available_quantity} | 
                        已预留：{product.reserved_quantity}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-muted-foreground">加权平均成本</div>
                      <div className="text-lg font-bold">
                        ¥{product.weighted_avg_cost?.toFixed(2) || '0.00'}
                      </div>
                    </div>
                  </div>

                  {/* 库存批次列表 */}
                  {product.available_batches && product.available_batches.length > 0 ? (
                    <div className="space-y-2">
                      <div className="text-sm font-medium text-muted-foreground">
                        可用批次（按入库时间排序）
                      </div>
                      {product.available_batches.map((batch, batchIndex) => {
                        const key = `${product.product_id}-${batchIndex}`
                        const allocation = allocations.get(key)
                        const allocatedQty = allocation?.quantity || 0
                        
                        return (
                          <div 
                            key={batch.batch_id}
                            className={`border rounded p-3 ${
                              allocatedQty > 0 ? 'bg-blue-50 border-blue-300' : 'bg-gray-50'
                            }`}
                          >
                            <div className="grid grid-cols-12 gap-3 items-center">
                              {/* 批次信息 */}
                              <div className="col-span-3">
                                <div className="flex items-center gap-2">
                                  <Clock className="h-3 w-3 text-muted-foreground" />
                                  <span className="text-xs font-mono">{batch.batch_number}</span>
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                  {new Date(batch.inbound_date).toLocaleDateString('zh-CN')}
                                </div>
                              </div>

                              {/* 来源 */}
                              <div className="col-span-2">
                                <Badge variant="secondary" className="text-xs">
                                  {batch.source_type === 'PO' ? '采购' : batch.source_type}
                                </Badge>
                              </div>

                              {/* 剩余数量 */}
                              <div className="col-span-2 text-center">
                                <div className="text-sm font-semibold">
                                  {batch.remaining_quantity}
                                </div>
                                <div className="text-xs text-muted-foreground">剩余</div>
                              </div>

                              {/* 单位成本 */}
                              <div className="col-span-2 text-right">
                                <div className="text-sm font-semibold">
                                  ¥{batch.unit_cost.toFixed(2)}
                                </div>
                                <div className="text-xs text-muted-foreground">单价</div>
                              </div>

                              {/* 分配数量 */}
                              <div className="col-span-2">
                                <Input
                                  type="number"
                                  min={0}
                                  max={batch.remaining_quantity}
                                  value={allocatedQty || ''}
                                  onChange={(e) => handleQuantityChange(
                                    product.product_id,
                                    batchIndex,
                                    e.target.value
                                  )}
                                  placeholder="0"
                                  className="text-center"
                                />
                              </div>

                              {/* 小计 */}
                              <div className="col-span-1 text-right">
                                {allocatedQty > 0 && (
                                  <div className="text-sm font-bold text-blue-600">
                                    ¥{(allocatedQty * batch.unit_cost).toLocaleString()}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground text-center py-4">
                      暂无可用库存批次
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        <DialogFooter className="border-t pt-4">
          <div className="flex items-center justify-between w-full">
            <div className="text-lg">
              <span className="text-muted-foreground">总成本：</span>
              <span className="font-bold text-2xl ml-2">
                ¥{getTotalAllocatedCost().toLocaleString()}
              </span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                取消
              </Button>
              <Button 
                onClick={handleConfirm}
                disabled={getTotalAllocatedCost() === 0}
              >
                <CheckCircle2 className="h-4 w-4 mr-1" />
                确认分配
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
