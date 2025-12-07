"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { CUSTOMS_STATUS_LABELS, CUSTOMS_STATUS_COLORS } from "@/lib/types/order-management"
import type { CustomsStatus } from "@/lib/types/order-management"
import { Clock, CheckCircle, XCircle, AlertTriangle } from "lucide-react"

interface CustomsClearanceDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  shipmentId: string | null
  orderId: string
  onSuccess: () => void
}

export function CustomsClearanceDialog({
  open,
  onOpenChange,
  shipmentId,
  orderId,
  onSuccess
}: CustomsClearanceDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [existingCustoms, setExistingCustoms] = useState<any>(null)
  
  const [formData, setFormData] = useState({
    customs_declaration_number: '',
    customs_date: '',
    customs_office: '',
    customs_broker: '',
    commercial_invoice_number: '',
    status: 'preparing' as CustomsStatus,
    notes: ''
  })

  useEffect(() => {
    if (open && shipmentId) {
      fetchCustoms()
    }
  }, [open, shipmentId])

  const fetchCustoms = async () => {
    if (!shipmentId) return

    setLoading(true)
    try {
      const response = await fetch(`/api/orders/${orderId}/shipments/${shipmentId}/customs`)
      const data = await response.json()

      if (response.ok && data.customs) {
        setExistingCustoms(data.customs)
        setFormData({
          customs_declaration_number: data.customs.customs_declaration_number || '',
          customs_date: data.customs.customs_date || '',
          customs_office: data.customs.customs_office || '',
          customs_broker: data.customs.customs_broker || '',
          commercial_invoice_number: data.customs.commercial_invoice_number || '',
          status: data.customs.status || 'preparing',
          notes: data.customs.notes || ''
        })
      }
    } catch (error: any) {
      console.error('获取报关记录失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!shipmentId) return

    setSaving(true)

    try {
      const response = await fetch(`/api/orders/${orderId}/shipments/${shipmentId}/customs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '保存失败')
      }

      toast({
        title: existingCustoms ? "更新成功" : "创建成功",
        description: "报关记录已保存"
      })

      onSuccess()
      onOpenChange(false)
    } catch (error: any) {
      toast({
        title: "保存失败",
        description: error.message,
        variant: "destructive"
      })
    } finally {
      setSaving(false)
    }
  }

  const getStatusIcon = (status: CustomsStatus) => {
    switch (status) {
      case 'preparing':
        return <Clock className="h-4 w-4" />
      case 'submitted':
      case 'under_review':
      case 'inspection':
        return <AlertTriangle className="h-4 w-4" />
      case 'cleared':
        return <CheckCircle className="h-4 w-4" />
      case 'rejected':
        return <XCircle className="h-4 w-4" />
      default:
        return null
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {existingCustoms ? '编辑报关记录' : '创建报关记录'}
          </DialogTitle>
          <DialogDescription>
            管理发货批次的报关信息和状态
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">加载中...</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* 报关状态 */}
            <div>
              <Label>报关状态 *</Label>
              <Select
                value={formData.status}
                onValueChange={(v) => setFormData({ ...formData, status: v as CustomsStatus })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CUSTOMS_STATUS_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(value as CustomsStatus)}
                        <span>{label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                报关流程：准备中 → 已申报 → 审核中 → 查验中 → 已放行
              </p>
            </div>

            {/* 基本信息 */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>报关单号</Label>
                <Input
                  value={formData.customs_declaration_number}
                  onChange={(e) => setFormData({ ...formData, customs_declaration_number: e.target.value })}
                  placeholder="海关报关单号"
                />
              </div>
              <div>
                <Label>报关日期</Label>
                <Input
                  type="date"
                  value={formData.customs_date}
                  onChange={(e) => setFormData({ ...formData, customs_date: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>报关海关</Label>
                <Input
                  value={formData.customs_office}
                  onChange={(e) => setFormData({ ...formData, customs_office: e.target.value })}
                  placeholder="如：深圳海关、上海海关"
                />
              </div>
              <div>
                <Label>报关行</Label>
                <Input
                  value={formData.customs_broker}
                  onChange={(e) => setFormData({ ...formData, customs_broker: e.target.value })}
                  placeholder="报关代理公司名称"
                />
              </div>
            </div>

            <div>
              <Label>商业发票号</Label>
              <Input
                value={formData.commercial_invoice_number}
                onChange={(e) => setFormData({ ...formData, commercial_invoice_number: e.target.value })}
                placeholder="关联的商业发票号"
              />
              <p className="text-xs text-muted-foreground mt-1">
                用于报关的商业发票编号
              </p>
            </div>

            {/* 状态提示 */}
            {formData.status !== 'preparing' && (
              <div className="p-4 border rounded-lg bg-muted/30">
                <div className="flex items-start gap-3">
                  <Badge className={`${CUSTOMS_STATUS_COLORS[formData.status]} text-white mt-0.5`}>
                    {CUSTOMS_STATUS_LABELS[formData.status]}
                  </Badge>
                  <div className="flex-1">
                    {formData.status === 'submitted' && (
                      <p className="text-sm text-muted-foreground">
                        已向海关提交申报，等待审核
                      </p>
                    )}
                    {formData.status === 'under_review' && (
                      <p className="text-sm text-muted-foreground">
                        海关正在审核报关文件
                      </p>
                    )}
                    {formData.status === 'inspection' && (
                      <p className="text-sm text-muted-foreground">
                        海关正在进行货物查验
                      </p>
                    )}
                    {formData.status === 'cleared' && (
                      <p className="text-sm text-green-600 font-medium">
                        ✅ 海关已放行，可以安排提货
                      </p>
                    )}
                    {formData.status === 'rejected' && (
                      <p className="text-sm text-red-600 font-medium">
                        ❌ 报关被退单，请检查文件或联系报关行
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 备注 */}
            <div>
              <Label>备注</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={4}
                placeholder="记录报关过程中的重要信息、问题或特殊情况..."
              />
            </div>

            {/* 文档提示 */}
            <div className="p-4 border-l-4 border-blue-500 bg-blue-50 dark:bg-blue-950/20">
              <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
                常见报关文档
              </h4>
              <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                <li>• 商业发票 (Commercial Invoice)</li>
                <li>• 装箱单 (Packing List)</li>
                <li>• 提单 (Bill of Lading / Air Waybill)</li>
                <li>• 报关单 (Customs Declaration)</li>
                <li>• 原产地证 (Certificate of Origin)</li>
                <li>• 质检证书 (Quality Certificate，如需)</li>
              </ul>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                💡 提示：相关文档可在"文档管理"Tab中上传
              </p>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            取消
          </Button>
          <Button onClick={handleSubmit} disabled={saving || loading}>
            {saving ? '保存中...' : existingCustoms ? '更新' : '创建'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
