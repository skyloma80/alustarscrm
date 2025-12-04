"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Package, Plus, Truck, Eye, Edit, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"

interface Shipment {
  id: string
  shipment_number: string
  batch_number: number
  items: any[]
  shipping_method?: string
  carrier?: string
  tracking_number?: string
  actual_shipping_date?: string
  estimated_delivery_date?: string
  actual_delivery_date?: string
  shipment_status: string
  notes?: string
  created_at: string
}

interface ShipmentManagerTabProps {
  orderId: string
  orderNumber: string
}

const STATUS_LABELS: Record<string, string> = {
  preparing: '准备中',
  shipped: '已发货',
  in_transit: '运输中',
  arrived: '已到港',
  customs_clearance: '清关中',
  delivered: '已送达'
}

const STATUS_COLORS: Record<string, string> = {
  preparing: 'bg-gray-500',
  shipped: 'bg-blue-500',
  in_transit: 'bg-purple-500',
  arrived: 'bg-yellow-500',
  customs_clearance: 'bg-orange-500',
  delivered: 'bg-green-500'
}

export function ShipmentManagerTab({ orderId, orderNumber }: ShipmentManagerTabProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [shipments, setShipments] = useState<Shipment[]>([])

  useEffect(() => {
    fetchShipments()
  }, [orderId])

  const fetchShipments = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/orders/${orderId}/shipments`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '获取失败')
      }

      setShipments(data.shipments || [])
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

  const handleDelete = async (shipmentId: string) => {
    if (!confirm('确定要删除这个发货批次吗？')) return

    try {
      const response = await fetch(`/api/orders/${orderId}/shipments/${shipmentId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '删除失败')
      }

      toast({ title: "删除成功" })
      fetchShipments()
    } catch (error: any) {
      toast({
        title: "删除失败",
        description: error.message,
        variant: "destructive"
      })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>发货批次</CardTitle>
              <CardDescription>
                管理订单的分批发货
              </CardDescription>
            </div>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              新建批次
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {shipments.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>暂无发货批次</p>
              <Button variant="outline" className="mt-4">
                创建第一个批次
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>批次号</TableHead>
                  <TableHead>发货编号</TableHead>
                  <TableHead>物流方式</TableHead>
                  <TableHead>承运商</TableHead>
                  <TableHead>跟踪号</TableHead>
                  <TableHead>发货日期</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shipments.map((shipment) => (
                  <TableRow key={shipment.id}>
                    <TableCell>
                      <Badge variant="outline">批次 {shipment.batch_number}</Badge>
                    </TableCell>
                    <TableCell className="font-mono">{shipment.shipment_number}</TableCell>
                    <TableCell>{shipment.shipping_method || '-'}</TableCell>
                    <TableCell>{shipment.carrier || '-'}</TableCell>
                    <TableCell className="font-mono text-sm">
                      {shipment.tracking_number || '-'}
                    </TableCell>
                    <TableCell>
                      {shipment.actual_shipping_date 
                        ? format(new Date(shipment.actual_shipping_date), 'yyyy-MM-dd')
                        : '-'}
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_COLORS[shipment.shipment_status]}>
                        {STATUS_LABELS[shipment.shipment_status] || shipment.shipment_status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        {shipment.shipment_status === 'preparing' && (
                          <>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(shipment.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
