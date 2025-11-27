'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Package, Eye, Edit } from 'lucide-react'
import { format } from 'date-fns'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

type PurchaseOrder = {
  id: string
  po_number: string
  order_date: string
  expected_delivery_date: string | null
  project_id: string
  project_name?: string
  subtotal: number
  tax_amount: number
  grand_total: number
  status: string
  created_at: string
}

interface PurchaseOrdersTabProps {
  supplierId: string
}

export default function PurchaseOrdersTab({ supplierId }: PurchaseOrdersTabProps) {
  const router = useRouter()
  const [pos, setPos] = useState<PurchaseOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchPurchaseOrders()
  }, [supplierId])

  const fetchPurchaseOrders = async () => {
    try {
      setLoading(true)
      setError(null)

      const { data, error: fetchError } = await supabase
        .from('purchase_orders')
        .select(`
          id,
          po_number,
          order_date,
          expected_delivery_date,
          project_id,
          subtotal,
          tax_amount,
          grand_total,
          status,
          created_at,
          projects!inner(name)
        `)
        .eq('supplier_id', supplierId)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError

      // Transform data to include project name
      const transformedData = (data || []).map((po: any) => ({
        ...po,
        project_name: po.projects?.name || '',
      }))

      setPos(transformedData)
    } catch (err: any) {
      console.error('Error fetching purchase orders:', err)
      setError(err.message || '加载采购订单失败')
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'draft':
        return <Badge variant="outline">草稿</Badge>
      case 'sent':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100 dark:bg-blue-900 dark:text-blue-200">已发送</Badge>
      case 'confirmed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900 dark:text-green-200">已确认</Badge>
      case 'processing':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100 dark:bg-yellow-900 dark:text-yellow-200">处理中</Badge>
      case 'shipped':
        return <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100 dark:bg-purple-900 dark:text-purple-200">已发货</Badge>
      case 'delivered':
        return <Badge className="bg-cyan-100 text-cyan-800 hover:bg-cyan-100 dark:bg-cyan-900 dark:text-cyan-200">已交付</Badge>
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900 dark:text-green-200">已完成</Badge>
      case 'cancelled':
        return <Badge variant="destructive">已取消</Badge>
      default:
        return <Badge variant="outline">{status || '草稿'}</Badge>
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
    }).format(amount)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-destructive">
          {error}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              <CardTitle>采购订单</CardTitle>
              <Badge variant="secondary">{pos.length}</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {pos.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">暂无采购订单</h3>
              <p className="text-sm text-muted-foreground">
                该供应商还没有采购订单
              </p>
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-semibold">PO编号</TableHead>
                    <TableHead className="font-semibold">项目</TableHead>
                    <TableHead className="font-semibold">订单日期</TableHead>
                    <TableHead className="font-semibold">预计交货</TableHead>
                    <TableHead className="text-right font-semibold">小计</TableHead>
                    <TableHead className="text-right font-semibold">税费</TableHead>
                    <TableHead className="text-right font-semibold">总计</TableHead>
                    <TableHead className="font-semibold">状态</TableHead>
                    <TableHead className="text-right font-semibold">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pos.map((po) => (
                    <TableRow key={po.id}>
                      <TableCell className="font-medium">
                        {po.po_number}
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/projects/${po.project_id}`}
                          className="text-primary hover:underline"
                        >
                          {po.project_name || '-'}
                        </Link>
                      </TableCell>
                      <TableCell>
                        {format(new Date(po.order_date), 'yyyy/MM/dd')}
                      </TableCell>
                      <TableCell>
                        {po.expected_delivery_date
                          ? format(new Date(po.expected_delivery_date), 'yyyy/MM/dd')
                          : '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(po.subtotal)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(po.tax_amount)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(po.grand_total)}
                      </TableCell>
                      <TableCell>{getStatusBadge(po.status)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/purchase-orders/${po.id}`}>
                            <Button
                              variant="ghost"
                              size="sm"
                              title="查看详情"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={`/purchase-orders/${po.id}/edit`}>
                            <Button
                              variant="ghost"
                              size="sm"
                              title="编辑"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Link>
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
    </div>
  )
}
