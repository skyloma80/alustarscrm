"use client"

import { useState, useEffect } from "react"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { createClient } from "@/lib/supabase/client"
import { MessageSquare, Ship, FileCheck } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { ServiceInquiryDialogV2 } from "./service-inquiry-dialog-v2"

interface CostItem {
  key: string
  label: string
  label_en: string
  required: boolean
  serviceType: 'freight' | 'customs' | 'insurance'  // 服务商类型
}

interface ServiceGroup {
  type: 'freight' | 'customs' | 'insurance'
  label: string
  icon: any
  items: CostItem[]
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
  showInquiryButton?: boolean  // 是否显示询价按钮，默认为 true
  // 从报价单传递的物流信息
  portOfLoading?: string
  portOfDestination?: string
  totalWeight?: number
  totalVolume?: number
}

const INCOTERM_OPTIONS = [
  { value: 'EXW', label: 'EXW - 工厂交货' },
  { value: 'FOB', label: 'FOB - 离岸价' },
  { value: 'CFR', label: 'CFR - 成本加运费' },
  { value: 'CIF', label: 'CIF - 成本、保险费加运费' },
  { value: 'CIP', label: 'CIP - 运费和保险费付至' },
  { value: 'DAP', label: 'DAP - 目的地交货' },
  { value: 'DDP', label: 'DDP - 完税后交货' },
]

export function IncotermCostBreakdownV2({
  incoterm,
  currency,
  costBreakdown,
  onIncotermChange,
  onCostChange,
  disabled = false,
  showInquiryButton = true,
  portOfLoading,
  portOfDestination,
  totalWeight,
  totalVolume
}: CostBreakdownProps) {
  const [template, setTemplate] = useState<IncotermTemplate | null>(null)
  const [loading, setLoading] = useState(false)
  const [inquiryDialogOpen, setInquiryDialogOpen] = useState(false)
  const [selectedServiceType, setSelectedServiceType] = useState<'freight' | 'customs' | 'insurance'>('freight')
  const [selectedServiceLabel, setSelectedServiceLabel] = useState('')
  const [selectedCostItems, setSelectedCostItems] = useState<CostItem[]>([])
  
  const supabase = createClient()
  const { toast } = useToast()

  // 调试：输出状态
  useEffect(() => {
    console.log('询价对话框状态:', {
      inquiryDialogOpen,
      disabled,
      portOfLoading,
      portOfDestination,
      totalWeight,
      totalVolume
    })
  }, [inquiryDialogOpen, disabled, portOfLoading, portOfDestination, totalWeight, totalVolume])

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

      // 为每个费用项添加服务商类型
      const itemsWithServiceType = data.cost_items.items.map((item: any) => ({
        ...item,
        serviceType: getServiceType(item.key)
      }))

      setTemplate({ items: itemsWithServiceType })
    } catch (error) {
      console.error('Error loading template:', error)
      setTemplate(null)
    } finally {
      setLoading(false)
    }
  }

  // 根据费用项key确定服务商类型
  const getServiceType = (key: string): 'freight' | 'customs' | 'insurance' => {
    if (key.includes('customs') || key.includes('clearance')) {
      return 'customs'
    }
    if (key.includes('insurance')) {
      return 'insurance'
    }
    return 'freight'
  }

  const handleCostItemChange = (key: string, value: number) => {
    onCostChange({
      ...costBreakdown,
      [key]: value
    })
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

  const calculateTotal = () => {
    return Object.values(costBreakdown).reduce((sum, value) => sum + (value || 0), 0)
  }

  // 按服务商类型分组费用项
  const groupByServiceType = (): ServiceGroup[] => {
    if (!template) return []

    const groups: { [key: string]: CostItem[] } = {
      freight: [],
      customs: [],
      insurance: []
    }

    template.items.forEach(item => {
      groups[item.serviceType].push(item)
    })

    const serviceGroups: ServiceGroup[] = []
    
    if (groups.freight.length > 0) {
      serviceGroups.push({
        type: 'freight',
        label: '物流服务',
        icon: Ship,
        items: groups.freight
      })
    }
    
    if (groups.customs.length > 0) {
      serviceGroups.push({
        type: 'customs',
        label: '报关服务',
        icon: FileCheck,
        items: groups.customs
      })
    }
    
    if (groups.insurance.length > 0) {
      serviceGroups.push({
        type: 'insurance',
        label: '保险服务',
        icon: Ship,
        items: groups.insurance
      })
    }

    return serviceGroups
  }

  const handleQuoteClick = (group: ServiceGroup) => {
    console.log('点击询价按钮:', group)
    setSelectedServiceType(group.type)
    setSelectedServiceLabel(group.label)
    setSelectedCostItems(group.items)
    setInquiryDialogOpen(true)
    console.log('对话框应该打开了')
  }

  const serviceGroups = groupByServiceType()
  
  // 调试：输出服务组
  console.log('服务分组:', serviceGroups)

  return (
    <>
      <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>贸易条款与费用明细</CardTitle>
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
        {/* Incoterm 选择器 */}
        <div>
          <Label className="text-sm font-medium">贸易条款 (Incoterm)</Label>
          <Select value={incoterm} onValueChange={onIncotermChange} disabled={disabled}>
            <SelectTrigger className="mt-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INCOTERM_OPTIONS.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Separator />

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            加载费用项模板...
          </div>
        ) : template && serviceGroups.length > 0 ? (
          <div className="space-y-6">
            {serviceGroups.map((group) => (
              <div key={group.type} className="border rounded-lg p-4">
                {/* 服务组标题和询价按钮 */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <group.icon className="h-5 w-5 text-primary" />
                    <h4 className="font-semibold">{group.label}</h4>
                    <Badge variant="outline">{group.items.length} 项</Badge>
                  </div>
                  {showInquiryButton && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuoteClick(group)}
                      disabled={disabled}
                    >
                      <MessageSquare className="mr-2 h-4 w-4" />
                      询价
                    </Button>
                  )}
                </div>

                {/* 费用项输入 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {group.items.map((item) => (
                    <div key={item.key} className="space-y-2">
                      <Label htmlFor={item.key} className="text-sm">
                        {item.label}
                        {item.required && <span className="text-destructive ml-1">*</span>}
                      </Label>
                      <div className="relative">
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
                      <p className="text-xs text-muted-foreground">{item.label_en}</p>
                    </div>
                  ))}
                </div>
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
      <ServiceInquiryDialogV2
        open={inquiryDialogOpen}
        onOpenChange={setInquiryDialogOpen}
        serviceType={selectedServiceType}
        serviceLabel={selectedServiceLabel}
        costItems={selectedCostItems}
        portOfLoading={portOfLoading}
        portOfDestination={portOfDestination}
        totalWeight={totalWeight}
        totalVolume={totalVolume}
        currency={currency}
      />
    </>
  )
}
