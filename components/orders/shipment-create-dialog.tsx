"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"
import { TRANSPORT_MODE_LABELS, CONTAINER_TYPE_LABELS, BL_TYPE_LABELS } from "@/lib/types/order-management"
import type { TransportMode, ContainerType, BLType } from "@/lib/types/order-management"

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

interface ShipmentCreateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orderId: string
  orderNumber: string
  onSuccess: () => void
}

export function ShipmentCreateDialog({
  open,
  onOpenChange,
  orderId,
  orderNumber,
  onSuccess
}: ShipmentCreateDialogProps) {
  const { toast } = useToast()
  const supabase = createClient()
  
  const [loading, setLoading] = useState(false)
  const [orderItems, setOrderItems] = useState<OrderItem[]>([])
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())
  const [itemQuantities, setItemQuantities] = useState<Record<string, number>>({})
  
  const [transportMode, setTransportMode] = useState<TransportMode>('sea')
  const [formData, setFormData] = useState({
    shipment_date: '',
    estimated_delivery_date: '',
    // 海运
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
    if (open) {
      fetchOrderItems()
    }
  }, [open, orderId])

  const fetchOrderItems = async () => {
    const { data } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', orderId)
      .order('id')

    if (data) {
      setOrderItems(data)
      // 初始化数量为订单数量
      const quantities: Record<string, number> = {}
      data.forEach(item => {
        quantities[item.id] = item.quantity
      })
      setItemQuantities(quantities)
    }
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

    setLoading(true)

    try {
      // 准备产品明细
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
          seal_number: null
        }),
        ...(transportMode !== 'air' && {
          flight_number: null,
          awb_number: null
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

      onSuccess()
      onOpenChange(false)
      resetForm()
    } catch (error: any) {
      toast({
        title: "创建失败",
        description: error.message,
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setSelectedItems(new Set())
    setItemQuantities({})
    setTransportMode('sea')
    setFormData({
      shipment_date: '',
      estimated_delivery_date: '',
      carrier: '',
      vessel_name: '',
      voyage_number: '',
      container_number: '',
      container_type: '',
      seal_number: '',
      flight_number: '',
      awb_number: '',
      port_of_loading: '',
      port_of_discharge: '',
      bl_number: '',
      bl_type: '',
      bl_date: '',
      freight_forwarder: '',
      booking_number: '',
      etd: '',
      atd: '',
      eta: '',
      ata: '',
      tracking_url: '',
      notes: ''
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>创建发货批次</DialogTitle>
          <DialogDescription>
            订单：{orderNumber}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* 产品选择 */}
          <div>
            <Label className="text-base font-semibold mb-2">选择发货产品 *</Label>
            <div className="border rounded-lg p-4 space-y-2 max-h-48 overflow-y-auto">
              {orderItems.map(item => (
                <div key={item.id} className="flex items-start gap-3 p-2 hover:bg-muted/50 rounded">
                  <Checkbox
                    checked={selectedItems.has(item.id)}
                    onCheckedChange={() => handleItemToggle(item.id)}
                  />
                  <div className="flex-1 grid grid-cols-2 gap-4">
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
              ))}
            </div>
          </div>

          {/* 运输方式 */}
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

          {/* 海运信息 */}
          {transportMode === 'sea' && (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
              <h4 className="font-semibold">海运信息</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>船公司</Label>
                  <Input
                    value={formData.carrier}
                    onChange={(e) => setFormData({ ...formData, carrier: e.target.value })}
                    placeholder="如：COSCO, MSC"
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
            </div>
          )}

          {/* 空运信息 */}
          {transportMode === 'air' && (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
              <h4 className="font-semibold">空运信息</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>航空公司</Label>
                  <Input
                    value={formData.carrier}
                    onChange={(e) => setFormData({ ...formData, carrier: e.target.value })}
                    placeholder="如：CA, CZ, EK"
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
            </div>
          )}

          {/* 港口/机场信息 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>{transportMode === 'air' ? '起飞机场' : '起运港'}</Label>
              <Input
                value={formData.port_of_loading}
                onChange={(e) => setFormData({ ...formData, port_of_loading: e.target.value })}
                placeholder={transportMode === 'air' ? '如：ZSPD (上海浦东)' : '如：Shanghai'}
              />
            </div>
            <div>
              <Label>{transportMode === 'air' ? '到达机场' : '目的港'}</Label>
              <Input
                value={formData.port_of_discharge}
                onChange={(e) => setFormData({ ...formData, port_of_discharge: e.target.value })}
                placeholder={transportMode === 'air' ? '如：KLAX (洛杉矶)' : '如：Los Angeles'}
              />
            </div>
          </div>

          {/* 提单信息 */}
          {transportMode === 'sea' && (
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
          )}

          {/* 货代信息 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>货代公司</Label>
              <Input
                value={formData.freight_forwarder}
                onChange={(e) => setFormData({ ...formData, freight_forwarder: e.target.value })}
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

          {/* 日期信息 */}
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

          {/* 物流追踪 */}
          <div>
            <Label>物流追踪链接</Label>
            <Input
              value={formData.tracking_url}
              onChange={(e) => setFormData({ ...formData, tracking_url: e.target.value })}
              placeholder="https://..."
            />
          </div>

          {/* 备注 */}
          <div>
            <Label>备注</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            取消
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? '创建中...' : '创建批次'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
