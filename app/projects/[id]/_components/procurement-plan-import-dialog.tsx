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
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Package, AlertCircle, ShoppingCart, Info } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface ProcurementPlanItem {
  product_id: string
  required_quantity: number
  planned_quantity: number
  supplier_name: string
  unit_cost: number
  total_cost: number
  stock_sufficient: boolean
  current_stock: number
  po_generated: boolean
}

interface SupplierGroup {
  supplier_id: string
  supplier_name: string
  products: Array<{
    product_id: string
    quantity: number
    unit_cost: number
    total: number
    stock_sufficient: boolean
    current_stock: number
  }>
  total_cost: number
  po_generated: boolean
  po_id?: string
}

interface ProcurementPlanData {
  has_plan: boolean
  plan_info?: {
    id: string
    plan_number: string
    plan_name: string
    plan_type: string
    plan_date: string
  }
  total_cost: number
  currency: string
  product_count: number
  supplier_count: number
  stock_sufficient_count: number
  need_purchase_count: number
  supplier_groups: SupplierGroup[]
  items: ProcurementPlanItem[]
  message?: string
}

interface ProcurementPlanImportDialogProps {
  projectId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onImport: (data: ProcurementPlanData) => void
}

export default function ProcurementPlanImportDialog({
  projectId,
  open,
  onOpenChange,
  onImport,
}: ProcurementPlanImportDialogProps) {
  const [loading, setLoading] = useState(false)
  const [planData, setPlanData] = useState<ProcurementPlanData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      loadProcurementPlan()
    }
  }, [open, projectId])

  const loadProcurementPlan = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/projects/${projectId}/procurement-plan-cost`)
      
      const data = await response.json()
      console.log('📊 采购计划API响应:', data)
      
      if (!response.ok) {
        throw new Error(data.error || data.details || '获取采购计划失败')
      }

      setPlanData(data)

      if (!data.has_plan) {
        setError(data.message || '尚未创建采购计划，请先进行RFQ询价并生成采购计划')
      }
    } catch (err: any) {
      console.error('❌ 加载采购计划失败:', err)
      setError(err.message || '加载采购计划失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleImport = () => {
    if (planData && planData.has_plan) {
      onImport(planData)
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            从采购计划导入产品成本
          </DialogTitle>
          <DialogDescription>
            导入最新的采购计划数据作为产品成本预算
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <span className="ml-3 text-muted-foreground">加载采购计划...</span>
            </div>
          )}

          {error && !loading && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-2">
                  <p>{error}</p>
                  <p className="text-sm text-muted-foreground">
                    提示：请先完成以下步骤：
                  </p>
                  <ol className="text-sm text-muted-foreground list-decimal list-inside space-y-1">
                    <li>创建RFQ询价单</li>
                    <li>接收供应商报价</li>
                    <li>在RFQ比价页面生成采购计划</li>
                  </ol>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {planData && planData.has_plan && !loading && (
            <>
              {/* 采购计划信息 */}
              <div className="bg-blue-50 p-4 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-lg">{planData.plan_info?.plan_number}</div>
                    <div className="text-sm text-muted-foreground">{planData.plan_info?.plan_name}</div>
                  </div>
                  <Badge variant="default">{planData.plan_info?.plan_type}</Badge>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
                  <div>
                    <div className="text-xs text-muted-foreground">产品种类</div>
                    <div className="text-lg font-semibold">{planData.product_count} 种</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">供应商</div>
                    <div className="text-lg font-semibold">{planData.supplier_count} 家</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">库存充足</div>
                    <div className="text-lg font-semibold text-green-600">{planData.stock_sufficient_count} 项</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">需要采购</div>
                    <div className="text-lg font-semibold text-orange-600">{planData.need_purchase_count} 项</div>
                  </div>
                </div>

                <div className="pt-2 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">总成本</span>
                    <span className="text-2xl font-bold text-blue-600">
                      ¥{planData.total_cost.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* 供应商分组 */}
              <div className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  按供应商分组
                </h3>
                
                {planData.supplier_groups.map((group, index) => (
                  <div key={index} className="border rounded-lg overflow-hidden">
                    <div className="bg-gray-50 p-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{group.supplier_name}</span>
                        <Badge variant="outline">{group.products.length} 个产品</Badge>
                        {group.po_generated && (
                          <Badge variant="secondary">已生成PO</Badge>
                        )}
                      </div>
                      <span className="font-mono font-semibold">
                        ¥{group.total_cost.toLocaleString()}
                      </span>
                    </div>
                    
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-gray-50/50">
                          <TableHead>产品ID</TableHead>
                          <TableHead className="text-right">数量</TableHead>
                          <TableHead className="text-right">单价</TableHead>
                          <TableHead className="text-right">小计</TableHead>
                          <TableHead className="text-center">库存状态</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {group.products.map((product, pIndex) => (
                          <TableRow key={pIndex}>
                            <TableCell className="font-mono text-sm">
                              {product.product_id}
                            </TableCell>
                            <TableCell className="text-right">
                              {product.quantity}
                            </TableCell>
                            <TableCell className="text-right font-mono">
                              ¥{product.unit_cost.toLocaleString()}
                            </TableCell>
                            <TableCell className="text-right font-mono font-semibold">
                              ¥{product.total.toLocaleString()}
                            </TableCell>
                            <TableCell className="text-center">
                              {product.stock_sufficient ? (
                                <Badge variant="outline" className="bg-green-50 text-green-700">
                                  库存充足 ({product.current_stock})
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="bg-orange-50 text-orange-700">
                                  需采购 (库存: {product.current_stock})
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ))}
              </div>

              {/* 提示信息 */}
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-1 text-sm">
                    <p>• 导入后将自动填充产品成本项</p>
                    <p>• 数量基于客户需求量（不含备货）</p>
                    <p>• 成本可以手动调整，点击"刷新"可重新从采购计划加载</p>
                  </div>
                </AlertDescription>
              </Alert>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button 
            onClick={handleImport}
            disabled={!planData || !planData.has_plan || loading}
          >
            <Package className="h-4 w-4 mr-2" />
            导入产品成本
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
