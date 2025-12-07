"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"
import { ArrowLeft, Package, Ship, Plane } from "lucide-react"
import { MainLayout } from "@/components/layout/main-layout"
import { 
  TRANSPORT_MODE_LABELS, 
  CONTAINER_TYPE_LABELS, 
  BL_TYPE_LABELS 
} from "@/lib/types/order-management"
import type { TransportMode, ContainerType, BLType } from "@/lib/types/order-management"
import { SearchableSelect } from "@/components/ui/searchable-select"
import { useShipmentConfig } from "@/hooks/use-shipment-config"

interface OrderItem {
  id: string
  product_id?: string
  product_name: string
  product_name_cn?: string
  quantity: number
  unit: string
  sku?: string
  part_number?: string
}

interface ShipmentItem {
  product_id?: string
  product_name: string
  product_name_cn?: string
  quantity: number
  unit: string
  sku?: string
  part_number?: string
}

export default function NewShipmentPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const router = useRouter()
  const { toast } = useToast()
  const supabase = createClient()

  const [orderId, setOrderId] = useState<string>("")
  const [orderNumber, setOrderNumber] = useState<string>("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [orderItems, setOrderItems] = useState<OrderItem[]>([])
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())
  const [itemQuantities, setItemQuantities] = useState<Record<string, number>>({})

  // 从数据库加载发货配置
  const { config: shipmentConfig, loading: configLoading } = useShipmentConfig()

  const [transportMode, setTransportMode] = useState<TransportMode>('sea')
  const [formData, setFormData] = useState({
    shipment_date: '',
    estimated_delivery_date: '',
    // 海运/空运
    carrier: '',
    vessel_name: '',
    voyage_number: '',
    container_number: '',
    container_type: '' as ContainerType | '',
    seal_number: '',
    // 空运
    flight_number: '',
    awb_number: '',
    // 港口
    port_of_loading: '',
    port_of_discharge: '',
    // 提单
    bl_number: '',
    bl_type: '' as BLType | '',
    bl_date: '',
    // 货代
    freight_forwarder: '',
    booking_number: '',
    // 日期
    etd: '',
    atd: '',
    eta: '',
    ata: '',
    // 其他
    tracking_url: '',
    notes: ''
  })

  useEffect(() => {
    params.then(p => {
      setOrderId(p.id)
      fetchOrder(p.id)
      fetchOrderItems(p.id)
    })
  }, [])

  const fetchOrder = async (id: string) => {
    const { data } = await supabase
      .from('orders')
      .select('order_number')
      .eq('id', id)
      .single()

    if (data) {
      setOrderNumber(data.order_number)
    }
  }

  const fetchOrderItems = async (id: string) => {
    setLoading(true)
    const { data } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', id)
      .order('id')

    if (data) {
      setOrderItems(data)
      const quantities: Record<string, number> = {}
      data.forEach(item => {
        quantities[item.id] = item.quantity
      })
      setItemQuantities(quantities)
    }
    setLoading(false)
  }

  const handleItemToggle = (itemId: string) => {
    const newSelected = new Set(selectedItems)
    if (newSelected.has(itemId)) {
      newSelected.delete(itemId)
    } else {
      newSelected.add(itemId)
    }
    setSelectedItems(newSelected)
  }

  const handleQuantityChange = (itemId: string, value: number) => {
    setItemQuantities(prev => ({
      ...prev,
      [itemId]: value
    }))
  }

  const handleSubmit = async () => {
    if (selectedItems.size === 0) {
      toast({
        title: "请选择产品",
        description: "至少需要选择一个产品",
        variant: "destructive"
      })
      return
    }

    setSaving(true)

    try {
      const items: ShipmentItem[] = Array.from(selectedItems).map(itemId => {
        const orderItem = orderItems.find(item => item.id === itemId)!
        return {
          product_id: orderItem.product_id,
          product_name: orderItem.product_name,
          product_name_cn: orderItem.product_name_cn,
          quantity: itemQuantities[itemId] || orderItem.quantity,
          unit: orderItem.unit,
          sku: orderItem.sku,
          part_number: orderItem.part_number
        }
      })

      const payload = {
        items,
        transport_mode: transportMode,
        ...formData,
        // 根据运输方式清空不相关字段
        ...(transportMode !== 'sea' && {
          vessel_name: null,
          voyage_number: null,
          container_number: null,
          container_type: null,
          seal_number: null,
          bl_number: null,
          bl_type: null,
          bl_date: null,
        }),
        ...(transportMode !== 'air' && {
          flight_number: null,
          awb_number: null,
        })
      }

      const response = await fetch(`/api/orders/${orderId}/shipments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '创建失败')
      }

      toast({
        title: "创建成功",
        description: `发货批次 ${data.shipment.shipment_number} 已创建`
      })

      router.push(`/orders/${orderId}?tab=shipments`)
    } catch (error: any) {
      toast({
        title: "创建失败",
        description: error.message,
        variant: "destructive"
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading || configLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">加载中...</p>
          </div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="container mx-auto py-6 space-y-6">
        {/* 页头 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push(`/orders/${orderId}?tab=shipments`)}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">创建发货批次</h1>
              <p className="text-muted-foreground">订单：{orderNumber}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => router.push(`/orders/${orderId}?tab=shipments`)}
              disabled={saving}
            >
              取消
            </Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? '创建中...' : '创建批次'}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左侧：产品选择 */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  选择发货产品
                </CardTitle>
                <CardDescription>
                  选择要发货的产品和数量
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {orderItems.map(item => (
                    <div key={item.id} className="p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={selectedItems.has(item.id)}
                          onCheckedChange={() => handleItemToggle(item.id)}
                          className="mt-1"
                        />
                        <div className="flex-1 space-y-2">
                          <div>
                            <p className="font-medium">{item.product_name}</p>
                            {item.product_name_cn && (
                              <p className="text-sm text-muted-foreground">{item.product_name_cn}</p>
                            )}
                            {item.sku && (
                              <p className="text-xs text-muted-foreground">SKU: {item.sku}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              value={itemQuantities[item.id] || item.quantity}
                              onChange={(e) => handleQuantityChange(item.id, parseInt(e.target.value) || 0)}
                              disabled={!selectedItems.has(item.id)}
                              className="w-24"
                              min={1}
                              max={item.quantity}
                            />
                            <span className="text-sm text-muted-foreground">
                              / {item.quantity} {item.unit}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 右侧：发货信息 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 基本信息 */}
            <Card>
              <CardHeader>
                <CardTitle>基本信息</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>运输方式 *</Label>
                    <Select value={transportMode} onValueChange={(v) => setTransportMode(v as TransportMode)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(TRANSPORT_MODE_LABELS).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>发货日期</Label>
                    <Input
                      type="date"
                      value={formData.shipment_date}
                      onChange={(e) => setFormData({ ...formData, shipment_date: e.target.value })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 海运信息 */}
            {transportMode === 'sea' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Ship className="h-5 w-5" />
                    海运信息
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>船公司</Label>
                      <SearchableSelect
                        value={formData.carrier}
                        onValueChange={(v) => setFormData({ ...formData, carrier: v })}
                        options={shipmentConfig.shipping_lines}
                        placeholder="选择或输入船公司"
                        searchPlaceholder="搜索船公司..."
                        emptyText="未找到匹配的船公司"
                      />
                    </div>
                    <div>
                      <Label>船名</Label>
                      <Input
                        value={formData.vessel_name}
                        onChange={(e) => setFormData({ ...formData, vessel_name: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>航次</Label>
                      <Input
                        value={formData.voyage_number}
                        onChange={(e) => setFormData({ ...formData, voyage_number: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>集装箱号</Label>
                      <Input
                        value={formData.container_number}
                        onChange={(e) => setFormData({ ...formData, container_number: e.target.value })}
                        placeholder="如：CSLU1234567"
                      />
                    </div>
                    <div>
                      <Label>柜型</Label>
                      <Select
                        value={formData.container_type}
                        onValueChange={(v) => setFormData({ ...formData, container_type: v as ContainerType })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="选择柜型" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(CONTAINER_TYPE_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>铅封号</Label>
                      <Input
                        value={formData.seal_number}
                        onChange={(e) => setFormData({ ...formData, seal_number: e.target.value })}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label>提单号 (B/L)</Label>
                      <Input
                        value={formData.bl_number}
                        onChange={(e) => setFormData({ ...formData, bl_number: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>提单类型</Label>
                      <Select
                        value={formData.bl_type}
                        onValueChange={(v) => setFormData({ ...formData, bl_type: v as BLType })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="选择类型" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(BL_TYPE_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>提单日期</Label>
                      <Input
                        type="date"
                        value={formData.bl_date}
                        onChange={(e) => setFormData({ ...formData, bl_date: e.target.value })}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 空运信息 */}
            {transportMode === 'air' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plane className="h-5 w-5" />
                    空运信息
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>航空公司</Label>
                      <SearchableSelect
                        value={formData.carrier}
                        onValueChange={(v) => setFormData({ ...formData, carrier: v })}
                        options={shipmentConfig.airlines}
                        placeholder="选择或输入航空公司"
                        searchPlaceholder="搜索航空公司..."
                        emptyText="未找到匹配的航空公司"
                      />
                    </div>
                    <div>
                      <Label>航班号</Label>
                      <Input
                        value={formData.flight_number}
                        onChange={(e) => setFormData({ ...formData, flight_number: e.target.value })}
                      />
                    </div>
                    <div className="col-span-2">
                      <Label>空运单号 (AWB)</Label>
                      <Input
                        value={formData.awb_number}
                        onChange={(e) => setFormData({ ...formData, awb_number: e.target.value })}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 港口/机场信息 */}
            <Card>
              <CardHeader>
                <CardTitle>{transportMode === 'air' ? '机场信息' : '港口信息'}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>{transportMode === 'air' ? '起飞机场' : '起运港'}</Label>
                    <SearchableSelect
                      value={formData.port_of_loading}
                      onValueChange={(v) => setFormData({ ...formData, port_of_loading: v })}
                      options={transportMode === 'air' ? shipmentConfig.all_airports : shipmentConfig.all_ports}
                      placeholder={`选择或输入${transportMode === 'air' ? '机场' : '港口'}`}
                      searchPlaceholder={`搜索${transportMode === 'air' ? '机场' : '港口'}...`}
                      emptyText={`未找到匹配的${transportMode === 'air' ? '机场' : '港口'}`}
                    />
                  </div>
                  <div>
                    <Label>{transportMode === 'air' ? '到达机场' : '目的港'}</Label>
                    <SearchableSelect
                      value={formData.port_of_discharge}
                      onValueChange={(v) => setFormData({ ...formData, port_of_discharge: v })}
                      options={transportMode === 'air' ? shipmentConfig.all_airports : shipmentConfig.all_ports}
                      placeholder={`选择或输入${transportMode === 'air' ? '机场' : '港口'}`}
                      searchPlaceholder={`搜索${transportMode === 'air' ? '机场' : '港口'}...`}
                      emptyText={`未找到匹配的${transportMode === 'air' ? '机场' : '港口'}`}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 货代信息 */}
            <Card>
              <CardHeader>
                <CardTitle>货代信息</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>货代公司</Label>
                    <SearchableSelect
                      value={formData.freight_forwarder}
                      onValueChange={(v) => setFormData({ ...formData, freight_forwarder: v })}
                      options={shipmentConfig.freight_forwarders}
                      placeholder="选择或输入货代公司"
                      searchPlaceholder="搜索货代公司..."
                      emptyText="未找到匹配的货代公司"
                    />
                  </div>
                  <div>
                    <Label>订舱号</Label>
                    <Input
                      value={formData.booking_number}
                      onChange={(e) => setFormData({ ...formData, booking_number: e.target.value })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 日期信息 */}
            <Card>
              <CardHeader>
                <CardTitle>日期追踪</CardTitle>
                <CardDescription>ETD=预计离港, ATD=实际离港, ETA=预计到港, ATA=实际到港</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label>ETD (预计离港)</Label>
                    <Input
                      type="date"
                      value={formData.etd}
                      onChange={(e) => setFormData({ ...formData, etd: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>ETA (预计到港)</Label>
                    <Input
                      type="date"
                      value={formData.eta}
                      onChange={(e) => setFormData({ ...formData, eta: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>ATD (实际离港)</Label>
                    <Input
                      type="date"
                      value={formData.atd}
                      onChange={(e) => setFormData({ ...formData, atd: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>ATA (实际到港)</Label>
                    <Input
                      type="date"
                      value={formData.ata}
                      onChange={(e) => setFormData({ ...formData, ata: e.target.value })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 其他信息 */}
            <Card>
              <CardHeader>
                <CardTitle>其他信息</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>物流追踪链接</Label>
                  <Input
                    value={formData.tracking_url}
                    onChange={(e) => setFormData({ ...formData, tracking_url: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <Label>备注</Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={4}
                    placeholder="记录特殊要求或注意事项..."
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
