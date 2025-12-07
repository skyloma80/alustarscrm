"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"
import { 
  Package, 
  Ship, 
  FileText, 
  Camera,
  Edit,
  CheckCircle,
  AlertCircle
} from "lucide-react"
import {
  TRANSPORT_MODE_LABELS,
  SHIPMENT_STATUS_LABELS,
  SHIPMENT_STATUS_COLORS,
  CONTAINER_TYPE_LABELS,
  BL_TYPE_LABELS,
  CUSTOMS_STATUS_LABELS,
  CUSTOMS_STATUS_COLORS,
  INVOICE_STATUS_LABELS
} from "@/lib/types/order-management"
import type { Shipment, CustomsClearance, Invoice } from "@/lib/types/order-management"

interface ShipmentDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  shipmentId: string | null
  orderId: string
  onUpdate?: () => void
}

export function ShipmentDetailDialog({
  open,
  onOpenChange,
  shipmentId,
  orderId,
  onUpdate
}: ShipmentDetailDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [shipment, setShipment] = useState<Shipment | null>(null)
  const [customs, setCustoms] = useState<CustomsClearance | null>(null)
  const [invoice, setInvoice] = useState<Invoice | null>(null)

  useEffect(() => {
    if (open && shipmentId) {
      fetchDetails()
    }
  }, [open, shipmentId])

  const fetchDetails = async () => {
    if (!shipmentId) return

    setLoading(true)
    try {
      const response = await fetch(`/api/orders/${orderId}/shipments/${shipmentId}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '获取失败')
      }

      setShipment(data.shipment)
      setCustoms(data.customs)
      setInvoice(data.invoice)
    } catch (error: any) {
      toast({
        title: "加载失败",
        description: error.message,
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  if (loading || !shipment) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl">
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">加载中...</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle>发货批次详情</DialogTitle>
              <DialogDescription>
                批次号：{shipment.shipment_number}
              </DialogDescription>
            </div>
            <Badge className={`${SHIPMENT_STATUS_COLORS[shipment.status]} text-white`}>
              {SHIPMENT_STATUS_LABELS[shipment.status]}
            </Badge>
          </div>
        </DialogHeader>

        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="basic">
              <Ship className="h-4 w-4 mr-2" />
              基本信息
            </TabsTrigger>
            <TabsTrigger value="customs">
              <FileText className="h-4 w-4 mr-2" />
              报关信息
              {customs && (
                <CheckCircle className="h-3 w-3 ml-1 text-green-600" />
              )}
            </TabsTrigger>
            <TabsTrigger value="invoice">
              <FileText className="h-4 w-4 mr-2" />
              商业发票
              {invoice && (
                <CheckCircle className="h-3 w-3 ml-1 text-green-600" />
              )}
            </TabsTrigger>
            <TabsTrigger value="photos">
              <Camera className="h-4 w-4 mr-2" />
              装柜照片
            </TabsTrigger>
          </TabsList>

          {/* 基本信息 Tab */}
          <TabsContent value="basic" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>运输信息</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm text-muted-foreground">运输方式</label>
                    <p className="font-medium">
                      {shipment.transport_mode ? TRANSPORT_MODE_LABELS[shipment.transport_mode] : '-'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">发货日期</label>
                    <p className="font-medium">
                      {shipment.shipment_date ? format(new Date(shipment.shipment_date), 'yyyy-MM-dd') : '-'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">预计交货日期</label>
                    <p className="font-medium">
                      {shipment.estimated_delivery_date ? format(new Date(shipment.estimated_delivery_date), 'yyyy-MM-dd') : '-'}
                    </p>
                  </div>
                </div>

                {/* 海运信息 */}
                {shipment.transport_mode === 'sea' && (
                  <div className="p-4 border rounded-lg bg-muted/30">
                    <h4 className="font-semibold mb-3">海运信息</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="text-sm text-muted-foreground">船公司</label>
                        <p className="font-medium">{shipment.carrier || '-'}</p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">船名</label>
                        <p className="font-medium">{shipment.vessel_name || '-'}</p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">航次</label>
                        <p className="font-medium">{shipment.voyage_number || '-'}</p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">集装箱号</label>
                        <p className="font-medium font-mono">{shipment.container_number || '-'}</p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">柜型</label>
                        <p className="font-medium">
                          {shipment.container_type ? CONTAINER_TYPE_LABELS[shipment.container_type] : '-'}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">铅封号</label>
                        <p className="font-medium font-mono">{shipment.seal_number || '-'}</p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">提单号</label>
                        <p className="font-medium font-mono">{shipment.bl_number || '-'}</p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">提单类型</label>
                        <p className="font-medium">
                          {shipment.bl_type ? BL_TYPE_LABELS[shipment.bl_type] : '-'}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">提单日期</label>
                        <p className="font-medium">
                          {shipment.bl_date ? format(new Date(shipment.bl_date), 'yyyy-MM-dd') : '-'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 空运信息 */}
                {shipment.transport_mode === 'air' && (
                  <div className="p-4 border rounded-lg bg-muted/30">
                    <h4 className="font-semibold mb-3">空运信息</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="text-sm text-muted-foreground">航空公司</label>
                        <p className="font-medium">{shipment.carrier || '-'}</p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">航班号</label>
                        <p className="font-medium">{shipment.flight_number || '-'}</p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">空运单号</label>
                        <p className="font-medium font-mono">{shipment.awb_number || '-'}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 港口/货代信息 */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-muted-foreground">
                      {shipment.transport_mode === 'air' ? '起飞机场' : '起运港'}
                    </label>
                    <p className="font-medium">{shipment.port_of_loading || '-'}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">
                      {shipment.transport_mode === 'air' ? '到达机场' : '目的港'}
                    </label>
                    <p className="font-medium">{shipment.port_of_discharge || '-'}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">货代公司</label>
                    <p className="font-medium">{shipment.freight_forwarder || '-'}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">订舱号</label>
                    <p className="font-medium font-mono">{shipment.booking_number || '-'}</p>
                  </div>
                </div>

                {/* 日期时间线 */}
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <label className="text-sm text-muted-foreground">ETD (预计离港)</label>
                    <p className="font-medium">
                      {shipment.etd ? format(new Date(shipment.etd), 'yyyy-MM-dd') : '-'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">ATD (实际离港)</label>
                    <p className="font-medium">
                      {shipment.atd ? format(new Date(shipment.atd), 'yyyy-MM-dd') : '-'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">ETA (预计到港)</label>
                    <p className="font-medium">
                      {shipment.eta ? format(new Date(shipment.eta), 'yyyy-MM-dd') : '-'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">ATA (实际到港)</label>
                    <p className="font-medium">
                      {shipment.ata ? format(new Date(shipment.ata), 'yyyy-MM-dd') : '-'}
                    </p>
                  </div>
                </div>

                {/* 物流追踪 */}
                {shipment.tracking_url && (
                  <div>
                    <label className="text-sm text-muted-foreground">物流追踪</label>
                    <p>
                      <a 
                        href={shipment.tracking_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {shipment.tracking_url}
                      </a>
                    </p>
                  </div>
                )}

                {/* 备注 */}
                {shipment.notes && (
                  <div>
                    <label className="text-sm text-muted-foreground">备注</label>
                    <p className="text-sm whitespace-pre-wrap">{shipment.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 产品明细 */}
            <Card>
              <CardHeader>
                <CardTitle>发货产品明细</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>产品名称</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>型号</TableHead>
                      <TableHead className="text-right">数量</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shipment.items.map((item: any, index: number) => (
                      <TableRow key={index}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{item.product_name}</p>
                            {item.product_name_cn && (
                              <p className="text-sm text-muted-foreground">{item.product_name_cn}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-sm">{item.sku || '-'}</TableCell>
                        <TableCell>{item.part_number || '-'}</TableCell>
                        <TableCell className="text-right">
                          {item.quantity} {item.unit}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 报关信息 Tab */}
          <TabsContent value="customs">
            {customs ? (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>报关记录</CardTitle>
                    <Badge className={`${CUSTOMS_STATUS_COLORS[customs.status]} text-white`}>
                      {CUSTOMS_STATUS_LABELS[customs.status]}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-muted-foreground">报关单号</label>
                      <p className="font-medium font-mono">{customs.customs_declaration_number || '-'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">报关日期</label>
                      <p className="font-medium">
                        {customs.customs_date ? format(new Date(customs.customs_date), 'yyyy-MM-dd') : '-'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">报关海关</label>
                      <p className="font-medium">{customs.customs_office || '-'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">报关行</label>
                      <p className="font-medium">{customs.customs_broker || '-'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">商业发票号</label>
                      <p className="font-medium font-mono">{customs.commercial_invoice_number || '-'}</p>
                    </div>
                  </div>

                  {/* 时间线 */}
                  <div className="grid grid-cols-2 gap-4">
                    {customs.submitted_at && (
                      <div>
                        <label className="text-sm text-muted-foreground">申报时间</label>
                        <p className="font-medium">
                          {format(new Date(customs.submitted_at), 'yyyy-MM-dd HH:mm')}
                        </p>
                      </div>
                    )}
                    {customs.cleared_at && (
                      <div>
                        <label className="text-sm text-muted-foreground">放行时间</label>
                        <p className="font-medium">
                          {format(new Date(customs.cleared_at), 'yyyy-MM-dd HH:mm')}
                        </p>
                      </div>
                    )}
                  </div>

                  {customs.notes && (
                    <div>
                      <label className="text-sm text-muted-foreground">备注</label>
                      <p className="text-sm whitespace-pre-wrap">{customs.notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground mb-4">暂无报关记录</p>
                <Button variant="outline">
                  创建报关记录
                </Button>
              </div>
            )}
          </TabsContent>

          {/* 商业发票 Tab */}
          <TabsContent value="invoice">
            {invoice ? (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>商业发票 (CI)</CardTitle>
                      <CardDescription>{invoice.invoice_number}</CardDescription>
                    </div>
                    <Badge variant="outline">
                      {INVOICE_STATUS_LABELS[invoice.status]}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm text-muted-foreground">发票日期</label>
                      <p className="font-medium">
                        {format(new Date(invoice.invoice_date), 'yyyy-MM-dd')}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">币种</label>
                      <p className="font-medium">{invoice.currency}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">总金额</label>
                      <p className="font-medium text-lg">
                        {invoice.currency === 'USD' ? '$' : invoice.currency === 'CNY' ? '¥' : ''}
                        {invoice.total_amount.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                      查看详情
                    </Button>
                    <Button variant="outline" size="sm">
                      下载PDF
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground mb-4">暂无商业发票</p>
                <Button variant="outline">
                  生成商业发票
                </Button>
              </div>
            )}
          </TabsContent>

          {/* 装柜照片 Tab */}
          <TabsContent value="photos">
            <div className="text-center py-12">
              <Camera className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground mb-4">暂无装柜照片</p>
              <Button variant="outline">
                上传照片
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
