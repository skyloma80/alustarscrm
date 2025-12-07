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
import { Plus, ShoppingCart, Eye, Edit, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import Link from 'next/link'
import { useToast } from '@/hooks/use-toast'

type SalesOrder = {
  id: string
  order_number: string
  customer_name: string
  status: string
  currency: string
  total_amount: number
  order_date: string
  delivery_date: string | null
  created_at: string
}

interface SalesOrdersTabProps {
  projectId: string
}

export default function SalesOrdersTab({ projectId }: SalesOrdersTabProps) {
  const [orders, setOrders] = useState<SalesOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()
  const { toast } = useToast()

  useEffect(() => {
    fetchOrders()
  }, [projectId])

  const fetchOrders = async () => {
    try {
      setLoading(true)
      setError(null)

      const { data, error: fetchError } = await supabase
        .from('orders')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError

      setOrders(data || [])
    } catch (err: any) {
      console.error('Error fetching sales orders:', err)
      setError(err.message || 'Failed to load sales orders')
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const statusColors: Record<string, string> = {
      draft: 'outline',
      confirmed: 'bg-blue-100 text-blue-800 hover:bg-blue-100',
      procurement: 'bg-purple-100 text-purple-800 hover:bg-purple-100',
      ready_to_ship: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100',
      shipped: 'bg-orange-100 text-orange-800 hover:bg-orange-100',
      delivered: 'bg-green-100 text-green-800 hover:bg-green-100',
      completed: 'bg-green-600 text-white hover:bg-green-600',
      cancelled: 'bg-red-100 text-red-800 hover:bg-red-100',
    }

    const statusLabels: Record<string, string> = {
      draft: 'Draft',
      confirmed: 'Confirmed',
      procurement: 'Procurement',
      ready_to_ship: 'Ready to Ship',
      shipped: 'Shipped',
      delivered: 'Delivered',
      completed: 'Completed',
      cancelled: 'Cancelled',
    }

    const colorClass = statusColors[status?.toLowerCase()] || 'outline'
    const label = statusLabels[status?.toLowerCase()] || status

    return <Badge className={colorClass}>{label}</Badge>
  }

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount)
  }

  const handleDelete = async (orderId: string) => {
    if (!confirm('Are you sure you want to delete this Sales Order?')) return

    try {
      const { error: deleteError } = await supabase
        .from('orders')
        .delete()
        .eq('id', orderId)

      if (deleteError) throw deleteError

      toast({
        title: 'Success',
        description: 'Sales Order deleted successfully',
      })

      // Refresh list
      fetchOrders()
    } catch (err: any) {
      console.error('Error deleting order:', err)
      toast({
        title: 'Delete Failed',
        description: err.message || 'Failed to delete Sales Order',
        variant: 'destructive',
      })
    }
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
              <ShoppingCart className="h-5 w-5" />
              <CardTitle>Sales Orders</CardTitle>
              <Badge variant="secondary">{orders.length}</Badge>
            </div>
            <Link href={`/orders/new?project_id=${projectId}`}>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Sales Order
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No Sales Orders</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create the first sales order for this project
              </p>
              <Link href={`/orders/new?project_id=${projectId}`}>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Sales Order
                </Button>
              </Link>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order Number</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Order Date</TableHead>
                  <TableHead>Delivery Date</TableHead>
                  <TableHead className="text-right">Total Amount</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/orders/${order.id}`}
                        className="hover:underline text-primary"
                      >
                        {order.order_number}
                      </Link>
                    </TableCell>
                    <TableCell>{order.customer_name}</TableCell>
                    <TableCell>{getStatusBadge(order.status)}</TableCell>
                    <TableCell>
                      {order.order_date ? format(new Date(order.order_date), 'yyyy-MM-dd') : '-'}
                    </TableCell>
                    <TableCell>
                      {order.delivery_date ? format(new Date(order.delivery_date), 'yyyy-MM-dd') : '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(order.total_amount, order.currency)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/orders/${order.id}`}>
                          <Button variant="ghost" size="icon">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                        {order.status === 'draft' && (
                          <>
                            <Link href={`/orders/${order.id}/edit`}>
                              <Button variant="ghost" size="icon">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(order.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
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
