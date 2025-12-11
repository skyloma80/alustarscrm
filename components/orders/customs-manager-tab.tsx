"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { Plus, Edit, Trash2, FileText, CheckCircle2, Clock, AlertCircle } from "lucide-react"
import { format } from "date-fns"

interface CustomsDeclaration {
  id: string
  order_id: string
  declaration_number: string
  status: string
  declaration_date: string
  customs_office: string
  port_of_exit: string
  transportation_mode: string
  total_packages: number
  gross_weight: number
  net_weight: number
  trade_terms: string
  total_value: number
  currency: string
  inspection_required: boolean
  inspection_date?: string
  inspection_result?: string
  release_date?: string
  release_officer?: string
  customs_broker?: string
  broker_contact?: string
  notes?: string
  created_at: string
  updated_at: string
}

interface CustomsItem {
  id: string
  declaration_id: string
  order_item_id?: string
  hs_code: string
  product_name: string
  product_name_en: string
  specification?: string
  quantity: number
  unit: string
  legal_unit?: string
  legal_quantity?: number
  unit_price: number
  total_price: number
  supervision_condition?: string
}

interface CustomsFee {
  id: string
  declaration_id: string
  fee_type: string
  amount: number
  currency: string
  paid_date?: string
  payment_voucher_url?: string
  notes?: string
}

interface CustomsManagerTabProps {
  orderId: string
  onUpdate?: () => void
}

const statusLabels: Record<string, string> = {
  draft: "草稿",
  submitted: "已申报",
  under_review: "审核中",
  inspection: "查验中",
  approved: "审批通过",
  released: "已放行",
}

const statusColors: Record<string, string> = {
  draft: "bg-gray-500",
  submitted: "bg-blue-500",
  under_review: "bg-yellow-500",
  inspection: "bg-orange-500",
  approved: "bg-green-500",
  released: "bg-emerald-500",
}

const feeTypeLabels: Record<string, string> = {
  customs_duty: "关税",
  inspection_fee: "查验费",
  broker_service: "报关代理费",
  document_fee: "单证费",
  storage_fee: "仓储费",
  other: "其他费用",
}

