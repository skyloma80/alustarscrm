"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Plus, Trash2, X, FileText, DollarSign, RefreshCw } from "lucide-react"
import { GlobalProfitMarginControl } from "@/components/quotation/global-profit-margin-control"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { ProductSelectDialog, type Product, type ProductSelectItem } from "@/components/product/product-select-dialog"
import { TermsSelectDialog } from "@/components/quotation/terms-select-dialog"
import { IncotermCostBreakdownV2 } from "@/components/quotation/incoterm-cost-breakdown-v2"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export interface DocumentItem {
  id: string
  product_id?: string
  product_name: string
  description?: string
  sku: string
  part_number?: string
  quantity: number
  cost_price: number
  profit_margin?: number
  unit_price: number
  total: number
  weight?: number
  volume?: number
}

export interface DocumentEditorConfig {
  mode: 'quotation' | 'order' | 'proforma_invoice'
  showCostPrice?: boolean      // 显示成本价
  showProfitMargin?: boolean   // 显示利润率
  allowEditPrice?: boolean     // 允许编辑价格
  showValidUntil?: boolean     // 显示有效期
  showOrderStatus?: boolean    // 显示订单状态
  allowEditIncoterm?: boolean  // 允许编辑贸易条款
  readonly?: boolean           // 只读模式
  title?: string               // 页面标题
}

export interface DocumentEditorData {
  documentNumber?: string
  projectId?: string
  customerId?: string
  customerName?: string
  validUntil?: string
  items: DocumentItem[]
  notes?: string
  terms?: string
  currency?: string
  exchangeRate?: number
  incoterm?: string
  costBreakdown?: Record<string, number>
  portOfLoading?: string
  portOfDestination?: string
  manualWeight?: number | null
  manualVolume?: number | null
  orderDate?: string
  expectedDeliveryDate?: string
  status?: string
}

interface UnifiedDocumentEditorProps {
  config: DocumentEditorConfig
  initialData?: DocumentEditorData
  onSave: (data: DocumentEditorData) => Promise<void>
  onCancel: () => void
  loading?: boolean
}

