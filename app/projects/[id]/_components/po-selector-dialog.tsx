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
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Package, AlertCircle } from "lucide-react"

interface PO {
  id: string
  po_number: string
  supplier_name: string
  status: string
  total_amount: number
  items: any[]
}

interface POSelectorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  onConfirm: (selectedPoIds: string[]) => void
  initialSelectedIds?: string[]
}

export default function POSelectorDialog({
  open,
  onOpenChange,
  projectId,
  onConfirm,
  initialSelectedIds = []
}: POSelectorDialogProps) {
  const [availablePOs, setAvailablePOs] = useState<PO[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open) {
      loadAvailablePOs()
    }
  }, [open, projectId])

  const loadAvailablePOs = async () => {
    try {
      setLoading(true)
      // 不传po_ids参数，获取所有可用的PO
      const response = await fetch(`/api/projects/${projectId}/product-cost`)
      
      if (response.ok) {
        const data = await response.json()
        setAvailablePOs(data.po_list || [])
      }
    } catch (error) {
      console.error('加载PO列表失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const togglePO = (poId: string) => {
    setSelectedIds(prev => {
      if (prev.includes(poId)) {
        return prev.filter(id => id !== poId)
      } else {
        return [...prev, poId]
      }
    })
  }

  const toggleAll = () => {
    if (selectedIds.length === availablePOs.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(availablePOs.map(po => po.id))
    }
  }

  const handleConfirm = () => {
    onConfirm(selectedIds)
    onOpenChange(false)
  }

  const totalSelected = availablePOs
    .filter(po => selectedIds.includes(po.id))
    .reduce((sum, po) => sum + po.total_amount, 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            选择计入费用预算的PO订单
          </DialogTitle>
          <DialogDescription>
            请选择要计入本次费用预算的采购订单，可以多选
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : availablePOs.length === 0 ? (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              该项目暂无可用的采购订单。请先创建PO订单。
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-4">
            {/* 全选按钮 */}
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={selectedIds.length === availablePOs.length && availablePOs.length > 0}
                  onCheckedChange={toggleAll}
                />
                <label className="text-sm font-medium">
                  全选 ({selectedIds.length}/{availablePOs.length})
                </label>
              </div>
              <div className="text-sm text-muted-foreground">
                已选总额: <span className="font-bold text-foreground">¥{totalSelected.toLocaleString()}</span>
              </div>
            </div>

            {/* PO列表 */}
            <div className="space-y-3">
              {availablePOs.map((po) => (
                <div
                  key={po.id}
                  className={`border rounded-lg p-4 cursor-pointer transition-all hover:border-primary ${
                    selectedIds.includes(po.id) ? 'border-primary bg-primary/5' : ''
                  }`}
                  onClick={() => togglePO(po.id)}
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={selectedIds.includes(po.id)}
                      onCheckedChange={() => togglePO(po.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{po.po_number}</span>
                          <Badge variant={po.status === 'DRAFT' ? 'outline' : 'secondary'}>
                            {po.status === 'DRAFT' ? '草稿' : po.status === 'CONFIRMED' ? '已确认' : '已完成'}
                          </Badge>
                        </div>
                        <span className="text-lg font-bold">¥{po.total_amount?.toLocaleString()}</span>
                      </div>
                      
                      <div className="text-sm text-muted-foreground mb-2">
                        供应商: {po.supplier_name}
                      </div>
                      
                      {po.items && po.items.length > 0 && (
                        <div className="text-xs text-muted-foreground">
                          包含 {po.items.length} 个产品：
                          {po.items.slice(0, 3).map((item: any, idx: number) => (
                            <span key={idx}>
                              {item.product_name} x{item.quantity}
                              {idx < Math.min(2, po.items.length - 1) ? ', ' : ''}
                            </span>
                          ))}
                          {po.items.length > 3 && ` 等${po.items.length}项`}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={selectedIds.length === 0 || loading}
          >
            确认选择 ({selectedIds.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
