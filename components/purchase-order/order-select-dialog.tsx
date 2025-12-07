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
import { createClient } from "@/lib/supabase/client"
import { Search, ShoppingCart } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"

export interface Order {
  id: string
  order_number: string
  status: string
  total_amount: number
  currency: string
  order_date: string
  customers?: { name: string } | { name: string }[]
  projects?: { name: string } | { name: string }[]
}

interface OrderSelectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (order: Order) => void
  projectId?: string  // 如果提供了项目ID，只显示该项目的订单
}

const STATUS_LABELS: Record<string, string> = {
  draft: '草稿',
  confirmed: '已确认',
  procurement: '采购中',
  ready_to_ship: '待发货',
  shipped: '已发货',
  delivered: '已送达',
  completed: '已完成',
  cancelled: '已取消'
}

export function OrderSelectDialog({
  open,
  onOpenChange,
  onSelect,
  projectId
}: OrderSelectDialogProps) {
  const { toast } = useToast()
  const supabase = createClient()
  
  const [loading, setLoading] = useState(false)
  const [orders, setOrders] = useState<Order[]>([])
  const [searchQuery, setSearchQuery] = useState("")

  useEffect(() => {
    if (open) {
      fetchOrders()
    }
  }, [open, projectId])

  const fetchOrders = async () => {
    try {
      setLoading(true)
      
      let query = supabase
        .from('orders')
        .select(`
          id,
          order_number,
          status,
          total_amount,
          currency,
          order_date,
          customers(name),
          projects(name)
        `)
        .in('status', ['confirmed', 'procurement', 'ready_to_ship'])  // 只显示进行中的订单
        .order('order_date', { ascending: false })

      // 如果指定了项目，只显示该项目的订单
      if (projectId) {
        query = query.eq('project_id', projectId)
      }

      const { data, error } = await query

      if (error) throw error
      setOrders((data || []) as Order[])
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

  const handleSelect = (order: Order) => {
    onSelect(order)
    onOpenChange(false)
  }

  const getName = (obj: { name: string } | { name: string }[] | undefined) => {
    if (!obj) return ''
    return Array.isArray(obj) ? obj[0]?.name || '' : obj.name
  }

  const filteredOrders = orders.filter(order => 
    order.order_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    getName(order.customers).toLowerCase().includes(searchQuery.toLowerCase()) ||
    getName(order.projects).toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getCurrencySymbol = (currency: string) => {
    const symbols: Record<string, string> = {
      USD: '$', CNY: '¥', EUR: '€', GBP: '£', JPY: '¥'
    }
    return symbols[currency] || currency
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>选择销售订单</DialogTitle>
          <DialogDescription>
            选择要关联的销售订单（可选）
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* 搜索框 */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="搜索订单号、客户、项目..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* 订单列表 */}
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>
                {searchQuery ? '未找到匹配的订单' : projectId ? '该项目暂无进行中的订单' : '暂无可关联的订单'}
              </p>
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden max-h-[400px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>订单号</TableHead>
                    <TableHead>客户</TableHead>
                    <TableHead>项目</TableHead>
                    <TableHead>金额</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>日期</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => (
                    <TableRow key={order.id} className="cursor-pointer hover:bg-muted/50">
                      <TableCell className="font-mono">{order.order_number}</TableCell>
                      <TableCell>{getName(order.customers) || '-'}</TableCell>
                      <TableCell>{getName(order.projects) || '-'}</TableCell>
                      <TableCell className="font-medium">
                        {getCurrencySymbol(order.currency)}{order.total_amount.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {STATUS_LABELS[order.status] || order.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {format(new Date(order.order_date), 'yyyy-MM-dd')}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSelect(order)}
                        >
                          选择
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* 底部按钮 */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button variant="secondary" onClick={() => handleSelect(null as any)}>
              不关联（稍后手动关联）
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
