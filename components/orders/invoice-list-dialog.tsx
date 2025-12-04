"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { FileText, Download, Eye, Trash2, Plus } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"

interface Invoice {
  id: string
  invoice_type: 'proforma' | 'commercial'
  invoice_number: string
  invoice_date: string
  total_amount: number
  currency: string
  status: 'draft' | 'sent' | 'confirmed' | 'cancelled'
}

interface InvoiceListDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orderId: string
  orderNumber: string
  onGeneratePI?: () => void
}

const INVOICE_TYPE_LABELS = {
  proforma: '形式发票',
  commercial: '商业发票'
}

const STATUS_LABELS = {
  draft: '草稿',
  sent: '已发送',
  confirmed: '已确认',
  cancelled: '已取消'
}

export function InvoiceListDialog({
  open,
  onOpenChange,
  orderId,
  orderNumber,
  onGeneratePI
}: InvoiceListDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [invoices, setInvoices] = useState<Invoice[]>([])

  useEffect(() => {
    if (open) {
      fetchInvoices()
    }
  }, [open, orderId])

  const fetchInvoices = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/orders/${orderId}/invoices`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '获取发票失败')
      }

      setInvoices(data.invoices || [])
    } catch (error: any) {
      console.error('获取发票失败:', error)
      toast({
        title: "加载失败",
        description: error.message,
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (invoiceId: string) => {
    if (!confirm('确定要删除这张发票吗？')) return

    try {
      const response = await fetch(`/api/orders/${orderId}/invoices/${invoiceId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '删除失败')
      }

      toast({ title: "删除成功" })
      fetchInvoices()
    } catch (error: any) {
      toast({
        title: "删除失败",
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>发票管理</DialogTitle>
          <DialogDescription>
            订单号：{orderNumber}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={onGeneratePI}>
              <Plus className="h-4 w-4 mr-2" />
              生成形式发票
            </Button>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            </div>
          ) : invoices.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>暂无发票</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>类型</TableHead>
                  <TableHead>发票号</TableHead>
                  <TableHead>日期</TableHead>
                  <TableHead>金额</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell>
                      <Badge variant="outline">
                        {INVOICE_TYPE_LABELS[invoice.invoice_type]}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono">{invoice.invoice_number}</TableCell>
                    <TableCell>{format(new Date(invoice.invoice_date), 'yyyy-MM-dd')}</TableCell>
                    <TableCell className="font-medium">
                      {getCurrencySymbol(invoice.currency)}{invoice.total_amount.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={invoice.status === 'confirmed' ? 'default' : 'secondary'}>
                        {STATUS_LABELS[invoice.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                        {invoice.status === 'draft' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(invoice.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
