"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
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
import { Package, Plus, Eye, Trash2, FileText, Ship, CheckCircle, Clock, TrendingUp } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"
import { ShipmentDetailDialog } from "./shipment-detail-dialog"
import { CustomsClearanceDialog } from "./customs-clearance-dialog"
import { 
  SHIPMENT_STATUS_LABELS, 
  SHIPMENT_STATUS_COLORS,
  TRANSPORT_MODE_LABELS 
} from "@/lib/types/order-management"
import type { Shipment } from "@/lib/types/order-management"

interface ShipmentManagerTabProps {
  orderId: string
  orderNumber: string
}

interface ShipmentStats {
  total: number
  preparing: number
  in_transit: number
  delivered: number
}

export function ShipmentManagerTab({ orderId, orderNumber }: ShipmentManagerTabProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [stats, setStats] = useState<ShipmentStats>({
    total: 0,
    preparing: 0,
    in_transit: 0,
    delivered: 0
  })

  // Dialog states
  const [showDetailDialog, setShowDetailDialog] = useState(false)
  const [showCustomsDialog, setShowCustomsDialog] = useState(false)
  const [selectedShipmentId, setSelectedShipmentId] = useState<string | null>(null)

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

      const shipmentsList = data.shipments || []
      setShipments(shipmentsList)

      // 计算统计数据
      const newStats = {
        total: shipmentsList.length,
        preparing: shipmentsList.filter((s: Shipment) => s.status === 'preparing' || s.status === 'customs_clearing').length,
        in_transit: shipmentsList.filter((s: Shipment) => s.status === 'loaded' || s.status === 'in_transit' || s.status === 'arrived').length,
        delivered: shipmentsList.filter((s: Shipment) => s.status === 'delivered').length
      }
      setStats(newStats)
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
    if (!confirm('确定要删除这个发货批次吗？此操作无法撤销！')) return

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

  const handleViewDetails = (shipmentId: string) => {
    setSelectedShipmentId(shipmentId)
    setShowDetailDialog(true)
  }

  const handleManageCustoms = (shipmentId: string) => {
    setSelectedShipmentId(shipmentId)
    setShowCustomsDialog(true)
  }

  const handleGenerateCI = async (shipmentId: string, shipmentNumber: string) => {
    if (!confirm(`确定为批次 ${shipmentNumber} 生成商业发票吗？`)) return

    try {
      const response = await fetch(`/api/orders/${orderId}/shipments/${shipmentId}/ci`, {
        method: 'POST'
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 409) {
          toast({
            title: "已有商业发票",
            description: `该批次已有发票：${data.existing_invoice?.invoice_number}`,
            variant: "destructive"
          })
        } else {
          throw new Error(data.error || '生成失败')
        }
        return
      }

      toast({
        title: "生成成功",
        description: data.message
      })

      fetchShipments()
    } catch (error: any) {
      toast({
        title: "生成失败",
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
      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              总批次数
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-muted-foreground" />
              <span className="text-2xl font-bold">{stats.total}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              准备中
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-yellow-600" />
              <span className="text-2xl font-bold text-yellow-600">{stats.preparing}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              运输中
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Ship className="h-5 w-5 text-blue-600" />
              <span className="text-2xl font-bold text-blue-600">{stats.in_transit}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              已交付
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="text-2xl font-bold text-green-600">{stats.delivered}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 发货批次列表 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>发货批次</CardTitle>
              <CardDescription>
                管理订单 {orderNumber} 的分批发货
              </CardDescription>
            </div>
            <Button onClick={() => router.push(`/orders/${orderId}/shipments/new`)}>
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
              <Button 
                variant="outline" 
                className="mt-4"
                onClick={() => router.push(`/orders/${orderId}/shipments/new`)}
              >
                创建第一个批次
              </Button>
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>批次</TableHead>
                    <TableHead>发货编号</TableHead>
                    <TableHead>运输方式</TableHead>
                    <TableHead>承运商</TableHead>
                    <TableHead>发货日期</TableHead>
                    <TableHead>预计到达</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shipments.map((shipment) => (
                    <TableRow key={shipment.id}>
                      <TableCell>
                        <Badge variant="outline">第 {shipment.batch_number} 批</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{shipment.shipment_number}</TableCell>
                      <TableCell>
                        {shipment.transport_mode ? TRANSPORT_MODE_LABELS[shipment.transport_mode] : '-'}
                      </TableCell>
                      <TableCell>{shipment.carrier || '-'}</TableCell>
                      <TableCell>
                        {shipment.shipment_date 
                          ? format(new Date(shipment.shipment_date), 'yyyy-MM-dd')
                          : '-'}
                      </TableCell>
                      <TableCell>
                        {shipment.eta 
                          ? format(new Date(shipment.eta), 'yyyy-MM-dd')
                          : shipment.estimated_delivery_date
                            ? format(new Date(shipment.estimated_delivery_date), 'yyyy-MM-dd')
                            : '-'}
                      </TableCell>
                      <TableCell>
                        <Badge className={`${SHIPMENT_STATUS_COLORS[shipment.status]} text-white`}>
                          {SHIPMENT_STATUS_LABELS[shipment.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleViewDetails(shipment.id)}
                            title="查看详情"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleManageCustoms(shipment.id)}
                            title="报关管理"
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleGenerateCI(shipment.id, shipment.shipment_number)}
                            title="生成商业发票"
                          >
                            <TrendingUp className="h-4 w-4" />
                          </Button>
                          {shipment.status === 'preparing' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(shipment.id)}
                              title="删除批次"
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 对话框组件 */}
      <ShipmentDetailDialog
        open={showDetailDialog}
        onOpenChange={setShowDetailDialog}
        shipmentId={selectedShipmentId}
        orderId={orderId}
        onUpdate={fetchShipments}
      />

      <CustomsClearanceDialog
        open={showCustomsDialog}
        onOpenChange={setShowCustomsDialog}
        shipmentId={selectedShipmentId}
        orderId={orderId}
        onSuccess={fetchShipments}
      />
    </div>
  )
}
