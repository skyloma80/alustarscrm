"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Calculator } from "lucide-react"

interface ProfitMarginAdjusterProps {
  costPrice: number
  currentPrice: number
  onPriceChange: (newPrice: number, profitMargin: number) => void
}

export function ProfitMarginAdjuster({
  costPrice,
  currentPrice,
  onPriceChange,
}: ProfitMarginAdjusterProps) {
  const [open, setOpen] = useState(false)
  
  // 计算当前利润率
  const currentMargin = costPrice > 0 
    ? ((currentPrice - costPrice) / costPrice) * 100 
    : 0
  
  const [profitMargin, setProfitMargin] = useState(currentMargin.toFixed(1))
  const [calculatedPrice, setCalculatedPrice] = useState(currentPrice)

  const handleMarginChange = (value: string) => {
    setProfitMargin(value)
    const margin = parseFloat(value) || 0
    const newPrice = costPrice * (1 + margin / 100)
    setCalculatedPrice(Number(newPrice.toFixed(2)))
  }

  const handleApply = () => {
    const margin = parseFloat(profitMargin) || 0
    onPriceChange(calculatedPrice, margin / 100)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
          <Calculator className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>调整利润率</DialogTitle>
          <DialogDescription>
            根据成本价自动计算销售价格
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label className="text-right">成本价</Label>
            <div className="col-span-3 text-sm font-medium">
              ¥{costPrice.toFixed(2)}
            </div>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="margin" className="text-right">
              利润率 (%)
            </Label>
            <div className="col-span-3 flex items-center gap-2">
              <Input
                id="margin"
                type="number"
                value={profitMargin}
                onChange={(e) => handleMarginChange(e.target.value)}
                className="col-span-2"
                min="0"
                step="0.1"
              />
              <span className="text-sm text-muted-foreground">%</span>
            </div>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label className="text-right">销售价</Label>
            <div className="col-span-3">
              <div className="text-lg font-bold text-primary">
                ¥{calculatedPrice.toFixed(2)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                利润: ¥{(calculatedPrice - costPrice).toFixed(2)}
              </div>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            取消
          </Button>
          <Button onClick={handleApply}>应用</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
