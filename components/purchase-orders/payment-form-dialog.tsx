"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"

interface Payment {
  id: string
  payment_type: string
  amount: number
  currency: string
  payment_date: string
  payment_method?: string
  bank_name?: string
  account_number?: string
  transaction_reference?: string
  notes?: string
}

interface PaymentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  purchaseOrderId: string
  payment?: Payment | null
  onSuccess: () => void
}

export function PaymentFormDialog({
  open,
  onOpenChange,
  purchaseOrderId,
  payment,
  onSuccess
}: PaymentFormDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    payment_type: 'deposit',
    amount: '',
    currency: 'CNY',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'bank_transfer',
    bank_name: '',
    account_number: '',
    transaction_reference: '',
    notes: ''
  })

  useEffect(() => {
    if (payment) {
      setFormData({
        payment_type: payment.payment_type,
        amount: payment.amount.toString(),
        currency: payment.currency,
        payment_date: payment.payment_date,
        payment_method: payment.payment_method || 'bank_transfer',
        bank_name: payment.bank_name || '',
        account_number: payment.account_number || '',
        transaction_reference: payment.transaction_reference || '',
        notes: payment.notes || ''
      })
    } else {
      // 重置表单
      setFormData({
        payment_type: 'deposit',
        amount: '',
        currency: 'CNY',
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'bank_transfer',
        bank_name: '',
        account_number: '',
        transaction_reference: '',
        notes: ''
      })
    }
  }, [payment, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // 验证
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast({
        title: "错误",
        description: "请输入有效的付款金额",
        variant: "destructive"
      })
      return
    }

    try {
      setLoading(true)
      
      const url = payment
        ? `/api/purchase-orders/${purchaseOrderId}/payments/${payment.id}`
        : `/api/purchase-orders/${purchaseOrderId}/payments`
      
      const method = payment ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          amount: parseFloat(formData.amount)
        })
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || data.details || '操作失败')
      }

      toast({
        title: "成功",
        description: payment ? "付款记录已更新" : "付款记录已创建"
      })

      onSuccess()
    } catch (error: any) {
      toast({
        title: "错误",
        description: error.message,
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{payment ? '编辑' : '记录'}付款</DialogTitle>
          <DialogDescription>
            填写向供应商的付款信息
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              {/* 付款类型 */}
              <div className="space-y-2">
                <Label htmlFor="payment_type">付款类型 *</Label>
                <Select
                  value={formData.payment_type}
                  onValueChange={(value) => setFormData({ ...formData, payment_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="deposit">定金</SelectItem>
                    <SelectItem value="progress">进度款</SelectItem>
                    <SelectItem value="final">尾款</SelectItem>
                    <SelectItem value="full">全款</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* 付款金额 */}
              <div className="space-y-2">
                <Label htmlFor="amount">付款金额 *</Label>
                <div className="flex gap-2">
                  <Select
                    value={formData.currency}
                    onValueChange={(value) => setFormData({ ...formData, currency: value })}
                  >
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CNY">¥ CNY</SelectItem>
                      <SelectItem value="USD">$ USD</SelectItem>
                      <SelectItem value="EUR">€ EUR</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* 付款日期 */}
              <div className="space-y-2">
                <Label htmlFor="payment_date">付款日期 *</Label>
                <Input
                  id="payment_date"
                  type="date"
                  value={formData.payment_date}
                  onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                  required
                />
              </div>

              {/* 付款方式 */}
              <div className="space-y-2">
                <Label htmlFor="payment_method">付款方式</Label>
                <Select
                  value={formData.payment_method}
                  onValueChange={(value) => setFormData({ ...formData, payment_method: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank_transfer">银行转账</SelectItem>
                    <SelectItem value="cash">现金</SelectItem>
                    <SelectItem value="check">支票</SelectItem>
                    <SelectItem value="credit_card">信用卡</SelectItem>
                    <SelectItem value="paypal">PayPal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 银行信息 */}
            <div className="space-y-2">
              <Label htmlFor="bank_name">银行名称</Label>
              <Input
                id="bank_name"
                value={formData.bank_name}
                onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                placeholder="如：中国工商银行"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* 账号 */}
              <div className="space-y-2">
                <Label htmlFor="account_number">账号</Label>
                <Input
                  id="account_number"
                  value={formData.account_number}
                  onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
                  placeholder="银行账号"
                />
              </div>

              {/* 交易流水号 */}
              <div className="space-y-2">
                <Label htmlFor="transaction_reference">交易流水号</Label>
                <Input
                  id="transaction_reference"
                  value={formData.transaction_reference}
                  onChange={(e) => setFormData({ ...formData, transaction_reference: e.target.value })}
                  placeholder="如：20251207001"
                />
              </div>
            </div>

            {/* 备注 */}
            <div className="space-y-2">
              <Label htmlFor="notes">备注</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="其他说明..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? '提交中...' : (payment ? '更新' : '保存')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
