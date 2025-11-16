'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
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
import { Plus, Package, Eye } from 'lucide-react'
import { format } from 'date-fns'
import Link from 'next/link'

type PurchaseOrder = {
  id: string
  po_number: string
  order_date: string
  expected_delivery_date: string | null
  supplier_name: string
  subtotal: number
  tax_amount: number
  grand_total: number
  status: string
  created_at: string
}

interface PurchaseOrdersTabProps {
  projectId: string
}

export default function PurchaseOrdersTab({ projectId }: PurchaseOrdersTabProps) {
  const [pos, setPos] = useState<PurchaseOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchPurchaseOrders()
  }, [projectId])

  const fetchPurchaseOrders = async () => {
    try {
      setLoading(true)
      setError(null)

      const { data, error: fetchError } = await supabase
        .from('purchase_orders')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError

      setPos(data || [])
    } catch (err: any) {
      console.error('Error fetching purchase orders:', err)
      setError(err.message || 'Failed to load purchase orders')
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'draft':
        return <Badge variant="outline">Draft</Badge>
      case 'sent':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100 dark:bg-blue-900 dark:text-blue-200">Sent</Badge>
      case 'confirmed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900 dark:text-green-200">Confirmed</Badge>
      case 'processing':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100 dark:bg-yellow-900 dark:text-yellow-200">Processing</Badge>
      case 'shipped':
        return <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100 dark:bg-purple-900 dark:text-purple-200">Shipped</Badge>
      case 'delivered':
        return <Badge className="bg-cyan-100 text-cyan-800 hover:bg-cyan-100 dark:bg-cyan-900 dark:text-cyan-200">Delivered</Badge>
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900 dark:text-green-200">Completed</Badge>
      case 'cancelled':
        return <Badge variant="destructive">Cancelled</Badge>
      default:
        return <Badge variant="outline">{status || 'Draft'}</Badge>
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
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
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              <CardTitle>Purchase Orders</CardTitle>
              <Badge variant="secondary">{pos.length}</Badge>
            </div>
            <Link href={`/purchase-orders/new?project_id=${projectId}`}>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New PO
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {pos.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No Purchase Orders</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create your first purchase order for this project
              </p>
              <Link href={`/purchase-orders/new?project_id=${projectId}`}>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create First PO
                </Button>
              </Link>
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>PO Number</TableHead>
                    <TableHead>Order Date</TableHead>
                    <TableHead>Expected Delivery</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                    <TableHead className="text-right">Tax</TableHead>
                    <TableHead className="text-right">Grand Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pos.map((po) => (
                    <TableRow key={po.id}>
                      <TableCell className="font-medium">
                        {po.po_number}
                      </TableCell>
                      <TableCell>
                        {format(new Date(po.order_date), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell>
                        {po.expected_delivery_date
                          ? format(new Date(po.expected_delivery_date), 'MMM dd, yyyy')
                          : '-'}
                      </TableCell>
                      <TableCell>{po.supplier_name}</TableCell>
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
                            <Button variant="ghost" size="sm" title="查看详情">
                              <Eye className="h-4 w-4" />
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

