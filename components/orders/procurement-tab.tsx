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
import { ShoppingCart, Link as LinkIcon, Eye } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"

interface PurchaseOrder {
  id: string
  po_number: string
  supplier_id: string
  suppliers?: { name: string }
  total_amount: number
  currency: string
  status: string
  created_at: string
}

interface ProcurementTabProps {
  orderId: string
  orderNumber: string
}

const STATUS_LABELS: Record<string, string> = {
  draft: '草稿',
  sent: '已发送',
  confirmed: '已确认',
  pending: '待处理',
  partial: '部分到货',
  completed: '已完成',
  cancelled: '已取消'
}

export function ProcurementTab({ orderId, orderNumber }: ProcurementTabProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)  // 临时改为 false
  const [linkedPOs, setLinkedPOs] = useState<PurchaseOrder[]>([])
  const [availablePOs, setAvailablePOs] = useState<PurchaseOrder[]>([])

  useEffect(() => {
    // TODO: 实现采购订单 API
    // fetchPurchaseOrders()
    // 临时显示空状态
  }, [orderId])

  const fetchPurchaseOrders = async () => {
    try {
      setLoading(true)
      
      // 获取已关联的采购订单
      const linkedRes = await fetch(`/api/purchase-orders?sales_order_id=${orderId}`)
      const linkedData = await linkedRes.json()
      setLinkedPOs(linkedData.purchaseOrders || [])

      // 获取可关联的采购订单
      const availRes = await fetch(`/api/orders/${orderId}/link-po`)
      const availData = await availRes.json()
      setAvailablePOs(availData.available_pos || [])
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

  const handleLink = async (poId: string) => {
    try {
      const response = await fetch(`/api/orders/${orderId}/link-po`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purchase_order_ids: [poId] })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '关联失败')
      }

      toast({ title: "关联成功" })
      fetchPurchaseOrders()
    } catch (error: any) {
      toast({
        title: "关联失败",
        description: error.message,
        variant: "destructive"
      })
    }
  }

  const getCurrencySymbol = (currency: string) => {
    const symbols: Record<string, string> = {
      USD: '$', CNY: '¥', EUR: '€', GBP: '£', JPY: '¥'
    }
    return symbols[currency] || currency
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 已关联的采购订单 */}
      <Card>
        <CardHeader>
          <CardTitle>已关联采购订单</CardTitle>
          <CardDescription>
            该销售订单关联的采购订单
          </CardDescription>
        </CardHeader>
        <CardContent>
          {linkedPOs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <ShoppingCart className="h-10 w-10 mx-auto mb-2 opacity-50" />
              <p>暂无关联的采购订单</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>采购订单号</TableHead>
                  <TableHead>供应商</TableHead>
                  <TableHead>金额</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>创建日期</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {linkedPOs.map((po) => (
                  <TableRow key={po.id}>
                    <TableCell className="font-mono">{po.po_number}</TableCell>
                    <TableCell>{po.suppliers?.name || '-'}</TableCell>
                    <TableCell>
                      {getCurrencySymbol(po.currency)}{po.total_amount.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge>{STATUS_LABELS[po.status] || po.status}</Badge>
                    </TableCell>
                    <TableCell>
                      {format(new Date(po.created_at), 'yyyy-MM-dd')}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 可关联的采购订单 */}
      {availablePOs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>可关联采购订单</CardTitle>
            <CardDescription>
              包含相同产品的未关联采购订单
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>采购订单号</TableHead>
                  <TableHead>供应商</TableHead>
                  <TableHead>金额</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {availablePOs.map((po) => (
                  <TableRow key={po.id}>
                    <TableCell className="font-mono">{po.po_number}</TableCell>
                    <TableCell>{po.suppliers?.name || '-'}</TableCell>
                    <TableCell>
                      {getCurrencySymbol(po.currency)}{po.total_amount.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{STATUS_LABELS[po.status] || po.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleLink(po.id)}
                      >
                        <LinkIcon className="h-4 w-4 mr-1" />
                        关联
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
