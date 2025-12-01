'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Plus, FileText, Eye } from 'lucide-react'
import { formatDate } from '@/lib/utils/date'
import Link from 'next/link'

type RFQ = {
  id: string
  rfq_number: string
  issue_date: string
  response_deadline: string
  status: string
  sent_at: string | null
  created_by: string
  supplier_count: number
  suppliers: Array<{
    id: string
    name: string
    status: string
  }>
}

export default function RFQsTab({ projectId }: { projectId: string }) {
  const [rfqs, setRfqs] = useState<RFQ[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const fetchRFQs = async () => {
      try {
        setLoading(true)
        
        // 先获取RFQ记录
        const { data: rfqData, error: rfqError } = await supabase
          .from('rfqs')
          .select('*')
          .eq('project_id', projectId)
          .order('created_at', { ascending: false })

        if (rfqError) throw rfqError

        if (!rfqData || rfqData.length === 0) {
          setRfqs([])
          setLoading(false)
          return
        }

        // 获取每个RFQ的供应商信息
        const rfqsWithSuppliers = await Promise.all(
          rfqData.map(async (rfq) => {
            const { data: supplierRecords, error: supplierError } = await supabase
              .from('rfq_suppliers')
              .select(`
                send_status,
                suppliers:supplier_id(id, name)
              `)
              .eq('rfq_id', rfq.id)

            if (supplierError) {
              console.error('Error fetching suppliers for RFQ:', rfq.id, supplierError)
              return {
                ...rfq,
                supplier_count: 0,
                suppliers: []
              }
            }

            const suppliers = (supplierRecords || []).map((record: any) => ({
              id: record.suppliers?.id || '',
              name: record.suppliers?.name || 'Unknown',
              status: record.send_status || 'pending'
            }))

            return {
              ...rfq,
              supplier_count: suppliers.length,
              suppliers
            }
          })
        )

        setRfqs(rfqsWithSuppliers)
      } catch (err: any) {
        console.error('Error fetching RFQs:', err)
        setError(err?.message || 'Failed to load RFQs. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    fetchRFQs()
  }, [projectId, supabase])

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'draft':
        return <Badge variant="outline">Draft</Badge>
      case 'sent':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Sent</Badge>
      case 'partially_sent':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Partially Sent</Badge>
      case 'cancelled':
        return <Badge variant="destructive">Cancelled</Badge>
      default:
        return <Badge variant="outline">Draft</Badge>
    }
  }

  const getSupplierStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'sent':
        return <Badge variant="outline" className="text-green-600 border-green-300">Sent</Badge>
      case 'pending':
        return <Badge variant="outline" className="text-gray-600">Pending</Badge>
      case 'failed':
        return <Badge variant="outline" className="text-red-600 border-red-300">Failed</Badge>
      default:
        return <Badge variant="outline">Pending</Badge>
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
              <CardTitle>Request for Quotation (RFQ)</CardTitle>
              <Badge variant="secondary">{rfqs.length}</Badge>
            </div>
            <Link href={`/rfqs/new?project_id=${projectId}`}>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New RFQ
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {rfqs.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No Request for Quotation</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create the first RFQ for this project
              </p>
              <Link href={`/rfqs/new?project_id=${projectId}`}>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create RFQ
                </Button>
              </Link>
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>RFQ Number</TableHead>
                    <TableHead>Issue Date</TableHead>
                    <TableHead>Deadline</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Suppliers</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rfqs.map((rfq) => (
                    <TableRow key={rfq.id}>
                      <TableCell className="font-medium">
                        {rfq.rfq_number}
                      </TableCell>
                      <TableCell>{formatDate(rfq.issue_date)}</TableCell>
                      <TableCell>{formatDate(rfq.response_deadline)}</TableCell>
                      <TableCell>{getStatusBadge(rfq.status)}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {rfq.suppliers.slice(0, 3).map((supplier) => (
                            <div key={supplier.id} className="flex items-center gap-1">
                              <span className="text-sm truncate max-w-[100px]">{supplier.name}</span>
                              {getSupplierStatusBadge(supplier.status)}
                            </div>
                          ))}
                          {rfq.supplier_count > 3 && (
                            <div className="text-xs text-muted-foreground">
                              +{rfq.supplier_count - 3} more
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Link href={`/rfqs/${rfq.id}`}>
                          <Button variant="ghost" size="sm" title="查看详情">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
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
