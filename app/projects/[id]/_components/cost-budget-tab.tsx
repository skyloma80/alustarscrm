"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  Package, 
  Truck, 
  Ship, 
  FileText, 
  Lock, 
  Mail, 
  Plus, 
  RefreshCw, 
  Sparkles, 
  TrendingUp, 
  X,
  DollarSign,
  Check,
  Edit,
  CheckCircle,
  Anchor,
  AlertCircle,
  Calculator,
  Trash2
} from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getCostItemsByIncoterm, getCostItemDefinition, groupCostItemsByCategory, type CostItemCode } from "@/lib/config/incoterm-cost-items"
import CostAllocationCalculator from "./cost-allocation-calculator"
import { PortSelectDialog, type Port } from "@/components/trade/port-select-dialog"
import ProductCostDetailDialog, { type PODetail } from "./product-cost-detail-dialog"
import CostBudgetTable from "./cost-budget-table"
import ProductCostManualAddDialog from "./product-cost-manual-add-dialog"

interface CostBudgetTabProps {
  projectId: string
}

interface CostBudget {
  id: string
  project_id: string
  incoterm: string
  loading_port: string
  destination_port: string
  transport_mode: string
  container_type: string
  estimated_weight: number
  estimated_volume: number
  currency: string
  exchange_rate: number
  cargo_value: number
  product_cost: number
  other_costs: number
  total_cost: number
  is_default: boolean
}

interface CostBudgetItem {
  id: string
  budget_id: string
  item_code: string
  item_name: string
  category: string
  estimated_amount?: number
  quoted_amount?: number
  confirmed_amount?: number
  quantity?: number
  unit_price?: number
  unit?: string
  currency?: string
  notes?: string
  status: string
  is_product_cost: boolean
  po_list?: any[]
  confidence_score?: number
  reference_source?: string
  source_type?: string
}