export function CustomsManagerTab({ orderId, onUpdate }: CustomsManagerTabProps) {
  const [declaration, setDeclaration] = useState<CustomsDeclaration | null>(null)
  const [items, setItems] = useState<CustomsItem[]>([])
  const [fees, setFees] = useState<CustomsFee[]>([])
  const [loading, setLoading] = useState(true)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [feeDialogOpen, setFeeDialogOpen] = useState(false)
  const supabase = createClient()
  const { toast } = useToast()

  useEffect(() => {
    loadCustomsData()
  }, [orderId])

  const loadCustomsData = async () => {
    try {
      setLoading(true)
      
      // 加载报关记录
      const { data: declarationData, error: declError } = await supabase
        .from('customs_declarations')
        .select('*')
        .eq('order_id', orderId)
        .single()

      if (declError && declError.code !== 'PGRST116') {
        throw declError
      }

      setDeclaration(declarationData)

      if (declarationData) {
        // 加载报关明细
        const { data: itemsData, error: itemsError } = await supabase
          .from('customs_declaration_items')
          .select('*')
          .eq('declaration_id', declarationData.id)
          .order('created_at', { ascending: true })

        if (itemsError) throw itemsError
        setItems(itemsData || [])

        // 加载报关费用
        const { data: feesData, error: feesError } = await supabase
          .from('customs_fees')
          .select('*')
          .eq('declaration_id', declarationData.id)
          .order('created_at', { ascending: true })

        if (feesError) throw feesError
        setFees(feesData || [])
      }
    } catch (error) {
      console.error('加载报关数据失败:', error)
      toast({
        title: "加载失败",
        description: "无法加载报关信息",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const createDeclaration = async () => {
    try {
      // 1. 获取订单信息
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .select(`
          *,
          order_items(*)
        `)
        .eq('id', orderId)
        .single()

      if (orderError) throw orderError

      // 2. 获取最新的发货记录（如果有）
      const { data: shipment } = await supabase
        .from('shipments')
        .select('*')
        .eq('order_id', orderId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      // 3. 创建报关记录，自动填充订单数据
      const { data, error } = await supabase
        .from('customs_declarations')
        .insert({
          order_id: orderId,
          status: 'draft',
          currency: order.currency || 'USD',
          total_value: order.total_amount || 0,
          trade_terms: order.trade_terms || 'FOB',
          // 从发货信息获取
          total_packages: shipment?.package_count || null,
          gross_weight: shipment?.gross_weight || null,
          net_weight: shipment?.net_weight || null,
          transportation_mode: shipment?.shipping_method || null,
          port_of_exit: shipment?.port_of_departure || null,
        })
        .select()
        .single()

      if (error) throw error

      // 4. 自动创建报关商品明细（从订单产品）
      if (order.order_items && order.order_items.length > 0) {
        const itemsToInsert = order.order_items.map((item: any) => ({
          declaration_id: data.id,
          order_item_id: item.id,
          hs_code: item.hs_code || '',
          product_name: item.product_name || '',
          product_name_en: item.product_name_en || item.product_name || '',
          specification: item.specifications || '',
          quantity: item.quantity || 0,
          unit: item.unit || 'PCS',
          unit_price: item.unit_price || 0,
          total_price: item.total_price || 0,
        }))

        const { error: itemsError } = await supabase
          .from('customs_declaration_items')
          .insert(itemsToInsert)

        if (itemsError) {
          console.error('创建报关明细失败:', itemsError)
        }
      }

      // 5. 重新加载数据
      await loadCustomsData()
      
      setEditDialogOpen(true)
      toast({
        title: "创建成功",
        description: `报关记录已创建，自动填充了 ${order.order_items?.length || 0} 个产品明细`,
      })
    } catch (error) {
      console.error('创建报关记录失败:', error)
      toast({
        title: "创建失败",
        description: "无法创建报关记录",
        variant: "destructive",
      })
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'draft':
        return <Edit className="h-4 w-4" />
      case 'submitted':
      case 'under_review':
        return <Clock className="h-4 w-4" />
      case 'inspection':
        return <AlertCircle className="h-4 w-4" />
      case 'approved':
      case 'released':
        return <CheckCircle2 className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const totalFees = fees.reduce((sum, fee) => sum + fee.amount, 0)

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!declaration) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">尚未创建报关记录</h3>
          <p className="text-sm text-muted-foreground mb-4">
            订单准备发货时需要办理出口报关手续
          </p>
          <Button onClick={createDeclaration}>
            <Plus className="h-4 w-4 mr-2" />
            创建报关记录
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* 报关信息卡片 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              <CardTitle>报关信息</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Badge className={`${statusColors[declaration.status]} text-white`}>
                {getStatusIcon(declaration.status)}
                <span className="ml-1">{statusLabels[declaration.status]}</span>
              </Badge>
              <Button size="sm" variant="outline" onClick={() => setEditDialogOpen(true)}>
                <Edit className="h-4 w-4 mr-2" />
                编辑
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <Label className="text-muted-foreground text-xs">报关单号</Label>
              <p className="font-medium">{declaration.declaration_number || '-'}</p>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">申报日期</Label>
              <p className="font-medium">
                {declaration.declaration_date ? format(new Date(declaration.declaration_date), 'yyyy-MM-dd') : '-'}
              </p>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">报关关区</Label>
              <p className="font-medium">{declaration.customs_office || '-'}</p>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">出境口岸</Label>
              <p className="font-medium">{declaration.port_of_exit || '-'}</p>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">总件数</Label>
              <p className="font-medium">{declaration.total_packages || '-'} 件</p>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">毛重</Label>
              <p className="font-medium">{declaration.gross_weight || '-'} KG</p>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">净重</Label>
              <p className="font-medium">{declaration.net_weight || '-'} KG</p>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">申报总值</Label>
              <p className="font-medium">
                {declaration.currency} {declaration.total_value?.toLocaleString() || '-'}
              </p>
            </div>
            {declaration.customs_broker && (
              <>
                <div className="col-span-2">
                  <Label className="text-muted-foreground text-xs">报关行</Label>
                  <p className="font-medium">{declaration.customs_broker}</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-muted-foreground text-xs">报关员联系方式</Label>
                  <p className="font-medium">{declaration.broker_contact || '-'}</p>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 报关明细表 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>报关商品明细</CardTitle>
            <Badge variant="secondary">{items.length} 项</Badge>
          </div>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              暂无报关商品明细
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>HS编码</TableHead>
                  <TableHead>商品名称</TableHead>
                  <TableHead>规格型号</TableHead>
                  <TableHead className="text-right">数量</TableHead>
                  <TableHead className="text-right">单价</TableHead>
                  <TableHead className="text-right">总价</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono text-sm">{item.hs_code}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{item.product_name}</p>
                        {item.product_name_en && (
                          <p className="text-sm text-muted-foreground">{item.product_name_en}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{item.specification || '-'}</TableCell>
                    <TableCell className="text-right">
                      {item.quantity.toLocaleString()} {item.unit}
                    </TableCell>
                    <TableCell className="text-right">
                      ${item.unit_price.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      ${item.total_price.toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 报关费用表 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>报关费用</CardTitle>
            <Button size="sm" variant="outline" onClick={() => setFeeDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              添加费用
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {fees.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              暂无报关费用记录
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>费用类型</TableHead>
                    <TableHead className="text-right">金额</TableHead>
                    <TableHead>支付日期</TableHead>
                    <TableHead>备注</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fees.map((fee) => (
                    <TableRow key={fee.id}>
                      <TableCell className="font-medium">{feeTypeLabels[fee.fee_type] || fee.fee_type}</TableCell>
                      <TableCell className="text-right">
                        {fee.currency} {fee.amount.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        {fee.paid_date ? format(new Date(fee.paid_date), 'yyyy-MM-dd') : '-'}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{fee.notes || '-'}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="ghost">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/50">
                    <TableCell className="font-semibold">合计</TableCell>
                    <TableCell className="text-right font-semibold">
                      ¥{totalFees.toLocaleString()}
                    </TableCell>
                    <TableCell colSpan={3}></TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
