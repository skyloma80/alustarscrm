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
import { Plus, FileText, Eye, Edit, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import Link from 'next/link'

type Quotation = {
  id: string
  quotation_number: string
  customer_name: string
  version: number
  status: string
  currency: string
  total_amount: number
  discount: number
  final_amount: number
  validity_days: number
  delivery_days: number
  sent_at: string | null
  expired_at: string | null
  created_at: string
}

interface QuotationsTabProps {
  projectId: string
}

export default function QuotationsTab({ projectId }: QuotationsTabProps) {
  const [quotations, setQuotations] = useState<Quotation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchQuotations()
  }, [projectId])

  const fetchQuotations = async () => {
    try {
      setLoading(true)
      setError(null)

      const { data, error: fetchError } = await supabase
        .from('quotations')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError

      setQuotations(data || [])
    } catch (err: any) {
      console.error('Error fetching quotations:', err)
      setError(err.message || 'Failed to load quotations')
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
      case 'accepted':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900 dark:text-green-200">Accepted</Badge>
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>
      case 'expired':
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100 dark:bg-gray-900 dark:text-gray-200">Expired</Badge>
      default:
        return <Badge variant="outline">{status || 'Draft'}</Badge>
    }
  }

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount)
  }

  const handleDelete = async (quotationId: string) => {
    if (!confirm('Are you sure you want to delete this Quotation?')) return

    try {
      const { error: deleteError } = await supabase
        .from('quotations')
        .delete()
        .eq('id', quotationId)

      if (deleteError) throw deleteError

      // Refresh list
      fetchQuotations()
    } catch (err: any) {
      console.error('Error deleting quotation:', err)
      alert(`Failed to delete Quotation: ${err.message}`)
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
              <FileText className="h-5 w-5" />
              <CardTitle>Quotation</CardTitle>
              <Badge variant="secondary">{quotations.length}</Badge>
            </div>
            <Link href={`/quotations/new?project_id=${projectId}`}>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Quotation
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {quotations.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No Quotation</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create the first quotation for this project
              </p>
              <Link href={`/quotations/new?project_id=${projectId}`}>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Quotation
                </Button>
              </Link>
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quotation No.</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Currency</TableHead>
                    <TableHead className="text-right">Total Amount</TableHead>
                    <TableHead className="text-right">Discount</TableHead>
                    <TableHead className="text-right">Final Amount</TableHead>
                    <TableHead>Validity</TableHead>
                    <TableHead>Delivery</TableHead>
                    <TableHead>Sent At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {quotations.map((quotation) => (
                    <TableRow key={quotation.id}>
                      <TableCell className="font-medium">
                        {quotation.quotation_number}
                      </TableCell>
                      <TableCell>{quotation.customer_name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">v{quotation.version}</Badge>
                      </TableCell>
                      <TableCell>{getStatusBadge(quotation.status)}</TableCell>
                      <TableCell>{quotation.currency}</TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(quotation.total_amount, quotation.currency)}
                      </TableCell>
                      <TableCell className="text-right">
                        {quotation.discount > 0
                          ? formatCurrency(quotation.discount, quotation.currency)
                          : '-'}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(quotation.final_amount, quotation.currency)}
                      </TableCell>
                      <TableCell>{quotation.validity_days} days</TableCell>
                      <TableCell>{quotation.delivery_days} days</TableCell>
                      <TableCell>
                        {quotation.sent_at
                          ? format(new Date(quotation.sent_at), 'yyyy-MM-dd')
                          : '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/quotations/${quotation.id}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={`/quotations/${quotation.id}/edit`}>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(quotation.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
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