export function UnifiedDocumentEditor({
  config,
  initialData,
  onSave,
  onCancel,
  loading: externalLoading = false,
}: UnifiedDocumentEditorProps) {
  const supabase = createClient()
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [customerName, setCustomerName] = useState(initialData?.customerName || "")
  const [projectId, setProjectId] = useState(initialData?.projectId || "")
  const [validUntil, setValidUntil] = useState(initialData?.validUntil || "")
  
  // 默认汇率配置（作为回退方案）
  const defaultExchangeRates: { [key: string]: number } = {
    'CNY': 1.0,
    'USD': 0.14,
    'EUR': 0.13,
    'GBP': 0.11,
    'JPY': 20.5,
    'HKD': 1.09,
  }
  
  // 动态汇率（从 API 获取）
  const [exchangeRates, setExchangeRates] = useState<{ [key: string]: number }>(defaultExchangeRates)
  const [ratesLoaded, setRatesLoaded] = useState(false)

  const [items, setItems] = useState<DocumentItem[]>(initialData?.items || [])
  const [notes, setNotes] = useState(initialData?.notes || "")
  const [terms, setTerms] = useState(initialData?.terms || "")
  const [currency, setCurrency] = useState(initialData?.currency || "CNY")
  // ✅ 修复：初始化时根据货币设置正确的汇率
  const [exchangeRate, setExchangeRate] = useState(
    initialData?.exchangeRate || exchangeRates[initialData?.currency || "CNY"] || 1.0
  )
  const [incoterm, setIncoterm] = useState(initialData?.incoterm || "FOB")
  const [costBreakdown, setCostBreakdown] = useState<Record<string, number>>(initialData?.costBreakdown || {})
  const [portOfLoading, setPortOfLoading] = useState(initialData?.portOfLoading || "")
  const [portOfDestination, setPortOfDestination] = useState(initialData?.portOfDestination || "")
  const [manualWeight, setManualWeight] = useState<number | null>(initialData?.manualWeight || null)
  const [manualVolume, setManualVolume] = useState<number | null>(initialData?.manualVolume || null)
  const [orderDate, setOrderDate] = useState(initialData?.orderDate || new Date().toISOString().split('T')[0])
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(initialData?.expectedDeliveryDate || "")
  
  const [productDialogOpen, setProductDialogOpen] = useState(false)
  const [termsDialogOpen, setTermsDialogOpen] = useState(false)
  const [chinaPorts, setChinaPorts] = useState<Array<{code: string, name: string, name_cn: string}>>([])
  const [allPorts, setAllPorts] = useState<Array<{code: string, name: string, name_cn: string}>>([])

  // 获取货币符号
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

  const subtotal = items.reduce((sum, item) => sum + item.total, 0)
  const incotermTotal = Object.values(costBreakdown).reduce((sum, val) => sum + (parseFloat(String(val)) || 0), 0)
  const grandTotal = subtotal + incotermTotal

  // 计算总重量（自动计算，不考虑手动输入）
  const calculateAutoWeight = () => {
    return items.reduce((sum, item) => {
      const weight = item.weight || 0
      return sum + (weight * item.quantity)
    }, 0)
  }
  
  // 获取总重量（考虑手动输入）
  const calculateTotalWeight = () => {
    if (manualWeight !== null) return manualWeight
    return calculateAutoWeight()
  }

  // 计算总体积（自动计算，不考虑手动输入）
  const calculateAutoVolume = () => {
    return items.reduce((sum, item) => {
      const volume = item.volume || 0
      return sum + (volume * item.quantity)
    }, 0)
  }
  
  // 获取总体积（考虑手动输入）
  const calculateTotalVolume = () => {
    if (manualVolume !== null) return manualVolume
    return calculateAutoVolume()
  }

  // 加载实时汇率
  useEffect(() => {
    const fetchExchangeRates = async () => {
      try {
        console.log('🌐 获取实时汇率...')
        const response = await fetch('/api/exchange-rates')
        
        if (!response.ok) {
          throw new Error(`获取汇率失败: ${response.status}`)
        }
        
        const data = await response.json()
        
        if (data.rates) {
          setExchangeRates(data.rates)
          setRatesLoaded(true)
          
          // 更新当前汇率
          const currentCurrency = currency || 'CNY'
          const newRate = data.rates[currentCurrency] || 1.0
          setExchangeRate(newRate)
          
          console.log('✅ 汇率加载成功:', {
            source: data.source,
            cached: data.cached,
            rates: data.rates,
            updated_at: data.updated_at
          })
          
          // 显示提示
          if (!data.cached) {
            toast({
              title: "汇率已更新",
              description: `最新汇率已加载 (${new Date(data.updated_at).toLocaleString('zh-CN')})`,
              duration: 3000,
            })
          }
        }
      } catch (error) {
        console.error('❌ 获取汇率失败，使用默认汇率:', error)
        // 使用默认汇率，不中断用户操作
        setRatesLoaded(true)
      }
    }

    fetchExchangeRates()
    // 不需要定时器，数据库每天只更新一次
  }, []) // 只在组件挂载时执行一次

  // 手动刷新汇率
  const refreshExchangeRates = async () => {
    try {
      setLoading(true)
      console.log('🔄 手动刷新汇率...')
      
      // 清除缓存，强制从 API 获取最新数据
      const response = await fetch('/api/exchange-rates?force=true', {
        cache: 'no-store'
      })
      
      if (!response.ok) {
        throw new Error(`刷新汇率失败: ${response.status}`)
      }
      
      const data = await response.json()
      
      if (data.rates) {
        setExchangeRates(data.rates)
        
        // 更新当前汇率
        const currentCurrency = currency || 'CNY'
        const newRate = data.rates[currentCurrency] || 1.0
        setExchangeRate(newRate)
        
        toast({
          title: "汇率已刷新",
          description: `最新汇率已加载 (${new Date(data.updated_at).toLocaleString('zh-CN')})`,
        })
      }
    } catch (error) {
      console.error('❌ 刷新汇率失败:', error)
      toast({
        title: "刷新失败",
        description: "无法获取最新汇率，请稍后重试",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // 加载港口列表
  useEffect(() => {
    loadPorts()
  }, [])

  const loadPorts = async () => {
    try {
      const { data: chinaPorts, error: chinaError } = await supabase
        .from('ports')
        .select('code, name, name_cn')
        .eq('is_active', true)
        .eq('country', 'China')
        .order('sort_order')
      
      if (!chinaError) setChinaPorts(chinaPorts || [])
      
      const { data: internationalPorts, error: intlError } = await supabase
        .from('ports')
        .select('code, name, name_cn')
        .eq('is_active', true)
        .neq('country', 'China')
        .order('sort_order')
      
      if (!intlError) setAllPorts(internationalPorts || [])
    } catch (error) {
      console.error('Failed to load ports:', error)
      setChinaPorts([])
      setAllPorts([])
    }
  }

  const handleSelectProducts = (selectedProducts: ProductSelectItem[]) => {
    const newItems: DocumentItem[] = selectedProducts.map(product => {
      const costPrice = (product as any).cost_price || 0
      let defaultPrice = (product as any).price_with_tax || (product as any).price_without_tax || 0
      
      if (defaultPrice === 0 && costPrice > 0) {
        defaultPrice = costPrice * 1.3
      }
      
      const quantity = product.quantity || 1
      
      return {
        id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
        product_id: product.product_id,
        product_name: product.product_name,
        description: (product as any).description || "",
        sku: product.sku,
        part_number: (product as any).part_number || "",
        quantity: quantity,
        cost_price: costPrice,
        profit_margin: 0,
        unit_price: defaultPrice,
        total: quantity * defaultPrice,
        weight: (product as any).weight || 0,
        volume: (product as any).volume || 0,
      }
    })
    setItems([...items, ...newItems])
  }

  const handleRemoveProduct = (id: string) => {
    setItems(items.filter((item) => item.id !== id))
  }

  const handleItemChange = (id: string, field: keyof DocumentItem, value: string | number) => {
    setItems(
      items.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value }
          
          if (field === "unit_price" || field === "quantity") {
            updated.total = updated.quantity * updated.unit_price
          }
          
          return updated
        }
        return item
      })
    )
  }

  const handleSelectTerms = (selectedTerms: string) => {
    setTerms(selectedTerms)
  }

  const handleCurrencyChange = (newCurrency: string) => {
    if (newCurrency === currency) return

    const currentRate = exchangeRates[currency] || 1.0
    const newRate = exchangeRates[newCurrency] || 1.0
    const conversionFactor = newRate / currentRate

    const updatedItems = items.map(item => ({
      ...item,
      unit_price: item.unit_price * conversionFactor,
      total: item.quantity * (item.unit_price * conversionFactor),
    }))

    setItems(updatedItems)
    const newExchangeRate = exchangeRate * conversionFactor
    setExchangeRate(newExchangeRate)
    setCurrency(newCurrency)

    toast({
      title: "Currency Switched",
      description: `Prices converted from ${getCurrencySymbol(currency)} to ${getCurrencySymbol(newCurrency)}`,
    })
  }

  const handleSave = async () => {
    setLoading(true)
    try {
      const data: DocumentEditorData = {
        documentNumber: initialData?.documentNumber,
        projectId,
        customerId: initialData?.customerId,
        customerName,
        validUntil,
        items,
        notes,
        terms,
        currency,
        exchangeRate,
        incoterm,
        costBreakdown,
        portOfLoading,
        portOfDestination,
        manualWeight,
        manualVolume: manualVolume,
        orderDate,
        expectedDeliveryDate,
      }
      
      await onSave(data)
    } catch (error: any) {
      console.error("Error saving:", error)
      toast({
        title: "Save Failed",
        description: error?.message || "Unable to save",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const isLoading = loading || externalLoading
  const isReadonly = config.readonly || false
  const canEditPrice = config.allowEditPrice !== false

  // 自动调整textarea高度的函数
  const autoResizeTextarea = (element: HTMLTextAreaElement) => {
    if (!element) return
    element.style.height = 'auto'
    element.style.height = element.scrollHeight + 'px'
  }

  // 初始化时调整所有textarea高度
  useEffect(() => {
    const textareas = document.querySelectorAll('textarea[data-auto-resize]')
    textareas.forEach((textarea) => {
      autoResizeTextarea(textarea as HTMLTextAreaElement)
    })
  }, [items])

  return (
    <>
      <Card>
        <CardContent className="p-6 md:p-8 space-y-8">
          {/* Shipping Information */}
          <section>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-muted/20 rounded-md">
              <div>
                <Label className="text-sm">Port of Loading</Label>
                <Select value={portOfLoading} onValueChange={setPortOfLoading} disabled={isLoading || isReadonly}>
                  <SelectTrigger className="mt-1 h-9">
                    <SelectValue placeholder="Select port" />
                  </SelectTrigger>
                  <SelectContent>
                    {chinaPorts.map((port) => (
                      <SelectItem key={port.code} value={port.code}>
                        {port.name_cn} ({port.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label className="text-sm">Port of Destination</Label>
                <Select value={portOfDestination} onValueChange={setPortOfDestination} disabled={isLoading || isReadonly}>
                  <SelectTrigger className="mt-1 h-9">
                    <SelectValue placeholder="Select port" />
                  </SelectTrigger>
                  <SelectContent>
                    {allPorts.map((port) => (
                      <SelectItem key={port.code} value={port.code}>
                        {port.name_cn} ({port.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label className="text-sm">Total Weight (kg)</Label>
                  {!isReadonly && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs"
                      onClick={() => setManualWeight(manualWeight === null ? 0 : null)}
                    >
                      {manualWeight === null ? 'Manual Input' : 'Auto Calculate'}
                    </Button>
                  )}
                </div>
                <Input
                  type="number"
                  value={manualWeight !== null ? manualWeight : calculateTotalWeight()}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value)
                    setManualWeight(isNaN(value) ? 0 : value)
                  }}
                  className="mt-1 h-9"
                  disabled={isLoading || isReadonly}
                  readOnly={isReadonly || manualWeight === null}
                  placeholder="Total weight"
                  step="0.01"
                />
              </div>
              
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label className="text-sm">Total Volume (m³)</Label>
                  {!isReadonly && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs"
                      onClick={() => setManualVolume(manualVolume === null ? 0 : null)}
                    >
                      {manualVolume === null ? 'Manual Input' : 'Auto Calculate'}
                    </Button>
                  )}
                </div>
                <Input
                  type="text"
                  inputMode="decimal"
                  value={manualVolume !== null ? manualVolume : calculateTotalVolume()}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                      setManualVolume(value === '' ? 0 : parseFloat(value) || 0);
                    }
                  }}
                  onBlur={(e) => {
                    const num = parseFloat(e.target.value) || 0;
                    setManualVolume(parseFloat(num.toFixed(3)));
                  }}
                  className="mt-1 h-9"
                  disabled={isLoading || isReadonly}
                  readOnly={isReadonly || manualVolume === null}
                  step="0.001"
                  placeholder="Total volume"
                />
              </div>
            </div>
          </section>

          {/* Product Items */}
          <section>
            {/* 全局利润率控制（仅在报价单模式且显示成本价时显示） */}
            {config.mode === 'quotation' && config.showCostPrice && !isReadonly && (
              <div className="mb-6">
                <GlobalProfitMarginControl
                  items={items.map(item => ({
                    id: item.id,
                    cost_price: item.cost_price,
                    unit_price: item.unit_price
                  }))}
                  currency={currency}
                  exchangeRate={exchangeRate}
                  onApplyMargin={(updatedItems) => {
                    setItems(items.map(item => {
                      const updated = updatedItems.find(u => u.id === item.id)
                      return updated ? { ...item, unit_price: updated.unit_price } : item
                    }))
                  }}
                />
              </div>
            )}
            
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-foreground">
                {config.mode === 'quotation' ? 'Quotation Items' : config.mode === 'order' ? 'Order Items' : 'PI Items'}
              </h3>
              <div className="flex items-center gap-3">
                {/* Currency Selection */}
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  <Select value={currency} onValueChange={handleCurrencyChange} disabled={isLoading || isReadonly}>
                    <SelectTrigger className="w-28 h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD ($)</SelectItem>
                      <SelectItem value="CNY">CNY (¥)</SelectItem>
                      <SelectItem value="EUR">EUR (€)</SelectItem>
                      <SelectItem value="GBP">GBP (£)</SelectItem>
                      <SelectItem value="JPY">JPY (¥)</SelectItem>
                      <SelectItem value="HKD">HKD (HK$)</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  {/* 汇率显示 */}
                  {currency !== 'CNY' && (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge variant="outline" className="text-xs">
                            1 CNY = {exchangeRate.toFixed(4)} {currency}
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>当前汇率 (CNY → {currency})</p>
                          <p className="text-xs text-muted-foreground">
                            {ratesLoaded ? '实时汇率已加载' : '使用默认汇率'}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                  
                  {/* 刷新汇率按钮 */}
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={refreshExchangeRates}
                          disabled={isLoading || isReadonly}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>刷新汇率</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                {!isReadonly && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setProductDialogOpen(true)}
                    disabled={isLoading}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Product
                  </Button>
                )}
              </div>
            </div>

            <div className="border rounded-md overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-b bg-muted/30 hover:bg-muted/30">
                    <TableHead className="w-[4%] h-10 px-2 text-center">#</TableHead>
                    <TableHead className="w-[14%] h-10 px-2">Product Name</TableHead>
                    <TableHead className="w-[20%] h-10 px-2">Description</TableHead>
                    <TableHead className="w-[12%] h-10 px-2">Part Number</TableHead>
                    <TableHead className="w-[8%] h-10 px-2 text-right">Quantity</TableHead>
                    {config.showCostPrice && (
                      <TableHead className="w-[12%] h-10 px-2 text-right">Cost Price</TableHead>
                    )}
                    <TableHead className="w-[12%] h-10 px-2 text-right">Unit Price</TableHead>
                    <TableHead className="w-[13%] h-10 px-2 text-right">Total</TableHead>
                    {!isReadonly && <TableHead className="w-[5%] h-10 px-2 text-center"></TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.length > 0 ? (
                    items.map((item, index) => (
                      <TableRow key={item.id} className="border-b hover:bg-muted/50">
                        <TableCell className="py-3 px-2 align-top text-center text-muted-foreground">
                          {index + 1}
                        </TableCell>
                        <TableCell className="py-3 px-2 align-top">
                          <Input
                            type="text"
                            value={item.product_name}
                            onChange={(e) => handleItemChange(item.id, "product_name", e.target.value)}
                            placeholder="Product Name"
                            className="w-full border-0 focus-visible:ring-1 h-8 text-sm bg-transparent"
                            disabled={isLoading || isReadonly}
                            readOnly={isReadonly}
                          />
                        </TableCell>
                        <TableCell className="py-3 px-2 align-top">
                          {isReadonly ? (
                            <div className="text-sm p-2 min-h-[40px] whitespace-pre-wrap">
                              {item.description || '-'}
                            </div>
                          ) : (
                            <Textarea
                              value={item.description || ''}
                              onChange={(e) => {
                                handleItemChange(item.id, "description", e.target.value)
                                autoResizeTextarea(e.target)
                              }}
                              placeholder="Description (optional)"
                              className="w-full border-0 focus-visible:ring-1 text-sm min-h-[40px] resize-none p-2 bg-transparent overflow-hidden"
                              disabled={isLoading}
                              rows={1}
                              data-auto-resize="true"
                            />
                          )}
                        </TableCell>
                        <TableCell className="py-3 px-2 align-top">
                          <Input
                            type="text"
                            value={item.part_number || ''}
                            onChange={(e) => handleItemChange(item.id, "part_number", e.target.value)}
                            placeholder="Part Number"
                            className="w-full border-0 focus-visible:ring-1 text-sm font-mono h-8 bg-transparent"
                            disabled={isLoading || isReadonly}
                            readOnly={isReadonly}
                          />
                        </TableCell>
                        <TableCell className="py-3 px-2 align-top">
                          <Input
                            type="text"
                            inputMode="numeric"
                            value={item.quantity}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (value === '' || /^[1-9]\d*$/.test(value)) {
                                handleItemChange(item.id, "quantity", value);
                              }
                            }}
                            className="w-full border-0 focus-visible:ring-1 text-right h-8 text-sm bg-transparent"
                            disabled={isLoading || isReadonly}
                            readOnly={isReadonly}
                          />
                        </TableCell>
                        {config.showCostPrice && (
                          <TableCell className="py-3 px-2 align-top">
                            <div className="relative">
                              <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">¥</span>
                              <Input
                                type="text"
                                inputMode="decimal"
                                value={item.cost_price}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                    handleItemChange(item.id, "cost_price", value);
                                  }
                                }}
                                onBlur={(e) => {
                                  const num = parseFloat(e.target.value) || 0;
                                  handleItemChange(item.id, "cost_price", parseFloat(num.toFixed(2)));
                                }}
                                className="w-full pl-6 border-0 focus-visible:ring-1 text-right text-sm h-8 bg-transparent"
                                disabled={isLoading || isReadonly}
                                readOnly={isReadonly}
                              />
                            </div>
                          </TableCell>
                        )}
                        <TableCell className="py-3 px-2 align-top">
                          <div className="relative">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                              {getCurrencySymbol(currency)}
                            </span>
                            <Input
                              type="text"
                              inputMode="decimal"
                              value={item.unit_price}
                              onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                  handleItemChange(item.id, "unit_price", value);
                                }
                              }}
                              onBlur={(e) => {
                                const num = parseFloat(e.target.value) || 0;
                                handleItemChange(item.id, "unit_price", parseFloat(num.toFixed(2)));
                              }}
                              className="w-full pl-6 border-0 focus-visible:ring-1 text-right text-sm font-medium h-8 bg-transparent"
                              disabled={isLoading || isReadonly || !canEditPrice}
                              readOnly={isReadonly || !canEditPrice}
                            />
                          </div>
                        </TableCell>
                        <TableCell className="py-3 px-2 align-top text-right text-sm font-medium">
                          {getCurrencySymbol(currency)}{item.total.toFixed(2)}
                        </TableCell>
                        {!isReadonly && (
                          <TableCell className="py-3 px-2 align-top text-center">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleRemoveProduct(item.id)}
                              disabled={isLoading}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={config.showCostPrice ? 9 : 8} className="text-center py-8 text-muted-foreground">
                        No products yet.{!isReadonly && ' Click "Add Product" to start.'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </section>

          {/* Subtotal */}
          <section className="flex justify-end mb-6">
            <div className="w-full md:w-1/3">
              <div className="flex justify-between py-2 border-t">
                <span className="text-muted-foreground">Subtotal:</span>
                <span className="font-medium">{getCurrencySymbol(currency)}{subtotal.toFixed(2)}</span>
              </div>
            </div>
          </section>

          {/* Incoterm & Costs */}
          {config.allowEditIncoterm !== false && (
            <section>
              <IncotermCostBreakdownV2
                incoterm={incoterm}
                currency={currency}
                costBreakdown={costBreakdown}
                onIncotermChange={setIncoterm}
                onCostChange={setCostBreakdown}
                disabled={isLoading || isReadonly}
                portOfLoading={(() => {
                  const port = chinaPorts.find(p => p.code === portOfLoading)
                  return port ? `${port.code} (${port.name_cn})` : portOfLoading
                })()}
                portOfDestination={(() => {
                  const port = allPorts.find(p => p.code === portOfDestination)
                  return port ? `${port.code} (${port.name_cn || port.name})` : portOfDestination
                })()}
                totalWeight={calculateTotalWeight()}
                totalVolume={calculateTotalVolume()}
              />
            </section>
          )}

          {/* Grand Total */}
          <section className="flex justify-end">
            <div className="w-full md:w-1/3 space-y-2">
              <div className="pt-2 mt-2">
                <div className="flex justify-between font-semibold">
                  <span>
                    {config.mode === 'quotation' ? 'Quotation Total:' : config.mode === 'order' ? 'Order Total:' : 'PI Total:'}
                  </span>
                  <span className="text-lg">{getCurrencySymbol(currency)}{grandTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Notes and Terms */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="notes" className="text-sm font-medium">
                Internal Notes
              </Label>
              <Textarea
                id="notes"
                placeholder="Internal notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={isLoading || isReadonly}
                readOnly={isReadonly}
                className="min-h-[120px]"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="terms" className="text-sm font-medium">
                  Terms & Conditions
                </Label>
                {!isReadonly && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setTermsDialogOpen(true)}
                    disabled={isLoading}
                    className="h-7 text-xs"
                  >
                    <FileText className="mr-1 h-3 w-3" />
                    Import Template
                  </Button>
                )}
              </div>
              <Textarea
                id="terms"
                placeholder="Payment terms, delivery terms, etc..."
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                disabled={isLoading || isReadonly}
                readOnly={isReadonly}
                className="min-h-[120px]"
              />
            </div>
          </section>

          {/* Valid Until (Quotation only) */}
          {config.showValidUntil && (
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex flex-col">
                <Label className="text-sm font-medium pb-2">
                  Valid Until
                </Label>
                <Input
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  disabled={isLoading || isReadonly}
                  readOnly={isReadonly}
                />
              </div>
            </section>
          )}

          {/* Action Buttons */}
          {!isReadonly && (
            <section className="flex justify-end space-x-3 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSave}
                disabled={isLoading || items.length === 0}
              >
                {isLoading ? "Saving..." : "Save"}
              </Button>
            </section>
          )}
        </CardContent>
      </Card>

      {/* Product Selection Dialog */}
      {!isReadonly && (
        <>
          <ProductSelectDialog
            open={productDialogOpen}
            onOpenChange={setProductDialogOpen}
            onSelectProducts={handleSelectProducts}
            projectId={projectId}
            excludeItems={items}
            title={`Select ${config.mode === 'quotation' ? 'Quotation' : config.mode === 'order' ? 'Order' : 'PI'} Products`}
            description="Select products from the product library to add."
            showChinese={true}
            transformProduct={(product: Product) => ({
              product_id: product.id,
              product_name: product.name_cn || product.name,
              sku: product.sku,
              part_number: product.part_number || "",
              quantity: product.moq || 1,
              unit: product.unit || 'pcs',
              cost_price: (product as any).cost_price || 0,
              price: (product as any).price_with_tax || (product as any).price_without_tax || 0,
            })}
          />

          <TermsSelectDialog
            open={termsDialogOpen}
            onOpenChange={setTermsDialogOpen}
            onSelectTerms={handleSelectTerms}
          />
        </>
      )}
    </>
  )
}
