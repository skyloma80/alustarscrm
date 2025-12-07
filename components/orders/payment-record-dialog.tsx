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
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Upload, FileText, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface PaymentRecordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orderId: string
  orderNumber: string
  orderCurrency: string
  onSuccess?: () => void
}

export function PaymentRecordDialog({
  open,
  onOpenChange,
  orderId,
  orderNumber,
  orderCurrency,
  onSuccess
}: PaymentRecordDialogProps) {
  const router = useRouter()
  const { toast } = useToast()
  
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])
  const [uploadedFileIds, setUploadedFileIds] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  
  const [formData, setFormData] = useState({
    payment_type: 'deposit',
    amount: '',
    currency: orderCurrency || 'USD',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'T/T',
    bank_reference: '',
    receiving_bank: '',
    notes: '',
    receipt_files: [] as string[]
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      let fileIds: string[] = []

      // 如果有文件，先上传
      if (uploadedFiles.length > 0) {
        setUploading(true)
        const uploadFormData = new FormData()
        uploadedFiles.forEach(file => {
          uploadFormData.append('files', file)
        })
        // 传递付款类型，以便API设置正确的document_type
        uploadFormData.append('payment_type', formData.payment_type)

        const uploadResponse = await fetch(`/api/orders/${orderId}/receipts/upload`, {
          method: 'POST',
          body: uploadFormData,
        })

        if (!uploadResponse.ok) {
          throw new Error('文件上传失败')
        }

        const uploadData = await uploadResponse.json()
        fileIds = uploadData.file_ids || []
        
        console.log('✅ 文件上传成功:', fileIds)
      }

      // 保存收款记录（包含文件 ID）
      const response = await fetch(`/api/orders/${orderId}/payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          receipt_files: fileIds  // 保存文件 ID 而不是 base64
        }),
      })

      if (!response.ok) {
        throw new Error('记录收款失败')
      }

      toast({
        title: "记录成功",
        description: `收款记录已添加${fileIds.length > 0 ? `，已上传 ${fileIds.length} 个凭证` : ''}`
      })

      onSuccess?.()
      handleCancel()
    } catch (error: any) {
      console.error('记录收款失败:', error)
      setError(error.message || '记录收款失败，请重试')
    } finally {
      setLoading(false)
      setUploading(false)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setError(null)

    // 验证文件
    const validFiles: File[] = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      
      // 验证文件大小（最大 10MB）
      if (file.size > 10 * 1024 * 1024) {
        setError(`文件 ${file.name} 超过 10MB`)
        continue
      }

      // 验证文件类型
      const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf']
      if (!allowedTypes.includes(file.type)) {
        setError(`文件 ${file.name} 格式不支持，请上传 JPG、PNG 或 PDF`)
        continue
      }

      validFiles.push(file)
    }

    if (validFiles.length > 0) {
      // 临时保存文件对象，在保存时再上传
      const updatedFiles = [...uploadedFiles, ...validFiles]
      setUploadedFiles(updatedFiles)
      
      toast({
        title: "文件已选择",
        description: `已选择 ${validFiles.length} 个文件，保存时将上传`
      })
    }
  }

  const handleRemoveFile = (index: number) => {
    const newFiles = uploadedFiles.filter((_, i) => i !== index)
    setUploadedFiles(newFiles)
  }

  const handleCancel = () => {
    setFormData({
      payment_type: 'deposit',
      amount: '',
      currency: orderCurrency || 'USD',
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: 'T/T',
      bank_reference: '',
      receiving_bank: '',
      notes: '',
      receipt_files: []
    })
    setUploadedFiles([])
    setError(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>记录收款</DialogTitle>
          <DialogDescription>
            订单号：{orderNumber}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* 收款类型 */}
            <div className="space-y-2">
              <Label htmlFor="payment_type">收款类型 *</Label>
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

            {/* 收款金额 */}
            <div className="space-y-2">
              <Label htmlFor="amount">收款金额 *</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* 币种 */}
            <div className="space-y-2">
              <Label htmlFor="currency">币种 *</Label>
              <Select
                value={formData.currency}
                onValueChange={(value) => setFormData({ ...formData, currency: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="CNY">CNY</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                  <SelectItem value="GBP">GBP</SelectItem>
                  <SelectItem value="JPY">JPY</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 收款日期 */}
            <div className="space-y-2">
              <Label htmlFor="payment_date">收款日期 *</Label>
              <Input
                id="payment_date"
                type="date"
                value={formData.payment_date}
                onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                required
              />
            </div>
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
                <SelectItem value="T/T">T/T (电汇)</SelectItem>
                <SelectItem value="L/C">L/C (信用证)</SelectItem>
                <SelectItem value="PayPal">PayPal</SelectItem>
                <SelectItem value="Western Union">Western Union</SelectItem>
                <SelectItem value="LianLian">LianLian (连连支付)</SelectItem>
                <SelectItem value="Payoneer">Payoneer (派安盈)</SelectItem>
                <SelectItem value="PingPong">PingPong (乒乓金融)</SelectItem>
                <SelectItem value="Cash">现金</SelectItem>
                <SelectItem value="Other">其他</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 银行流水号 */}
          <div className="space-y-2">
            <Label htmlFor="bank_reference">银行流水号</Label>
            <Input
              id="bank_reference"
              placeholder="例如：TRN20250104123456"
              value={formData.bank_reference}
              onChange={(e) => setFormData({ ...formData, bank_reference: e.target.value })}
            />
          </div>

          {/* 收款银行 */}
          <div className="space-y-2">
            <Label htmlFor="receiving_bank">收款银行</Label>
            <Input
              id="receiving_bank"
              placeholder="例如：中国银行深圳分行"
              value={formData.receiving_bank}
              onChange={(e) => setFormData({ ...formData, receiving_bank: e.target.value })}
            />
          </div>

          {/* 备注 */}
          <div className="space-y-2">
            <Label htmlFor="notes">备注</Label>
            <Textarea
              id="notes"
              placeholder="输入备注信息..."
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>

          {/* 上传收款凭证 */}
          <div className="space-y-2">
            <Label htmlFor="receipt_files">收款凭证</Label>
            <div className="border-2 border-dashed rounded-lg p-4">
              <input
                id="receipt_files"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/jpg,application/pdf"
                onChange={handleFileUpload}
                disabled={uploading}
                className="hidden"
              />
              <label
                htmlFor="receipt_files"
                className="flex flex-col items-center justify-center cursor-pointer"
              >
                <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground mb-1">
                  {uploading ? "上传中..." : "点击上传收款凭证"}
                </p>
                <p className="text-xs text-muted-foreground">
                  支持 JPG、PNG、PDF，最大 5MB
                </p>
              </label>
            </div>
            
            {/* 已选择文件列表 */}
            {uploadedFiles.length > 0 && (
              <div className="space-y-2">
                <Label>已选择凭证（{uploadedFiles.length}）</Label>
                <div className="space-y-2">
                  {uploadedFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 border rounded">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">{file.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {(file.size / 1024).toFixed(2)} KB
                          </span>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveFile(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={loading}
            >
              取消
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "提交中..." : "提交"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
