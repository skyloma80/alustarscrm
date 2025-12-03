"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ArrowLeft, Plus, Trash2, FileText, DollarSign } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth-provider"
import { ProductSelectDialog, type Product, type ProductSelectItem } from "@/components/product/product-select-dialog"
import { TermsSelectDialog } from "@/components/quotation/terms-select-dialog"
import { IncotermCostBreakdownV2 } from "@/components/quotation/incoterm-cost-breakdown-v2"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface ProductItem {
  id: string
  product_id?: string  // 产品ID，用于获取成本
  product_name: string
  description?: string  // 产品描述
  sku: string
  part_number?: string  // Part Number
  quantity: number
  cost_price: number  // 成本价
  profit_margin: number  // 利润率（百分比）
  unit_price: number  // 销售单价
  total: number
}

export default function EditQuotationPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const { toast } = useToast()
  const { user } = useAuth()

  const [loading, setLoading] = useState(false)
  const [quotationNumber, setQuotationNumber] = useState("")
  const [projectId, setProjectId] = useState("")
  const [customerId, setCustomerId] = useState("")
  const [customerName, setCustomerName] = useState("")
  const [validUntil, setValidUntil] = useState<string>("")
  const [items, setItems] = useState<ProductItem[]>([])
  const [notes, setNotes] = useState("")
  const [terms, setTerms] = useState("")
  const [currency, setCurrency] = useState("USD")
  const [exchangeRate, setExchangeRate] = useState(1.0)
  const [originalCurrency, setOriginalCurrency] = useState("USD")
  const [productDialogOpen, setProductDialogOpen] = useState(false)
  const [termsDialogOpen, setTermsDialogOpen] = useState(false)
  const [incoterm, setIncoterm] = useState("FOB") // 贸易条款
  const [costBreakdown, setCostBreakdown] = useState<Record<string, number>>({}) // 费用明细
  const [portOfLoading, setPortOfLoading] = useState("") // 起运港
  const [portOfDestination, setPortOfDestination] = useState("") // 目的港
  const [chinaPorts, setChinaPorts] = useState<Array<{code: string, name: string, name_cn: string}>>([]) // 中国港口
  const [allPorts, setAllPorts] = useState<Array<{code: string, name: string, name_cn: string}>>([]) // 所有港口
  const [manualWeight, setManualWeight] = useState<number | null>(null) // 手动输入的重量
  const [manualVolume, setManualVolume] = useState<number | null>(null) // 手动输入的体积

  // 常用汇率（相对于CNY）
  const exchangeRates: { [key: string]: number } = {
    'CNY': 1.0,
    'USD': 0.14,  // 1 CNY = 0.14 USD
    'EUR': 0.13,  // 1 CNY = 0.13 EUR
    'GBP': 0.11,  // 1 CNY = 0.11 GBP
    'JPY': 20.5,  // 1 CNY = 20.5 JPY
    'HKD': 1.09,  // 1 CNY = 1.09 HKD
  }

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
  
  // 计算总重量（自动计算或使用手动值）
  const calculateTotalWeight = () => {
    if (manualWeight !== null) {
      return manualWeight
    }
    return items.reduce((sum, item) => {
      const weight = (item as any).weight || 0
      return sum + (weight * item.quantity)
    }, 0)
  }
  
  // 计算总体积（自动计算或使用手动值）
  const calculateTotalVolume = () => {
    if (manualVolume !== null) {
      return manualVolume
    }
    return items.reduce((sum, item) => {
      const volume = (item as any).volume || 0
      return sum + (volume * item.quantity)
    }, 0)
  }

  useEffect(() => {
    if (params?.id) {
      loadQuotation()
    }
  }, [params?.id])

  // 调试：监控货币状态变化
  useEffect(() => {
    console.log('💰 货币状态更新:', {
      当前currency值: currency,
      客户名称: customerName,
      是否加载中: loading,
      时间戳: new Date().toLocaleTimeString()
    })
  }, [currency, customerName, loading])
  
  // 在组件挂载时输出初始状态
  useEffect(() => {
    console.log('🔧 组件初始化:', {
      初始currency: currency,
      初始customerName: customerName
    })
  }, [])

  // 加载港口列表
  useEffect(() => {
    loadPorts()
  }, [])

  const loadPorts = async () => {
    try {
      // 加载中国港口（用于起运港）
      const { data: chinaPorts, error: chinaError } = await supabase
        .from('ports')
        .select('code, name, name_cn')
        .eq('is_active', true)
        .eq('country', 'China')
        .order('sort_order')
      
      if (chinaError) throw chinaError
      setChinaPorts(chinaPorts || [])
      
      // 加载国际港口（用于目的港，排除中国）
      const { data: internationalPorts, error: intlError } = await supabase
        .from('ports')
        .select('code, name, name_cn')
        .eq('is_active', true)
        .neq('country', 'China')  // 排除中国港口
        .order('sort_order')
      
      if (intlError) throw intlError
      setAllPorts(internationalPorts || [])
    } catch (error) {
      console.error('Failed to load ports:', error)
      // 如果加载失败，设置空数组，不影响其他功能
      setChinaPorts([])
      setAllPorts([])
    }
  }

  const loadQuotation = async () => {
    setLoading(true)
    try {
      const { data: quotation, error: quotationError } = await supabase
        .from("quotations")
        .select("*")
        .eq("id", params?.id as string)
        .single()

      if (quotationError) throw quotationError

      const { data: itemsData, error: itemsError } = await supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", params?.id as string)
        .order("sort_order")

      if (itemsError) throw itemsError
      
      console.log('📋 从quotation_items加载的原始数据:', itemsData)
      console.log('🔑 提取的product_ids:', itemsData?.map(item => ({
        product_name: item.product_name,
        product_id: item.product_id,
        has_product_id: !!item.product_id
      })))

      setQuotationNumber(quotation.quotation_number)
      setProjectId(quotation.project_id)
      setCustomerId(quotation.customer_id)
      setCustomerName(quotation.customer_name)
      setValidUntil(quotation.expired_at ? new Date(quotation.expired_at).toISOString().split("T")[0] : "")
      setNotes(quotation.notes || "")
      setTerms(quotation.terms_and_conditions || "")
      
      // 调试：输出货币信息
      const loadedCurrency = quotation.currency || "USD"
      console.log('📍 加载报价单货币:', {
        从数据库读取: quotation.currency,
        将设置为: loadedCurrency,
        客户名称: quotation.customer_name,
        报价单ID: quotation.id,
        完整quotation对象: quotation
      })
      
      setCurrency(loadedCurrency)
      setOriginalCurrency(quotation.currency || "USD")
      setExchangeRate(quotation.exchange_rate || 1.0)
      setIncoterm(quotation.incoterm || "FOB")
      setCostBreakdown(quotation.cost_breakdown || {})
      setPortOfLoading(quotation.port_of_loading || "")
      setPortOfDestination(quotation.port_of_destination || "")
      setManualWeight(quotation.total_weight || null)
      setManualVolume(quotation.total_volume || null)

      // 获取产品SKU、Part Number和成本信息
      const productIds = itemsData.map(item => item.product_id).filter(Boolean)
      const skus = itemsData.map(item => {
        if (item.cost_info && typeof item.cost_info === 'object') {
          return item.cost_info.sku
        }
        return null
      }).filter(Boolean)
      
      let productsMap: { [key: string]: any } = {}
      let costsMap: { [key: string]: any } = {}
      
      console.log('📦 加载产品数据:', {
        通过product_id加载: productIds,
        通过SKU加载: skus
      })
      
      // 优先通过product_id加载，如果没有则通过SKU加载
      if (productIds.length > 0 || skus.length > 0) {
        // 获取产品SKU、Part Number、描述、重量和体积
        let query = supabase
          .from('products')
          .select('id, sku, part_number, description, weight, volume')
        
        if (productIds.length > 0) {
          query = query.or(`id.in.(${productIds.join(',')}),sku.in.(${skus.join(',')})`)
        } else {
          query = query.in('sku', skus)
        }
        
        const { data: products, error: productsError } = await query
        
        console.log('🔍 加载产品信息:', {
          productIds,
          products,
          error: productsError
        })
        
        if (products) {
          // 同时按ID和SKU建立映射
          productsMap = products.reduce((acc, p) => {
            acc[p.id] = p  // 按ID映射
            acc[p.sku] = p  // 按SKU映射
            return acc
          }, {} as { [key: string]: any })
          console.log('📦 产品映射表(支持ID和SKU查询):', productsMap)
        }

        // 获取产品最新成本价
        const { data: costs } = await supabase
          .from('product_cost_history')
          .select('product_id, unit_cost, currency')
          .in('product_id', productIds)
          .eq('is_active', true)
        
        if (costs) {
          costsMap = costs.reduce((acc, c) => ({ ...acc, [c.product_id]: c }), {})
        }
      }

      const loadedItems = itemsData.map((item) => {
        // 优先通过product_id查找，如果没有则通过SKU查找
        let product = null
        if (item.product_id && productsMap[item.product_id]) {
          product = productsMap[item.product_id]
        } else if (item.cost_info && typeof item.cost_info === 'object' && item.cost_info.sku) {
          product = productsMap[item.cost_info.sku]  // 通过SKU查找
        }
        
        // 优先从quotation_items.cost_info获取成本价（已保存的），其次从product_cost_history获取最新成本
        let costPrice = 0
        if (item.cost_info && typeof item.cost_info === 'object') {
          // 从保存的cost_info中读取（兼容cost_price和cost字段名）
          costPrice = item.cost_info.cost_price || item.cost_info.cost || 0
        } else if (item.product_id && costsMap[item.product_id]) {
          // 从product_cost_history获取
          costPrice = costsMap[item.product_id].unit_cost || 0
        }
        
        console.log('📊 加载产品成本:', {
          product_name: item.product_name,
          product_id: item.product_id,
          cost_info: item.cost_info,
          cost_price: costPrice,
          has_cost_map: item.product_id && costsMap[item.product_id] ? true : false
        })
        
        // 从cost_info或product获取SKU
        let sku = product?.sku || ''
        if (!sku && item.cost_info && typeof item.cost_info === 'object') {
          sku = item.cost_info.sku || ''
        }
        
        // 从cost_info或product获取Part Number
        let partNumber = product?.part_number || ''
        if (!partNumber && item.cost_info && typeof item.cost_info === 'object') {
          partNumber = item.cost_info.part_number || ''
        }
        
        // 调试：输出产品数据
        const finalDescription = product?.description || item.description || ""
        const finalPartNumber = partNumber
        const finalSku = sku
        const lookupMethod = item.product_id ? 'product_id' : (item.cost_info?.sku ? 'SKU' : '无法查找')
        
        console.log('📝 构建产品项:', {
          产品名称: item.product_name,
          查找方式: lookupMethod,
          product_id: item.product_id || '❌ 无',
          SKU: item.cost_info?.sku || '❌ 无',
          '数据来源分析': {
            'products表': product ? {
              '查找成功': `✅ 通过${lookupMethod}查找到产品`,
              description: product.description || '❌ 空',
              part_number: product.part_number || '❌ 空',
              sku: product.sku || '❌ 空',
              weight: product.weight || '❌ 空',
              volume: product.volume || '❌ 空'
            } : `❌ 未找到产品（查找方式：${lookupMethod}）`,
            'quotation_items表': {
              description: item.description || '❌ 空'
            },
            'cost_info': item.cost_info ? {
              sku: item.cost_info.sku || '❌ 空',
              part_number: item.cost_info.part_number || '❌ 空'
            } : '❌ 无cost_info'
          },
          '✅ 最终使用的值': {
            description: finalDescription || '⚠️ 空 - 需要手动填写',
            part_number: finalPartNumber || '⚠️ 空 - 需要手动填写',
            sku: finalSku || '⚠️ 空 - 需要手动填写'
          }
        })
        
        return {
          id: item.id,
          product_id: item.product_id,
          product_name: item.product_name,
          description: product?.description || item.description || "",  // 产品描述
          sku: sku,  // 从products表或cost_info获取SKU
          part_number: partNumber,  // 从products表或cost_info获取Part Number
          quantity: item.quantity,
          cost_price: costPrice,
          profit_margin: 0,  // 不再使用利润率
          unit_price: item.unit_price,
          total: item.total_price,
          weight: product?.weight || 0,  // 产品重量
          volume: product?.volume || 0,  // 产品体积
        }
      })
      setItems(loadedItems)
    } catch (error) {
      console.error("Error loading quotation:", error)
      toast({
        title: "加载失败",
        description: "无法加载报价单信息",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSelectProducts = (selectedProducts: ProductSelectItem[]) => {
    const newItems: ProductItem[] = selectedProducts.map(product => {
      const costPrice = (product as any).cost_price || 0
      // 使用产品原始价格作为默认销售价
      let defaultPrice = (product as any).price_with_tax || (product as any).price_without_tax || 0
      
      // 如果产品没有设置销售价，但有成本价，则建议一个销售价（成本价 * 1.3）
      if (defaultPrice === 0 && costPrice > 0) {
        defaultPrice = costPrice * 1.3
      }
      
      const quantity = product.quantity || 1
      
      return {
        id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
        product_id: product.product_id,
        product_name: product.product_name,
        description: (product as any).description || "",  // 产品描述
        sku: product.sku,
        part_number: (product as any).part_number || "",
        quantity: quantity,
        cost_price: costPrice,
        profit_margin: 0,  // 不再使用利润率
        unit_price: defaultPrice,
        total: quantity * defaultPrice,
      }
    })
    setItems([...items, ...newItems])
  }

  const handleRemoveProduct = (id: string) => {
    setItems(items.filter((item) => item.id !== id))
  }

  const handleItemChange = (id: string, field: keyof ProductItem, value: string | number) => {
    setItems(
      items.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value }
          
          // 如果修改销售单价或数量，重新计算总价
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

  // 删除了利润率批量应用功能，用户直接修改销售价

  // 处理货币切换
  const handleCurrencyChange = (newCurrency: string) => {
    if (newCurrency === currency) return

    // 计算从当前货币到新货币的汇率转换因子
    const currentRate = exchangeRates[currency] || 1.0
    const newRate = exchangeRates[newCurrency] || 1.0
    const conversionFactor = newRate / currentRate

    // 更新所有产品价格
    const updatedItems = items.map(item => ({
      ...item,
      unit_price: item.unit_price * conversionFactor,
      total: item.quantity * (item.unit_price * conversionFactor),
    }))

    setItems(updatedItems)
    
    // 更新累计汇率（相对于原始货币）
    const newExchangeRate = exchangeRate * conversionFactor
    setExchangeRate(newExchangeRate)
    setCurrency(newCurrency)

    toast({
      title: "货币已切换",
      description: `已将价格从 ${getCurrencySymbol(currency)} 转换为 ${getCurrencySymbol(newCurrency)}`,
    })
  }

  const handleSave = async () => {
    if (!user) {
      toast({
        title: "错误",
        description: "请先登录",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      // Update quotation
      const { error: quotationError } = await supabase
        .from("quotations")
        .update({
          total_amount: subtotal,
          final_amount: grandTotal,
          currency: currency,
          exchange_rate: exchangeRate,
          incoterm: incoterm,
          cost_breakdown: costBreakdown,
          port_of_loading: portOfLoading,
          port_of_destination: portOfDestination,
          total_weight: calculateTotalWeight(),
          total_volume: calculateTotalVolume(),
          notes: notes,
          terms_and_conditions: terms,
          expired_at: validUntil ? new Date(validUntil).toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", params?.id as string)

      if (quotationError) throw quotationError

      // Delete old items
      const { error: deleteError } = await supabase
        .from("quotation_items")
        .delete()
        .eq("quotation_id", params?.id as string)

      if (deleteError) throw deleteError

      // Insert new items
      if (items.length > 0) {
        const quotationItems = items.map((item, index) => ({
          quotation_id: params?.id as string,
          product_id: item.product_id || null,
          product_name: item.product_name,
          description: item.description || '',  // 产品描述
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total,
          profit_margin: item.profit_margin,
          cost_info: {
            cost_price: item.cost_price,
            currency: currency,
            sku: item.sku || '',  // 将SKU保存在cost_info中
            part_number: item.part_number || '',  // 将Part Number也保存在cost_info中
          },
          sort_order: index,
        }))
        
        console.log('💾 准备保存的产品数据:', quotationItems)

        const { error: itemsError } = await supabase
          .from("quotation_items")
          .insert(quotationItems)

        if (itemsError) throw itemsError
      }

      toast({
        title: "保存成功",
        description: "报价单已更新",
      })

      router.push(`/quotations/${params?.id}`)
    } catch (error: any) {
      console.error("Error saving quotation:", error)
      const errorMessage = error?.message || error?.error_description || error?.hint || "保存失败"
      toast({
        title: "保存失败",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <MainLayout>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <Button
              variant="ghost"
              onClick={() => router.back()}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              返回
            </Button>
            <h1 className="text-3xl font-black tracking-tight text-foreground">
              编辑报价单 #{quotationNumber}
            </h1>
          </div>

          <Card>
            <CardContent className="p-6 md:p-8 space-y-8">
              {/* Customer Info and Settings - 紧凑单行布局 */}
              <section>
                <div className="flex items-center justify-between py-3 px-4 bg-muted/20 rounded-md">
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-muted-foreground">客户:</span>
                    <span className="font-medium">{customerName}</span>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    {/* 货币选择 */}
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <Select value={currency} onValueChange={handleCurrencyChange} disabled={loading}>
                        <SelectTrigger className="w-32 h-9">
                          <SelectValue placeholder={`当前: ${currency}`} />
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
                    </div>
                    
                  </div>
                </div>
              </section>

              {/* 物流信息 */}
              <section>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-muted/20 rounded-md">
                  <div>
                    <Label className="text-sm">起运港（中国港口）</Label>
                    <Select value={portOfLoading} onValueChange={setPortOfLoading} disabled={loading}>
                      <SelectTrigger className="mt-1 h-9">
                        <SelectValue placeholder="选择起运港" />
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
                    <Label className="text-sm">目的港（国际港口）</Label>
                    <Select value={portOfDestination} onValueChange={setPortOfDestination} disabled={loading}>
                      <SelectTrigger className="mt-1 h-9">
                        <SelectValue placeholder="选择目的港" />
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
                      <Label className="text-sm">总重量 (kg)</Label>
                      {manualWeight !== null && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs"
                          onClick={() => setManualWeight(null)}
                        >
                          自动计算
                        </Button>
                      )}
                    </div>
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={manualWeight || calculateTotalWeight()}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === '' || /^\d*\.?\d*$/.test(value)) {
                          setManualWeight(value === '' ? 0 : parseFloat(value) || 0);
                        }
                      }}
                      onBlur={(e) => {
                        const num = parseFloat(e.target.value) || 0;
                        setManualWeight(parseFloat(num.toFixed(2)));
                      }}
                      className="mt-1 h-9"
                      disabled={loading}
                    />
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <Label className="text-sm">总体积 (m³)</Label>
                      {manualVolume !== null && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs"
                          onClick={() => setManualVolume(null)}
                        >
                          自动计算
                        </Button>
                      )}
                    </div>
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={manualVolume || calculateTotalVolume()}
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
                      disabled={loading}
                    />
                  </div>
                </div>
              </section>

              {/* Items */}
              <section>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-foreground">报价明细</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setProductDialogOpen(true)}
                    disabled={loading}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    添加产品
                  </Button>
                </div>

                <div className="border rounded-md overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b bg-muted/30 hover:bg-muted/30">
                        <TableHead className="w-[4%] h-10 px-2 text-center">#</TableHead>
                        <TableHead className="w-[14%] h-10 px-2">产品名称</TableHead>
                        <TableHead className="w-[20%] h-10 px-2">产品描述</TableHead>
                        <TableHead className="w-[12%] h-10 px-2">Part Number</TableHead>
                        <TableHead className="w-[8%] h-10 px-2 text-right">数量</TableHead>
                        <TableHead className="w-[12%] h-10 px-2 text-right">成本价</TableHead>
                        <TableHead className="w-[12%] h-10 px-2 text-right">销售单价</TableHead>
                        <TableHead className="w-[13%] h-10 px-2 text-right">总计</TableHead>
                        <TableHead className="w-[5%] h-10 px-2 text-center"></TableHead>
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
                                onChange={(e) =>
                                  handleItemChange(item.id, "product_name", e.target.value)
                                }
                                placeholder="产品名称"
                                className="w-full border-0 focus-visible:ring-1 h-8 text-sm bg-transparent"
                                disabled={loading}
                              />
                            </TableCell>
                            <TableCell className="py-3 px-2 align-top">
                              <Textarea
                                value={item.description || ''}
                                onChange={(e) =>
                                  handleItemChange(item.id, "description", e.target.value)
                                }
                                placeholder="产品描述"
                                className="w-full border-0 focus-visible:ring-1 text-sm min-h-[60px] max-h-[120px] resize-y p-2 bg-transparent"
                                disabled={loading}
                                rows={2}
                              />
                            </TableCell>
                            <TableCell className="py-3 px-2 align-top">
                              <Input
                                type="text"
                                value={item.part_number || ''}
                                onChange={(e) =>
                                  handleItemChange(item.id, "part_number", e.target.value)
                                }
                                placeholder="Part Number"
                                className="w-full border-0 focus-visible:ring-1 text-sm font-mono h-8 bg-transparent"
                                disabled={loading}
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
                                disabled={loading}
                              />
                            </TableCell>
                            <TableCell className="py-3 px-2 align-top">
                              <div className="relative">
                                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">¥</span>
                                <Input
                                  type="text"
                                  inputMode="decimal"
                                  value={item.cost_price}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    // 只允许数字和小数点
                                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                      handleItemChange(item.id, "cost_price", value);
                                    }
                                  }}
                                  onBlur={(e) => {
                                    // 失焦时格式化为两位小数
                                    const num = parseFloat(e.target.value) || 0;
                                    handleItemChange(item.id, "cost_price", parseFloat(num.toFixed(2)));
                                  }}
                                  className="w-full pl-6 border-0 focus-visible:ring-1 text-right text-sm h-8 bg-transparent"
                                  disabled={loading}
                                />
                              </div>
                            </TableCell>
                            <TableCell className="py-3 px-2 align-top">
                              <div className="relative">
                                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{getCurrencySymbol(currency)}</span>
                                <Input
                                  type="text"
                                  inputMode="decimal"
                                  value={item.unit_price}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    // 只允许数字和小数点
                                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                      handleItemChange(item.id, "unit_price", value);
                                    }
                                  }}
                                  onBlur={(e) => {
                                    // 失焦时格式化为两位小数
                                    const num = parseFloat(e.target.value) || 0;
                                    handleItemChange(item.id, "unit_price", parseFloat(num.toFixed(2)));
                                  }}
                                  className="w-full pl-6 border-0 focus-visible:ring-1 text-right text-sm font-medium h-8 bg-transparent"
                                  disabled={loading}
                                />
                              </div>
                            </TableCell>
                            <TableCell className="py-3 px-2 align-top text-right text-sm font-medium">
                              {getCurrencySymbol(currency)}{item.total.toFixed(2)}
                            </TableCell>
                            <TableCell className="py-3 px-2 align-top text-center">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => handleRemoveProduct(item.id)}
                                disabled={loading}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                            暂无产品。点击"添加产品"开始。
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </section>

              {/* Product Subtotal */}
              <section className="flex justify-end mb-6">
                <div className="w-full md:w-1/3">
                  <div className="flex justify-between py-2 border-t">
                    <span className="text-muted-foreground">产品小计：</span>
                    <span className="font-medium">{getCurrencySymbol(currency)}{subtotal.toFixed(2)}</span>
                  </div>
                </div>
              </section>

              {/* Incoterm & Cost Breakdown */}
              <section>
                <IncotermCostBreakdownV2
                  incoterm={incoterm}
                  currency={currency}
                  costBreakdown={costBreakdown}
                  onIncotermChange={setIncoterm}
                  onCostChange={setCostBreakdown}
                  disabled={loading}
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

              {/* Final Total */}
              <section className="flex justify-end">
                <div className="w-full md:w-1/3 space-y-2">
                  <div className="pt-2 mt-2">
                    <div className="flex justify-between font-semibold">
                      <span>报价总计：</span>
                      <span className="text-lg">{getCurrencySymbol(currency)}{grandTotal.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Notes & Terms */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="notes" className="text-sm font-medium">
                    内部备注
                  </Label>
                  <Textarea
                    id="notes"
                    placeholder="内部备注..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    disabled={loading}
                    className="min-h-[100px]"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="terms" className="text-sm font-medium">
                      条款与条件
                    </Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setTermsDialogOpen(true)}
                      disabled={loading}
                      className="h-7 text-xs"
                    >
                      <FileText className="mr-1 h-3 w-3" />
                      导入模板
                    </Button>
                  </div>
                  <Textarea
                    id="terms"
                    placeholder="付款条件、交货条款等..."
                    value={terms}
                    onChange={(e) => setTerms(e.target.value)}
                    disabled={loading}
                    className="min-h-[100px]"
                  />
                </div>
              </section>

              {/* Validity */}
              <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex flex-col">
                  <Label className="text-sm font-medium pb-2">
                    有效期至
                  </Label>
                  <Input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </section>

              {/* Actions */}
              <section className="flex justify-end space-x-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={loading}
                >
                  取消
                </Button>
                <Button
                  type="button"
                  onClick={handleSave}
                  disabled={loading || items.length === 0}
                >
                  {loading ? "保存中..." : "保存修改"}
                </Button>
              </section>
            </CardContent>
          </Card>
        </div>
      </MainLayout>

      {/* Product Selection Dialog */}
      <ProductSelectDialog
        open={productDialogOpen}
        onOpenChange={setProductDialogOpen}
        onSelectProducts={handleSelectProducts}
        projectId={projectId}
        excludeItems={items}
        title="选择报价产品"
        description="从产品库中选择要添加到报价单的产品。"
        showChinese={true}
        transformProduct={(product: Product) => ({
          product_id: product.id,
          product_name: product.name_cn || product.name,
          sku: product.sku,
          part_number: product.part_number || "",
          quantity: product.moq || 1,
          unit: product.unit || 'pcs',
          cost_price: (product as any).cost_price || 0,  // 从产品成本历史获取
          price: (product as any).price_with_tax || (product as any).price_without_tax || 0,
        })}
      />

      {/* Terms Selection Dialog */}
      <TermsSelectDialog
        open={termsDialogOpen}
        onOpenChange={setTermsDialogOpen}
        onSelectTerms={handleSelectTerms}
      />
    </>
  )
}
