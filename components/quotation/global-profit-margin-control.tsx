"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Calculator, RefreshCw } from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface GlobalProfitMarginControlProps {
  items: Array<{
    id: string
    cost_price?: number
    unit_price: number
  }>
  onApplyMargin: (items: Array<{ id: string; unit_price: number }>) => void
}

export function GlobalProfitMarginControl({
  items,
  onApplyMargin,
}: GlobalProfitMarginControlProps) {
  const [profitMargin, setProfitMargin] = useState("20")
  
  // 计算有多少产品有成本价
  const itemsWithCost = items.filter(item => item.cost_price && item.cost_price > 0)
  const totalItems = items.length

  const handleApplyToAll = () => {
    const margin = parseFloat(profitMargin) / 100 || 0
    
    const updatedItems = items.map(item => {
      if (item.cost_price && item.cost_price > 0) {
        // 有成本价，根据利润率计算
        const newPrice = item.cost_price * (1 + margin)
        return {
          id: item.id,
          unit_price: Number(newPrice.toFixed(2))
        }
      } else {
        // 没有成本价，保持原价
        return {
          id: item.id,
          unit_price: item.unit_price
        }
      }
    })

    onApplyMargin(updatedItems)
  }

  // 计算应用后的总影响
  const calculateImpact = () => {
    const margin = parseFloat(profitMargin) / 100 || 0
    let totalCost = 0
    let totalNewRevenue = 0
    
    itemsWithCost.forEach(item => {
      if (item.cost_price) {
        totalCost += item.cost_price
        totalNewRevenue += item.cost_price * (1 + margin)
      }
    })
    
    return {
      totalCost,
      totalNewRevenue,
      totalProfit: totalNewRevenue - totalCost
    }
  }

  const impact = calculateImpact()

  return (
    <Card className="border-dashed">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Calculator className="h-4 w-4" />
              批量利润率调整
            </CardTitle>
            <CardDescription className="text-xs mt-1">
              根据成本价统一设置利润率，快速调整销售价格
            </CardDescription>
          </div>
          <Badge variant="secondary" className="text-xs">
            {itemsWithCost.length}/{totalItems} 产品有成本价
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="global-margin" className="text-sm">
              统一利润率 (%)
            </Label>
            <div className="flex gap-2">
              <Input
                id="global-margin"
                type="number"
                value={profitMargin}
                onChange={(e) => setProfitMargin(e.target.value)}
                className="flex-1"
                min="0"
                step="1"
                placeholder="20"
              />
              <Button 
                onClick={handleApplyToAll}
                disabled={itemsWithCost.length === 0}
                className="whitespace-nowrap"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                应用到全部
              </Button>
            </div>
          </div>

          {itemsWithCost.length > 0 && (
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">预计影响</Label>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-muted/50 rounded p-2">
                  <div className="text-muted-foreground mb-1">成本</div>
                  <div className="font-medium">¥{impact.totalCost.toFixed(2)}</div>
                </div>
                <div className="bg-muted/50 rounded p-2">
                  <div className="text-muted-foreground mb-1">收入</div>
                  <div className="font-medium text-primary">¥{impact.totalNewRevenue.toFixed(2)}</div>
                </div>
                <div className="bg-muted/50 rounded p-2">
                  <div className="text-muted-foreground mb-1">利润</div>
                  <div className="font-medium text-green-600">¥{impact.totalProfit.toFixed(2)}</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {itemsWithCost.length === 0 && (
          <div className="text-sm text-muted-foreground bg-amber-50 dark:bg-amber-950/20 p-3 rounded-md border border-amber-200 dark:border-amber-900">
            ⚠️ 当前没有产品有成本价，请先添加产品或从 RFQ 转换报价单以获取成本信息
          </div>
        )}

        {itemsWithCost.length > 0 && itemsWithCost.length < totalItems && (
          <div className="text-xs text-muted-foreground bg-blue-50 dark:bg-blue-950/20 p-2 rounded border border-blue-200 dark:border-blue-900">
            💡 提示：只有 {itemsWithCost.length} 个产品有成本价，其他产品的价格将保持不变
          </div>
        )}

        <div className="text-xs text-muted-foreground pt-2 border-t">
          ℹ️ 应用利润率后，您仍然可以手动调整单个产品的价格
        </div>
      </CardContent>
    </Card>
  )
}
