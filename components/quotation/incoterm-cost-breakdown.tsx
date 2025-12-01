"use client"

import { useState, useEffect } from "react"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { createClient } from "@/lib/supabase/client"
import { FreightQuoteDialog } from "./freight-quote-dialog"
import { MessageSquare } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface CostItem {
  key: string
  label: string
  label_en: string
  required: boolean
  category: 'domestic' | 'international' | 'destination' | 'optional'
}

interface IncotermTemplate {
  items: CostItem[]
}

interface CostBreakdownProps {
  incoterm: string
  currency: string
  costBreakdown: Record<string, number>
  onIncotermChange: (incoterm: string) => void
  onCostChange: (costs: Record<string, number>) => void
  disabled?: boolean
}

const CATEGORY_LABELS = {
  domestic: '国内费用',
  international: '国际费用',
  destination: '目的地费用',
  optional: '可选费用'
}

const CATEGORY_COLORS = {
  domestic: 'bg-green-100 text-green-800',
  international: 'bg-purple-100 text-purple-800',
  destination: 'bg-orange-100 text-orange-800',
  optional: 'bg-gray-100 text-gray-800'
}

export function IncotermCostBreakdown({
  incoterm,
  currency,
  costBreakdown,
  onIncotermChange,
  onCostChange,
  disabled = false
}: CostBreakdownProps) {
  const [template, setTemplate] = useState<IncotermTemplate | null>(null)
  const [loading, setLoading] = useState(false)
  const [quoteDialogOpen, setQuoteDialogOpen] = useState(false)
  const [selectedCostItem, setSelectedCostItem] = useState<{ key: string; label: string } | null>(null)

  const supabase = createClient()
  const { toast } = useToast()

  // 加载Incoterm模板
  useEffect(() => {
    loadTemplate(incoterm)
  }, [incoterm])

  const loadTemplate = async (incotermCode: string) => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('incoterm_cost_templates')
        .select('cost_items')
        .eq('incoterm_code', incotermCode)
        .single()

      if (error) {
        console.error('Failed to load template:', error)
        setTemplate(null)
        return
      }

      if (data && data.cost_items) {
        setTemplate(data.cost_items as IncotermTemplate)
      }
    } catch (error) {
      console.error('Error loading template:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCostItemChange = (key: string, value: number) => {
    const newCosts = { ...costBreakdown, [key]: value }
    onCostChange(newCosts)
  }

  const getCurrencySymbol = (curr: string) => {
    const symbols: { [key: string]: string } = {
      'USD': '$',
      'CNY': '¥',
      'EUR': '€',
      'GBP': '£',
      'JPY': '¥',
      'HKD': 'HK$',
    }
    return symbols[curr] || curr
  }

  // 计算总费用
  const calculateTotal = () => {
    return Object.values(costBreakdown).reduce((sum, value) => sum + (value || 0), 0)
  }

  // 按类别分组费用项
  const groupedItems = template?.items.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = []
    }
    acc[item.category].push(item)
    return acc
  }, {} as Record<string, CostItem[]>) || {}

  return (
    <>
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>贸易条款与费用明细</CardTitle>
            <CardDescription>
              根据选择的Incoterm自动显示相应的费用项
            </CardDescription>
          </div>
          <div className="text-right">
            <div className="text-sm text-muted-foreground">总费用</div>
            <div className="text-2xl font-bold text-primary">
              {getCurrencySymbol(currency)}{calculateTotal().toFixed(2)}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Incoterm 选择 */}
        <div>
          <Label htmlFor="incoterm" className="text-sm font-medium">
            国际贸易术语 (Incoterm 2020) <span className="text-destructive">*</span>
          </Label>
          <Select value={incoterm} onValueChange={onIncotermChange} disabled={disabled}>
            <SelectTrigger id="incoterm" className="mt-2">
              <SelectValue placeholder="选择贸易条款" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="EXW">EXW - 工厂交货</SelectItem>
              <SelectItem value="FOB">FOB - 离岸价（船上交货）</SelectItem>
              <SelectItem value="CFR">CFR - 成本加运费</SelectItem>
              <SelectItem value="CIF">CIF - 成本、保险费加运费</SelectItem>
              <SelectItem value="CIP">CIP - 运费和保险费付至</SelectItem>
              <SelectItem value="DAP">DAP - 目的地交货</SelectItem>
              <SelectItem value="DDP">DDP - 完税后交货</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground mt-1">
            不同的贸易条款决定了责任和费用的划分
          </p>
        </div>

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            加载费用项模板...
          </div>
        ) : template ? (
          <div className="space-y-6">
            {Object.entries(groupedItems).map(([category, items]) => (
              <div key={category}>
                <div className="flex items-center gap-2 mb-3">
                  <h4 className="text-sm font-semibold">
                    {CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS]}
                  </h4>
                  <Badge variant="outline" className={CATEGORY_COLORS[category as keyof typeof CATEGORY_COLORS]}>
                    {items.length} 项
                  </Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {items.map((item) => (
                    <div key={item.key} className="space-y-2">
                      <Label htmlFor={item.key} className="text-sm">
                        {item.label}
                        {item.required && <span className="text-destructive ml-1">*</span>}
                      </Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <span className="absolute left-3 top-2.5 text-sm text-muted-foreground">
                            {getCurrencySymbol(currency)}
                          </span>
                          <Input
                            id={item.key}
                            type="number"
                            min="0"
                            step="0.01"
                            value={costBreakdown[item.key] || ''}
                            onChange={(e) => handleCostItemChange(item.key, parseFloat(e.target.value) || 0)}
                            placeholder="0.00"
                            className="pl-8"
                            disabled={disabled}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => {
                            setSelectedCostItem({ key: item.key, label: item.label })
                            setQuoteDialogOpen(true)
                          }}
                          disabled={disabled}
                          title="向物流服务商询价"
                        >
                          <MessageSquare className="h-4 w-4" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">{item.label_en}</p>
                    </div>
                  ))}
                </div>
                {category !== 'optional' && <Separator className="mt-4" />}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            请选择Incoterm以加载费用项模板
          </div>
        )}

        {/* 费用说明 */}
        {template && (
          <div className="bg-muted/50 p-4 rounded-lg">
            <h4 className="text-sm font-semibold mb-2">💡 {incoterm} 费用说明</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {incoterm === 'EXW' && '卖方仅需在工厂交货，买方承担所有运输费用和风险'}
              {incoterm === 'FOB' && '卖方负责到装运港并装船，买方承担海运及后续费用'}
              {incoterm === 'CFR' && '卖方支付到目的港的运费，但风险在装船时转移'}
              {incoterm === 'CIF' && '卖方支付运费和保险费，最常用的海运贸易术语'}
              {incoterm === 'CIP' && '适用于任何运输方式，卖方支付运费和保险费'}
              {incoterm === 'DAP' && '卖方负责到目的地交货，不包括卸货和进口清关'}
              {incoterm === 'DDP' && '卖方承担最大责任，包括关税和所有费用'}
            </p>
          </div>
        )}
      </CardContent>
    </Card>

    {/* 询价对话框 */}
    {selectedCostItem && (
      <FreightQuoteDialog
        open={quoteDialogOpen}
        onOpenChange={setQuoteDialogOpen}
        costItemLabel={selectedCostItem.label}
        costItemKey={selectedCostItem.key}
        onQuoteReceived={(quote) => {
          handleCostItemChange(selectedCostItem.key, quote.amount)
          setQuoteDialogOpen(false)
        }}
      />
    )}
    </>
  )
}
