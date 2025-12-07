"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Progress } from "@/components/ui/progress"
import { Plus, FileText, Trash2, CheckCircle, XCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"
import { PaymentFormDialog } from "./payment-form-dialog"

interface Payment {
  id: string
  payment_type: string
  amount: number
  currency: string
  payment_date: string
  payment_method?: string
  bank_name?: string
  transaction_reference?: string
  verification_status: string
  verified_by_user?: { email: string }
  verified_at?: string
  rejection_reason?: string
  notes?: string
  created_at: string
}

interface PaymentSummary {
  total_amount: number
  paid_amount: number
  remaining_amount: number
  currency: string
  payment_progress: number
}

interface PaymentManagerTabProps {
  purchaseOrderId: string
  poNumber: string
}

const PAYMENT_TYPE_LABELS: Record<string, string> = {
  deposit: '定金',
  progress: '进度款',
  final: '尾款',
  full: '全款'
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  bank_transfer: '银行转账',
  cash: '现金',
  check: '支票',
  credit_card: '信用卡',
  paypal: 'PayPal'
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  verified: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800'
}

const STATUS_LABELS: Record<string, string> = {
  pending: '待核实',
  verified: '已核实',
  rejected: '已拒绝'
}

export function PaymentManagerTab({ purchaseOrderId, poNumber }: PaymentManagerTabProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [payments, setPayments] = useState<Payment[]>([])
  const [summary, setSummary] = useState<PaymentSummary | null>(null)
  const [showPaymentDialog, setShowPaymentDialog] = useState(false)
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null)
  const [deletingPayment, setDeletingPayment] = useState<string | null>(null)
  const [verifyingPayment, setVerifyingPayment] = useState<{ id: string; status: 'verified' | 'rejected' } | null>(null)

  useEffect(() => {
    fetchPayments()
  }, [purchaseOrderId])

  const fetchPayments = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/purchase-orders/${purchaseOrderId}/payments`)
      
      if (!response.ok) {
        throw new Error('获取付款记录失败')
      }

      const data = await response.json()
      setPayments(data.payments || [])
      setSummary(data.summary)
    } catch (error: any) {
      toast({
        title: "错误",
        description: error.message || "获取付款记录失败",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDeletePayment = async (paymentId: string) => {
    try {
      const response = await fetch(`/api/purchase-orders/${purchaseOrderId}/payments/${paymentId}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || '删除付款记录失败')
      }

      toast({
        title: "成功",
        description: "付款记录已删除"
      })

      fetchPayments()
    } catch (error: any) {
      toast({
        title: "错误",
        description: error.message,
        variant: "destructive"
      })
    } finally {
      setDeletingPayment(null)
    }
  }

  const handleVerifyPayment = async (paymentId: string, status: 'verified' | 'rejected', rejectionReason?: string) => {
    try {
      const response = await fetch(`/api/purchase-orders/${purchaseOrderId}/payments/${paymentId}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          status,
          rejection_reason: rejectionReason
        })
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || '审核付款失败')
      }

      toast({
        title: "成功",
        description: status === 'verified' ? "付款已核实" : "付款已拒绝"
      })

      fetchPayments()
    } catch (error: any) {
      toast({
        title: "错误",
        description: error.message,
        variant: "destructive"
      })
    } finally {
      setVerifyingPayment(null)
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
      {/* 付款概览 */}
      {summary && (
        <Card>
          <CardHeader>
            <CardTitle>付款概览</CardTitle>
            <CardDescription>采购订单 {poNumber} 的付款进度</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">订单总额</p>
                <p className="text-2xl font-bold">
                  {getCurrencySymbol(summary.currency)}{summary.total_amount.toFixed(2)}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">已付款</p>
                <p className="text-2xl font-bold text-green-600">
                  {getCurrencySymbol(summary.currency)}{summary.paid_amount.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {summary.payment_progress}%
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">待付款</p>
                <p className="text-2xl font-bold text-orange-600">
                  {getCurrencySymbol(summary.currency)}{summary.remaining_amount.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {100 - summary.payment_progress}%
                </p>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">付款进度</span>
                <span className="font-medium">{summary.payment_progress}%</span>
              </div>
              <Progress value={summary.payment_progress} className="h-2" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* 付款记录 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>付款记录</CardTitle>
              <CardDescription>向供应商的付款明细</CardDescription>
            </div>
            <Button onClick={() => {
              setEditingPayment(null)
              setShowPaymentDialog(true)
            }}>
              <Plus className="h-4 w-4 mr-2" />
              记录付款
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-10 w-10 mx-auto mb-2 opacity-50" />
              <p>暂无付款记录</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>付款日期</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead>金额</TableHead>
                  <TableHead>付款方式</TableHead>
                  <TableHead>交易流水</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell>
                      {format(new Date(payment.payment_date), 'yyyy-MM-dd')}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {PAYMENT_TYPE_LABELS[payment.payment_type] || payment.payment_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono">
                      {getCurrencySymbol(payment.currency)}{payment.amount.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      {payment.payment_method 
                        ? PAYMENT_METHOD_LABELS[payment.payment_method] || payment.payment_method
                        : '-'
                      }
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {payment.transaction_reference || '-'}
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_COLORS[payment.verification_status]}>
                        {STATUS_LABELS[payment.verification_status]}
                      </Badge>
                      {payment.rejection_reason && (
                        <p className="text-xs text-red-600 mt-1">
                          {payment.rejection_reason}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {payment.verification_status === 'pending' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleVerifyPayment(payment.id, 'verified')}
                              title="核实付款"
                            >
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setVerifyingPayment({ id: payment.id, status: 'rejected' })}
                              title="拒绝付款"
                            >
                              <XCircle className="h-4 w-4 text-red-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeletingPayment(payment.id)}
                              title="删除"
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

      {/* 付款表单对话框 */}
      <PaymentFormDialog
        open={showPaymentDialog}
        onOpenChange={setShowPaymentDialog}
        purchaseOrderId={purchaseOrderId}
        payment={editingPayment}
        onSuccess={() => {
          setShowPaymentDialog(false)
          fetchPayments()
        }}
      />

      {/* 删除确认对话框 */}
      <AlertDialog open={!!deletingPayment} onOpenChange={() => setDeletingPayment(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这条付款记录吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={() => deletingPayment && handleDeletePayment(deletingPayment)}>
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 拒绝付款对话框 */}
      <AlertDialog open={!!verifyingPayment} onOpenChange={() => setVerifyingPayment(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>拒绝付款</AlertDialogTitle>
            <AlertDialogDescription>
              请输入拒绝原因：
            </AlertDialogDescription>
          </AlertDialogHeader>
          <textarea
            className="w-full min-h-[100px] p-2 border rounded"
            placeholder="请输入拒绝原因..."
            id="rejection-reason"
          />
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              const reason = (document.getElementById('rejection-reason') as HTMLTextAreaElement)?.value
              if (verifyingPayment && reason) {
                handleVerifyPayment(verifyingPayment.id, 'rejected', reason)
              }
            }}>
              确认拒绝
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
