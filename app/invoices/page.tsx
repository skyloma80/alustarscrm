"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { FileText, Plus, Search, Download, Send, Eye } from "lucide-react"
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
  orders?: {
    order_number: string
    customers: {
      name: string
    }
  }
}

const INVOICE_TYPE_LABELS = {
  proforma: '形式发票(PI)',
  commercial: '商业发票(CI)'
}

const STATUS_LABELS = {
  draft: '草稿',
  sent: '已发送',
  confirmed: '已确认',
  cancelled: '已取消'
}

const STATUS_COLORS = {
  draft: 'bg-gray-500',
  sent: 'bg-blue-500',
  confirmed: 'bg-green-500',
  cancelled: 'bg-red-500'
}

export default function InvoicesPage() {
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [filteredInvoices, setFilteredInvoices] = useState<Invoice[]>([])
  
  // 筛选条件
  const [searchTerm, setSearchTerm] = useState("")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  useEffect(() => {
    loadInvoices()
  }, [])

  useEffect(() => {
    filterInvoices()
  }, [invoices, searchTerm, typeFilter, statusFilter])

  const loadInvoices = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/invoices')
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '获取发票列表失败')
      }

      setInvoices(data.invoices || [])
    } catch (error: any) {
      console.error('加载发票列表失败:', error)
      toast({
        title: "加载失败",
        description: error.message,
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const filterInvoices = () => {
    let filtered = invoices

    // 搜索过滤
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(inv =>
        inv.invoice_number.toLowerCase().includes(term) ||
        inv.orders?.customers?.name.toLowerCase().includes(term) ||
        inv.orders?.order_number.toLowerCase().includes(term)
      )
    }

    // 类型过滤
    if (typeFilter !== 'all') {
      filtered = filtered.filter(inv => inv.invoice_type === typeFilter)
    }

    // 状态过滤
    if (statusFilter !== 'all') {
      filtered = filtered.filter(inv => inv.status === statusFilter)
    }

    setFilteredInvoices(filtered)
  }

  const getCurrencySymbol = (currency: string) => {
    const symbols: Record<string, string> = {
      USD: '$', CNY: '¥', EUR: '€', GBP: '£', JPY: '¥'
    }
    return symbols[currency] || currency
  }

  const handleViewInvoice = (id: string) => {
    router.push(`/invoices/${id}`)
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">发票管理</h1>
            <p className="text-muted-foreground mt-1">
              管理形式发票(PI)和商业发票(CI)
            </p>
          </div>
          <Button onClick={() => router.push('/invoices/new')}>
            <Plus className="mr-2 h-4 w-4" />
            创建发票
          </Button>
        </div>

        {/* Filters */}
        <div className="flex gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="搜索发票号、客户名称或订单号..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="发票类型" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部类型</SelectItem>
              <SelectItem value="proforma">形式发票(PI)</SelectItem>
              <SelectItem value="commercial">商业发票(CI)</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="状态" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部状态</SelectItem>
              <SelectItem value="draft">草稿</SelectItem>
              <SelectItem value="sent">已发送</SelectItem>
              <SelectItem value="confirmed">已确认</SelectItem>
              <SelectItem value="cancelled">已取消</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-card border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">总发票数</p>
            <p className="text-2xl font-bold">{invoices.length}</p>
          </div>
          <div className="bg-card border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">形式发票(PI)</p>
            <p className="text-2xl font-bold">
              {invoices.filter(i => i.invoice_type === 'proforma').length}
            </p>
          </div>
          <div className="bg-card border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">商业发票(CI)</p>
            <p className="text-2xl font-bold">
              {invoices.filter(i => i.invoice_type === 'commercial').length}
            </p>
          </div>
          <div className="bg-card border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">待发送</p>
            <p className="text-2xl font-bold">
              {invoices.filter(i => i.status === 'draft').length}
            </p>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="text-center py-12 border rounded-lg bg-muted/20">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">
              {searchTerm || typeFilter !== 'all' || statusFilter !== 'all' 
                ? '没有找到匹配的发票' 
                : '暂无发票'}
            </p>
          </div>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>类型</TableHead>
                  <TableHead>发票号</TableHead>
                  <TableHead>日期</TableHead>
                  <TableHead>客户</TableHead>
                  <TableHead>订单号</TableHead>
                  <TableHead className="text-right">金额</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.map((invoice) => (
                  <TableRow key={invoice.id} className="cursor-pointer hover:bg-muted/50" onClick={() => handleViewInvoice(invoice.id)}>
                    <TableCell>
                      <Badge variant="outline">
                        {INVOICE_TYPE_LABELS[invoice.invoice_type]}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono font-medium">
                      {invoice.invoice_number}
                    </TableCell>
                    <TableCell>
                      {format(new Date(invoice.invoice_date), 'yyyy-MM-dd')}
                    </TableCell>
                    <TableCell>
                      {invoice.orders?.customers?.name || '-'}
                    </TableCell>
                    <TableCell className="font-mono">
                      {invoice.orders?.order_number || '-'}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {getCurrencySymbol(invoice.currency)}
                      {invoice.total_amount.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_COLORS[invoice.status]}>
                        {STATUS_LABELS[invoice.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewInvoice(invoice.id)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </MainLayout>
  )
}
