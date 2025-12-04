"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle, CheckCircle2, FileWarning } from "lucide-react"
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/types/order-management"

interface MissingDocument {
  document_type: string
  document_name: string
  description?: string
}

interface AdvanceStatusDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orderId: string
  orderNumber: string
  currentStatus: OrderStatus
  nextStatus: OrderStatus
  missingDocuments?: MissingDocument[]
  onSuccess?: () => void
}

export function AdvanceStatusDialog({
  open,
  onOpenChange,
  orderId,
  orderNumber,
  currentStatus,
  nextStatus,
  missingDocuments = [],
  onSuccess
}: AdvanceStatusDialogProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [forceAdvance, setForceAdvance] = useState(false)
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)

  const hasMissingDocs = missingDocuments.length > 0

  const handleAdvance = async () => {
    if (hasMissingDocs && !forceAdvance) {
      setForceAdvance(true)
      return
    }

    if (forceAdvance && !reason.trim()) {
      setError("强制推进时必须填写原因")
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          new_status: nextStatus,
          force: forceAdvance,
          reason: forceAdvance ? reason : undefined
        })
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || data.message || '推进状态失败')
        return
      }

      // 成功
      onOpenChange(false)
      if (onSuccess) {
        onSuccess()
      } else {
        router.refresh()
      }
    } catch (error) {
      console.error('推进状态失败:', error)
      setError('推进状态失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setForceAdvance(false)
    setReason("")
    setError(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {forceAdvance ? (
              <AlertTriangle className="h-5 w-5 text-orange-500" />
            ) : hasMissingDocs ? (
              <FileWarning className="h-5 w-5 text-yellow-500" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-green-500" />
            )}
            {forceAdvance ? "确认强制推进" : "推进订单状态"}
          </DialogTitle>
          <DialogDescription>
            订单号：{orderNumber}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 状态变更 */}
          <div className="flex items-center gap-3">
            <Badge variant="outline">{ORDER_STATUS_LABELS[currentStatus]}</Badge>
            <span className="text-gray-400">→</span>
            <Badge>{ORDER_STATUS_LABELS[nextStatus]}</Badge>
          </div>

          {/* 文档缺失警告 */}
          {hasMissingDocs && !forceAdvance && (
            <Alert variant="destructive">
              <FileWarning className="h-4 w-4" />
              <AlertDescription>
                <div className="font-semibold mb-2">缺少以下必需文档：</div>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {missingDocuments.map((doc, index) => (
                    <li key={index}>
                      {doc.document_name}
                      {doc.description && (
                        <span className="text-gray-600 ml-1">({doc.description})</span>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="mt-3 text-sm">
                  请先上传必需文档，或点击"强制推进"继续。
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* 强制推进原因输入 */}
          {forceAdvance && (
            <div className="space-y-2">
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  您正在强制推进订单状态，请务必填写原因。此操作将被记录。
                </AlertDescription>
              </Alert>
              
              <div className="space-y-2">
                <Label htmlFor="reason">强制推进原因 *</Label>
                <Textarea
                  id="reason"
                  placeholder="请说明强制推进的原因（如：客户紧急要求、特殊情况等）"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  className={error && !reason.trim() ? "border-red-500" : ""}
                />
                {error && !reason.trim() && (
                  <p className="text-sm text-red-500">{error}</p>
                )}
              </div>
            </div>
          )}

          {/* 正常推进确认 */}
          {!hasMissingDocs && !forceAdvance && (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>
                文档齐全，可以推进到下一阶段。
              </AlertDescription>
            </Alert>
          )}

          {/* 错误提示 */}
          {error && reason.trim() && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={loading}
          >
            取消
          </Button>
          
          {forceAdvance ? (
            <Button
              variant="destructive"
              onClick={handleAdvance}
              disabled={loading}
            >
              {loading ? "推进中..." : "确认强制推进"}
            </Button>
          ) : hasMissingDocs ? (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  onOpenChange(false)
                  // TODO: 跳转到文档管理 Tab
                }}
                disabled={loading}
              >
                去上传文档
              </Button>
              <Button
                variant="outline"
                onClick={() => setForceAdvance(true)}
                disabled={loading}
              >
                强制推进
              </Button>
            </>
          ) : (
            <Button
              onClick={handleAdvance}
              disabled={loading}
            >
              {loading ? "推进中..." : "确认推进"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
