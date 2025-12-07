"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Upload, FileText, Trash2, AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface DocumentUploadDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orderId: string
  documentType: string
  documentName: string
  onSuccess?: () => void
}

export function DocumentUploadDialog({
  open,
  onOpenChange,
  orderId,
  documentType,
  documentName,
  onSuccess
}: DocumentUploadDialogProps) {
  const { toast } = useToast()
  
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setError(null)

    // 验证文件
    const validFiles: File[] = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      
      // 检查文件大小（50MB）
      if (file.size > 50 * 1024 * 1024) {
        setError(`文件 ${file.name} 超过 50MB`)
        continue
      }

      validFiles.push(file)
    }

    if (validFiles.length > 0) {
      setUploadedFiles(prev => [...prev, ...validFiles])
    }
  }

  const handleRemoveFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    if (uploadedFiles.length === 0) {
      setError('请先选择文件')
      return
    }

    setLoading(true)
    setError(null)

    try {
      setUploading(true)
      const uploadFormData = new FormData()
      uploadedFiles.forEach(file => {
        uploadFormData.append('files', file)
      })
      uploadFormData.append('document_type', documentType)

      const uploadResponse = await fetch(`/api/orders/${orderId}/documents/upload`, {
        method: 'POST',
        body: uploadFormData,
      })

      if (!uploadResponse.ok) {
        throw new Error('文件上传失败')
      }

      const uploadData = await uploadResponse.json()
      console.log('✅ 文件上传成功:', uploadData)

      toast({
        title: "上传成功",
        description: `已上传 ${uploadedFiles.length} 个文件到 ${documentName}`
      })

      onSuccess?.()
      handleCancel()
    } catch (error: any) {
      console.error('上传文档失败:', error)
      setError(error.message || '上传文档失败，请重试')
    } finally {
      setLoading(false)
      setUploading(false)
    }
  }

  const handleCancel = () => {
    setUploadedFiles([])
    setError(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>上传文档 - {documentName}</DialogTitle>
          <DialogDescription>
            支持 PDF、图片、Word、Excel 等格式，单个文件最大 50MB
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* 文件上传区域 */}
          <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary transition-colors">
            <input
              type="file"
              id="file-upload"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx,.txt"
              onChange={handleFileUpload}
              className="hidden"
              disabled={loading}
            />
            <label
              htmlFor="file-upload"
              className="cursor-pointer flex flex-col items-center gap-2"
            >
              <Upload className="h-8 w-8 text-muted-foreground" />
              <div className="text-sm">
                <span className="text-primary font-medium">点击选择文件</span>
                <span className="text-muted-foreground"> 或拖拽到此处</span>
              </div>
              <p className="text-xs text-muted-foreground">
                支持多个文件同时上传
              </p>
            </label>
          </div>

          {/* 已选择的文件列表 */}
          {uploadedFiles.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">已选择 {uploadedFiles.length} 个文件：</p>
              {uploadedFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 border rounded-lg bg-gray-50"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveFile(index)}
                    disabled={loading}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={loading}
          >
            取消
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={loading || uploadedFiles.length === 0}
          >
            {uploading ? '上传中...' : `上传 ${uploadedFiles.length} 个文件`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