export default function CostBudgetTab({ projectId }: CostBudgetTabProps) {
  const [budget, setBudget] = useState<CostBudget | null>(null)
  const [items, setItems] = useState<CostBudgetItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedIncoterm, setSelectedIncoterm] = useState<string>('FOB')
  const [editValues, setEditValues] = useState<Partial<CostBudget>>({})
  const [showLoadingPortDialog, setShowLoadingPortDialog] = useState(false)
  const [showDestinationPortDialog, setShowDestinationPortDialog] = useState(false)
  const [showProductCostDetail, setShowProductCostDetail] = useState(false)
  const [editingProductCost, setEditingProductCost] = useState<PODetail[]>([])
  const [editingItemId, setEditingItemId] = useState<string>('')
  const [showManualAddDialog, setShowManualAddDialog] = useState(false)
  const [productCostItems, setProductCostItems] = useState<any[]>([])

  useEffect(() => {
    console.log('🔄 CostBudgetTab useEffect triggered, projectId:', projectId)
    loadBudget()
  }, [projectId])

  const loadBudget = async () => {
    try {
      setLoading(true)
      console.log('📡 开始加载费用预算, projectId:', projectId)
      const response = await fetch(`/api/projects/${projectId}/cost-budget`)
      
      console.log('📡 API响应状态:', response.status)
      
      if (response.ok) {
        const data = await response.json()
        console.log('📦 API返回数据:', data)
        
        setBudget(data.budget)
        setItems(data.items || [])
        if (data.budget?.incoterm) {
          setSelectedIncoterm(data.budget.incoterm)
        }
        // 初始化编辑值
        setEditValues(data.budget || {})
        
        // 🆕 加载产品成本明细（每个产品一行）
        const productCostList = (data.items || []).filter((item: any) => {
          // 排除旧的PRODUCT_COST汇总项（占位数据）
          if (item.item_code === 'PRODUCT_COST') {
            console.log('🔍 跳过旧的PRODUCT_COST汇总项');
            return false;
          }
          
          // 确保是产品成本项，并且有有效的产品信息（使用冗余字段）
          const isValid = item.is_product_cost && 
                        item.product_name &&
                        item.quantity > 0;
          
          if (item.is_product_cost && !isValid) {
            console.warn('⚠️ 发现无效的产品成本项:', item);
          }
          
          return isValid;
        });
        
        console.log('🔍 筛选出的有效产品成本记录:', productCostList.length, '条')
        console.log('🔍 产品成本原始数据:', productCostList)
        
        // 转换产品成本记录为显示格式
        const formatProductCosts = (items: any[]) => {
          return items
            .filter((item: any) => {
              const hasValidQuantity = item.quantity > 0;
              const hasValidName = item.product_name && item.product_name !== '-';
              return hasValidQuantity && hasValidName;
            })
            .map((item: any) => {
              // 过滤掉占位数据和无效数据
              if (!item.product_name || item.product_name === '-' || item.product_name === '产品成本') {
                return null;
              }
              if (!item.product_id || item.product_id === 'COST') {
                return null;
              }
              
              return {
                id: item.id,
                product_id: item.product_id || item.item_code?.replace('PRODUCT_', '') || '-',
                product_name: item.product_name,
                supplier_name: item.supplier_name || '-',
                sku: item.sku,
                part_number: item.part_number,
                quantity: item.quantity || 0,
                unit_cost: item.unit_price || 0,
                total_cost: item.estimated_amount || item.confirmed_amount || 0,
                currency: item.currency || 'CNY',
                stock_sufficient: item.metadata?.stock_sufficient || false,
                current_stock: item.metadata?.current_stock || 0,
                po_generated: item.metadata?.po_generated || false
              };
            })
            .filter(Boolean); // 过滤掉任何null值
        };
        
        if (productCostList.length > 0) {
          const formattedCosts = formatProductCosts(productCostList)
          setProductCostItems(formattedCosts)
          console.log('✅ 已加载产品成本明细:', formattedCosts.length, '条记录')
        } else {
          setProductCostItems([])
          console.log('⚠️ 没有找到产品成本记录，可能需要从采购计划同步')
        }
      } else if (response.status === 404) {
        // 如果没有预算，显示空状态
        setBudget(null)
        setItems([])
        setProductCostItems([])
        setEditValues({})
      }
    } catch (error) {
      console.error('加载费用预算失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const createBudget = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/projects/${projectId}/cost-budget`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          incoterm: selectedIncoterm,
          shipping_method: 'SEA',
          container_type: '40HQ',
          currency: 'USD',
          exchange_rate: 7.2,
          status: 'DRAFT',
        }),
      })

      if (response.ok) {
        const data = await response.json()
        console.log('费用预算创建成功:', data.message)
        // 重新加载预算（会自动刷新产品成本）
        await loadBudget()
      } else {
        const error = await response.json()
        console.error('创建费用预算失败:', error)
        alert(`创建失败: ${error.error}`)
      }
    } catch (error) {
      console.error('创建费用预算失败:', error)
      alert('创建费用预算失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const saveBudget = async () => {
    if (!budget) return

    try {
      setSaving(true)
      const response = await fetch(`/api/projects/${projectId}/cost-budget`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          budget_id: budget.id,
          ...editValues,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setBudget(data.budget)
        setEditValues(data.budget)
        console.log('费用预算更新成功')
        alert('保存成功！')
      } else {
        const error = await response.json()
        console.error('更新费用预算失败:', error)
        alert(`更新失败: ${error.error}`)
      }
    } catch (error) {
      console.error('更新费用预算失败:', error)
      alert('更新费用预算失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  const handleFieldChange = (field: keyof CostBudget, value: any) => {
    setEditValues(prev => ({ ...prev, [field]: value }))
  }

  const handleIncotermChange = async (newIncoterm: string) => {
    if (!budget) return
    
    setSelectedIncoterm(newIncoterm)
    setSaving(true)
    
    try {
      // 1. 更新预算的 incoterm
      const response = await fetch(`/api/projects/${projectId}/cost-budget`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          budget_id: budget.id,
          incoterm: newIncoterm,
        }),
      })

      if (!response.ok) {
        throw new Error('更新贸易条款失败')
      }

      // 2. 重新加载适用的费用项
      const applicableItems = getCostItemsByIncoterm(newIncoterm)
      const newItems: CostBudgetItem[] = applicableItems.map(code => {
        const definition = getCostItemDefinition(code)
        const existingItem = items.find(item => item.item_code === code)
        
        return existingItem || {
          id: `temp-${code}`,
          budget_id: budget.id,
          item_code: code,
          item_name: definition?.name_cn || code,
          category: definition?.category || 'PRODUCTION',
          estimated_amount: 0,
          confirmed_amount: 0,
          status: code === 'PRODUCT_COST' ? 'LOCKED' : 'PENDING',
          is_product_cost: code === 'PRODUCT_COST',
        }
      })
      
      setItems(newItems)
      
      // 3. 删除不适用的费用项，添加新的费用项
      const existingCodes = items.map(item => item.item_code)
      const newCodes = applicableItems
      
      // 找出需要删除的项（不在新列表中的）
      const toDelete = items.filter(item => 
        !newCodes.includes(item.item_code as CostItemCode) && 
        !item.is_product_cost &&
        item.id.startsWith('temp-') === false
      )
      
      // 找出需要添加的项（不在旧列表中的）
      const toAdd = newItems.filter(item => 
        item.id.startsWith('temp-') &&
        !existingCodes.includes(item.item_code)
      )
      
      // 删除旧项
      for (const item of toDelete) {
        await fetch(`/api/cost-budget-items/${item.id}`, {
          method: 'DELETE',
        })
      }
      
      // 添加新项
      if (toAdd.length > 0) {
        await fetch(`/api/projects/${projectId}/cost-budget/items`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            budget_id: budget.id,
            items: toAdd.map(item => ({
              item_code: item.item_code,
              item_name: item.item_name,
              category: item.category,
              quantity: 1,
              unit: '项',
              currency: 'CNY',
              amount: 0,
              status: item.status,
            }))
          }),
        })
      }
      
      // 4. 重新加载最新数据
      await loadBudget()
      
      console.log(`✅ 贸易条款已更新为 ${newIncoterm}，费用项已同步`)
    } catch (error) {
      console.error('切换贸易条款失败:', error)
      alert('切换贸易条款失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  // 同步产品成本到数据库
  const syncProductCostsToDatabase = async (silent: boolean = false) => {
    try {
      const response = await fetch(`/api/projects/${projectId}/cost-budget/sync-product-costs`, {
        method: 'POST',
      })
      
      if (response.ok) {
        const data = await response.json()
        if (!silent) {
          console.log('✅ 产品成本已同步到数据库:', data.message)
        }
        // 重新加载数据以显示最新的产品成本
        return true
      } else {
        const error = await response.json()
        if (!silent) {
          console.warn('⚠️ 同步产品成本失败:', error.error)
        }
        return false
      }
    } catch (error) {
      console.error('同步产品成本失败:', error)
      if (!silent) {
        alert('同步产品成本失败，请稍后重试')
      }
      return false
    }
  }

  const refreshProductCost = async (silent: boolean = false) => {
    try {
      const response = await fetch(`/api/projects/${projectId}/procurement-plan-cost`)
      if (response.ok) {
        const data = await response.json()
        if (data.has_plan) {
          // 更新产品成本项（从采购计划）
          setItems(prev => prev.map(item => 
            item.is_product_cost 
              ? { 
                  ...item, 
                  estimated_amount: data.total_cost,
                  confirmed_amount: data.total_cost, 
                  po_list: data.supplier_groups,
                  source_type: 'PROCUREMENT_PLAN',
                  reference_source: data.plan_info?.plan_number,
                }
              : item
          ))
          if (!silent) {
            console.log('✅ 产品成本已更新:', `¥${data.total_cost.toLocaleString()}`)
          }
        } else {
          // 没有采购计划时提示
          if (!silent) {
            console.warn('⚠️ 尚未创建采购计划:', data.message)
          }
          // 清空产品成本数据
          setItems(prev => prev.map(item => 
            item.is_product_cost 
              ? { 
                  ...item, 
                  estimated_amount: 0,
                  confirmed_amount: 0, 
                  po_list: [],
                  source_type: undefined,
                  reference_source: undefined,
                }
              : item
          ))
        }
      }
    } catch (error) {
      console.error('刷新产品成本失败:', error)
      if (!silent) {
        alert('刷新产品成本失败，请稍后重试')
      }
    }
  }

  // 打开产品成本明细编辑对话框
  const handleEditProductCost = (item: CostBudgetItem) => {
    if (item.po_list && item.po_list.length > 0) {
      setEditingProductCost(item.po_list)
      setEditingItemId(item.id)
      setShowProductCostDetail(true)
    }
  }

  // 更新费用项
  const handleUpdateItem = async (itemId: string, updates: Partial<CostBudgetItem>) => {
    try {
      const response = await fetch(`/api/projects/${projectId}/cost-budget/items/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      })

      if (response.ok) {
        // 更新本地状态
        setItems(prev => prev.map(item => 
          item.id === itemId ? { ...item, ...updates } : item
        ))
        console.log('✅ 费用项更新成功')
      } else {
        const error = await response.json()
        console.error('更新费用项失败:', error)
        alert(`更新失败: ${error.error}`)
      }
    } catch (error) {
      console.error('更新费用项失败:', error)
      alert('更新费用项失败，请重试')
    }
  }

  // 更新产品成本项
  const handleUpdateProductCost = async (itemId: string, updates: any) => {
    try {
      // 乐观更新UI
      setProductCostItems(prev => prev.map(item =>
        item.id === itemId ? { ...item, ...updates } : item
      ))

      // 保存到数据库
      const response = await fetch(`/api/projects/${projectId}/cost-budget/items/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          quantity: updates.quantity,
          unit_price: updates.unit_cost,
          estimated_amount: updates.total_cost,
          confirmed_amount: updates.total_cost,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        console.error('更新产品成本失败:', error)
        alert('更新失败，请重试')
        // 回滚更新
        await loadBudget()
      } else {
        console.log('✅ 产品成本更新成功')
      }
    } catch (error) {
      console.error('更新产品成本失败:', error)
      alert('更新失败，请重试')
      await loadBudget()
    }
  }

  // 处理手动添加产品
  const handleManualAddProducts = (items: any[]) => {
    setProductCostItems(prev => [...prev, ...items])
    console.log('✅ 手动添加产品成功:', items.length, '个产品')
  }

  // 保存产品成本调整
  const handleSaveProductCost = async (updatedPoList: PODetail[]) => {
    try {
      // 计算新的总成本
      const newTotalCost = updatedPoList.reduce((sum, po) => sum + po.total_amount, 0)
      
      // 更新本地状态
      setItems(prev => prev.map(item => 
        item.id === editingItemId
          ? { ...item, confirmed_amount: newTotalCost, po_list: updatedPoList }
          : item
      ))

      // TODO: 调用API保存到数据库
      // await fetch(`/api/projects/${projectId}/cost-budget/items/${editingItemId}`, {
      //   method: 'PATCH',
      //   body: JSON.stringify({ po_list: updatedPoList, confirmed_amount: newTotalCost })
      // })

    } catch (error) {
      console.error('保存产品成本调整失败:', error)
    }
  }

  const updateCostItem = async (itemId: string, updates: Partial<CostBudgetItem>) => {
    try {
      const response = await fetch(`/api/cost-budget-items/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      })

      if (response.ok) {
        const data = await response.json()
        // 更新本地状态
        setItems(prev => prev.map(item => 
          item.id === itemId ? { ...item, ...data.item } : item
        ))
        // 重新加载预算（更新总计）
        await loadBudget()
        alert('费用项更新成功！')
      } else {
        const error = await response.json()
        alert(`更新失败: ${error.error}`)
      }
    } catch (error) {
      console.error('更新费用项失败:', error)
      alert('更新费用项失败，请重试')
    }
  }

  const groupedItems = groupCostItemsByCategory(items.map(i => i.item_code as CostItemCode))
  
  const productCostItem = items.find(item => item.is_product_cost)
  const otherItems = items.filter(item => !item.is_product_cost)
  
  const totalProductCost = productCostItem?.confirmed_amount || 0
  const totalOtherCosts = otherItems.reduce((sum, item) => sum + (item.confirmed_amount || item.estimated_amount || 0), 0)
  const grandTotal = totalProductCost + totalOtherCosts

  // 计算每个分类的小计
  const getCategoryTotal = (category: string) => {
    const codes = groupedItems[category] || []
    return items
      .filter(item => codes.includes(item.item_code as CostItemCode))
      .reduce((sum, item) => sum + (item.confirmed_amount || item.estimated_amount || 0), 0)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">加载费用预算...</p>
        </div>
      </div>
    )
  }

  // 空状态：没有费用预算时显示
  if (!budget && !loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>创建费用预算</CardTitle>
            <CardDescription>
              为此项目创建费用预算，系统将自动加载适用的费用项模板
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>选择贸易条款</Label>
              <Select value={selectedIncoterm} onValueChange={setSelectedIncoterm}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EXW">EXW - 工厂交货</SelectItem>
                  <SelectItem value="FOB">FOB - 船上交货</SelectItem>
                  <SelectItem value="CFR">CFR - 成本加运费</SelectItem>
                  <SelectItem value="CIF">CIF - 成本保险费加运费</SelectItem>
                  <SelectItem value="CPT">CPT - 运费付至</SelectItem>
                  <SelectItem value="CIP">CIP - 运费保险费付至</SelectItem>
                  <SelectItem value="DAP">DAP - 目的地交货</SelectItem>
                  <SelectItem value="DDP">DDP - 完税后交货</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={createBudget} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              创建费用预算
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 基本配置区 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                基本配置
              </CardTitle>
              <CardDescription>设置贸易条款和运输信息</CardDescription>
            </div>
            <Button onClick={saveBudget} disabled={saving}>
              {saving ? '保存中...' : '保存配置'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>贸易条款</Label>
              <Select 
                value={editValues.incoterm || selectedIncoterm} 
                onValueChange={(value) => {
                  handleIncotermChange(value)
                  handleFieldChange('incoterm', value)
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EXW">EXW - 工厂交货</SelectItem>
                  <SelectItem value="FOB">FOB - 船上交货</SelectItem>
                  <SelectItem value="CFR">CFR - 成本加运费</SelectItem>
                  <SelectItem value="CIF">CIF - 成本保险费加运费</SelectItem>
                  <SelectItem value="CPT">CPT - 运费付至</SelectItem>
                  <SelectItem value="CIP">CIP - 运费保险费付至</SelectItem>
                  <SelectItem value="DAP">DAP - 目的地交货</SelectItem>
                  <SelectItem value="DDP">DDP - 完税后交货</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>装运港</Label>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowLoadingPortDialog(true)}
                className="w-full justify-start"
              >
                <Anchor className="mr-2 h-4 w-4" />
                {editValues.loading_port || "选择装运港"}
              </Button>
            </div>
            
            <div className="space-y-2">
              <Label>目的港</Label>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDestinationPortDialog(true)}
                className="w-full justify-start"
              >
                <Anchor className="mr-2 h-4 w-4" />
                {editValues.destination_port || "选择目的港"}
              </Button>
            </div>
            
            <div className="space-y-2">
              <Label>运输方式</Label>
              <Select 
                value={editValues.transport_mode || "SEA"}
                onValueChange={(value) => handleFieldChange('transport_mode', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SEA">🚢 海运</SelectItem>
                  <SelectItem value="AIR">✈️ 空运</SelectItem>
                  <SelectItem value="LAND">🚛 陆运</SelectItem>
                  <SelectItem value="RAIL">🚂 铁路</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>集装箱类型</Label>
              <Select 
                value={editValues.container_type || "40HQ"}
                onValueChange={(value) => handleFieldChange('container_type', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="20GP">20GP</SelectItem>
                  <SelectItem value="40GP">40GP</SelectItem>
                  <SelectItem value="40HQ">40HQ</SelectItem>
                  <SelectItem value="45HQ">45HQ</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>预计重量 (kg)</Label>
              <Input 
                type="number" 
                placeholder="5000" 
                value={editValues.estimated_weight || ''}
                onChange={(e) => handleFieldChange('estimated_weight', parseFloat(e.target.value) || 0)}
              />
            </div>

            <div className="space-y-2">
              <Label>预计体积 (m³)</Label>
              <Input 
                type="number" 
                placeholder="65" 
                value={editValues.estimated_volume || ''}
                onChange={(e) => handleFieldChange('estimated_volume', parseFloat(e.target.value) || 0)}
              />
            </div>

            <div className="space-y-2">
              <Label>基准汇率 (USD/CNY)</Label>
              <Input 
                type="number" 
                step="0.0001"
                placeholder="7.2000" 
                value={editValues.exchange_rate || ''}
                onChange={(e) => handleFieldChange('exchange_rate', parseFloat(e.target.value) || 0)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 费用明细 - 可编辑表格 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                费用明细
                <Badge variant="outline">根据 {selectedIncoterm} 条款自动过滤</Badge>
              </CardTitle>
              <CardDescription>按分类查看和管理各项费用（含产品成本），所有金额可实时编辑</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                添加自定义费用
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <CostBudgetTable
            items={items}
            onUpdateItem={handleUpdateItem}
            onRefreshProductCost={refreshProductCost}
          />
        </CardContent>
      </Card>

      {/* AI建议 */}
      <Alert>
        <Sparkles className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-1">
            <p>✓ 质检费用待确认，建议向SGS或TUV询价</p>
            <p>⚠ 国内运输费基于历史估算，建议重新询价</p>
            <p>💰 预计总成本偏高10%，建议优化包装和运输方案</p>
          </div>
        </AlertDescription>
      </Alert>

      {/* 费用分摊计算器 */}
      <CostAllocationCalculator
        projectId={projectId}
        totalProductCost={totalProductCost}
        totalOtherCosts={totalOtherCosts}
      />

      {/* 港口选择对话框 */}
      <PortSelectDialog
        open={showLoadingPortDialog}
        onOpenChange={setShowLoadingPortDialog}
        onSelectPort={(port) => {
          const portDisplay = `${port.city ? port.city + '/' : ''}${port.code}`
          handleFieldChange('loading_port', portDisplay)
        }}
        selectedPortCode={editValues.loading_port?.split('/').pop()}
        title="选择装运港"
        description="选择货物的装运港口"
        portType="all"
      />

      <PortSelectDialog
        open={showDestinationPortDialog}
        onOpenChange={setShowDestinationPortDialog}
        onSelectPort={(port) => {
          const portDisplay = `${port.city ? port.city + '/' : ''}${port.code}`
          handleFieldChange('destination_port', portDisplay)
        }}
        selectedPortCode={editValues.destination_port?.split('/').pop()}
        title="选择目的港"
        description="选择货物的目的港口"
        portType="all"
      />

      {/* 产品成本明细编辑对话框 */}
      <ProductCostDetailDialog
        open={showProductCostDetail}
        onOpenChange={setShowProductCostDetail}
        poList={editingProductCost}
        onSave={handleSaveProductCost}
      />

      {/* 手动添加产品对话框 */}
      <ProductCostManualAddDialog
        projectId={projectId}
        open={showManualAddDialog}
        onOpenChange={setShowManualAddDialog}
        onAdd={handleManualAddProducts}
      />
    </div>
  )
}

// 费用项卡片组件
function CostItemCard({ 
  item, 
  onRefresh,
  onUpdate,
  onEdit
}: { 
  item: CostBudgetItem
  onRefresh?: () => void
  onUpdate?: (itemId: string, updates: Partial<CostBudgetItem>) => Promise<void>
  onEdit?: (item: CostBudgetItem) => void
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValues, setEditValues] = useState({
    estimated_amount: item.estimated_amount || 0,
    quoted_amount: item.quoted_amount || 0,
    confirmed_amount: item.confirmed_amount || 0,
    quantity: item.quantity || 1,
    unit_price: item.unit_price || 0,
    notes: item.notes || '',
  })
  if (item.is_product_cost) {
    // 检查是否包含草稿PO
    const hasDraftPO = item.po_list?.some((po: any) => po.status === 'DRAFT')
    const allConfirmed = item.po_list?.every((po: any) => po.status !== 'DRAFT')
    
    // 产品成本特殊展示
    return (
      <div className="border-l-4 border-blue-500 bg-blue-50 p-4 rounded-lg">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-blue-600" />
            <h3 className="font-semibold">{item.item_name}</h3>
            {item.source_type === 'PROCUREMENT_PLAN' ? (
              <Badge variant="default" className="bg-blue-600">采购计划</Badge>
            ) : hasDraftPO ? (
              <Badge variant="outline">包含草稿PO</Badge>
            ) : allConfirmed ? (
              <Badge variant="secondary">已确认</Badge>
            ) : (
              <Badge variant="secondary">数据来源未知</Badge>
            )}
          </div>
          <div className="text-2xl font-bold">¥{item.confirmed_amount?.toLocaleString() || 0}</div>
        </div>
        
        <p className="text-sm text-muted-foreground mb-3">
          {item.source_type === 'PROCUREMENT_PLAN' ? (
            <>
              来源: 采购计划 {item.reference_source && `(${item.reference_source})`}
              <Badge variant="outline" className="ml-2 text-xs">RFQ比价数据</Badge>
            </>
          ) : (
            '来源: 未指定（请刷新数据）'
          )}
        </p>
        
        {item.po_list && item.po_list.length > 0 && (
          <div className="space-y-2 mb-3">
            {item.po_list.map((supplier: any, idx: number) => (
              <div key={idx} className="bg-white p-3 rounded border">
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{supplier.supplier_name}</span>
                    {supplier.po_generated ? (
                      <Badge variant="secondary" className="text-xs">
                        已生成PO
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs">
                        计划中
                      </Badge>
                    )}
                  </div>
                  <span className="font-semibold">¥{supplier.total_cost?.toLocaleString()}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {supplier.products?.length || 0} 个产品
                  {supplier.products?.some((p: any) => p.stock_sufficient) && (
                    <span className="ml-2 text-green-600">• 部分库存充足</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => {
              if (onEdit) {
                onEdit(item)
              }
            }}
          >
            <Edit className="h-4 w-4 mr-1" />
            调整数量
          </Button>
          <Button variant="outline" size="sm" onClick={onRefresh}>
            <RefreshCw className="h-4 w-4 mr-1" />
            刷新数据
          </Button>
        </div>
      </div>
    )
  }

  const handleSave = async () => {
    if (onUpdate) {
      await onUpdate(item.id, editValues)
      setIsEditing(false)
    }
  }

  const handleCancel = () => {
    setEditValues({
      estimated_amount: item.estimated_amount || 0,
      quoted_amount: item.quoted_amount || 0,
      confirmed_amount: item.confirmed_amount || 0,
      quantity: item.quantity || 1,
      unit_price: item.unit_price || 0,
      notes: item.notes || '',
    })
    setIsEditing(false)
  }

  // 其他费用项
  return (
    <div className="border rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h4 className="font-medium">{item.item_name}</h4>
          <StatusBadge status={item.status} />
        </div>
        {!isEditing && (
          <div className="text-xl font-semibold">
            {item.status === 'CONFIRMED' 
              ? `¥${item.confirmed_amount?.toLocaleString() || 0}`
              : `¥${item.estimated_amount?.toLocaleString() || 0}`
            }
          </div>
        )}
      </div>

      {item.status === 'AI_ESTIMATE' && !isEditing && (
        <Alert className="mb-3">
          <Sparkles className="h-4 w-4" />
          <AlertDescription className="text-sm">
            AI估算，置信度: {item.confidence_score}%
            <br />
            参考: {item.reference_source}
          </AlertDescription>
        </Alert>
      )}

      {isEditing ? (
        <div className="space-y-3 mb-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">估算金额</Label>
              <Input 
                type="number" 
                value={editValues.estimated_amount}
                onChange={(e) => setEditValues(prev => ({ ...prev, estimated_amount: parseFloat(e.target.value) || 0 }))}
                placeholder="0"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">报价金额</Label>
              <Input 
                type="number" 
                value={editValues.quoted_amount}
                onChange={(e) => setEditValues(prev => ({ ...prev, quoted_amount: parseFloat(e.target.value) || 0 }))}
                placeholder="0"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">确认金额</Label>
              <Input 
                type="number" 
                value={editValues.confirmed_amount}
                onChange={(e) => setEditValues(prev => ({ ...prev, confirmed_amount: parseFloat(e.target.value) || 0 }))}
                placeholder="0"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">数量</Label>
              <Input 
                type="number" 
                value={editValues.quantity}
                onChange={(e) => setEditValues(prev => ({ ...prev, quantity: parseFloat(e.target.value) || 1 }))}
                placeholder="1"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">备注</Label>
            <Input 
              value={editValues.notes}
              onChange={(e) => setEditValues(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="添加备注..."
            />
          </div>
        </div>
      ) : null}

      <div className="flex gap-2">
        {isEditing ? (
          <>
            <Button variant="default" size="sm" onClick={handleSave}>
              <Check className="h-4 w-4 mr-1" />
              保存
            </Button>
            <Button variant="outline" size="sm" onClick={handleCancel}>
              <X className="h-4 w-4 mr-1" />
              取消
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
              <Edit className="h-4 w-4 mr-1" />
              编辑
            </Button>
            <Button variant="outline" size="sm">
              <Mail className="h-4 w-4 mr-1" />
              询价
            </Button>
            <Button variant="outline" size="sm">
              <CheckCircle className="h-4 w-4 mr-1" />
              确认
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

// 状态徽章组件
function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, { label: string; variant: any }> = {
    PENDING: { label: '待处理', variant: 'secondary' },
    AI_ESTIMATE: { label: 'AI估算', variant: 'default' },
    INQUIRY: { label: '询价中', variant: 'outline' },
    CONFIRMED: { label: '已确认', variant: 'default' },
    LOCKED: { label: '已锁定', variant: 'secondary' },
  }

  const config = variants[status] || variants.PENDING
  return <Badge variant={config.variant}>{config.label}</Badge>
}
