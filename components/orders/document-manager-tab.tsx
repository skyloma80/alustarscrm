"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
// import FileManager from "@/components/files/file-manager"
import { 
  CheckCircle2, 
  Circle, 
  AlertCircle, 
  Upload, 
  FileText,
  Download,
  Eye
} from "lucide-react"
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/types/order-management"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"

interface DocumentRequirement {
  id: string
  order_status: OrderStatus
  document_type: string
  document_name: string
  is_required: boolean
  description?: string
  sort_order: number
  uploaded: boolean
  uploaded_count: number
  files: Array<{
    id: string
    file_name: string
    path: string
    file_size?: number
    uploaded_at: string
    created_by?: string
  }>
}

interface StatusCompletion {
  total: number
  required: number
  optional: number
  required_uploaded: number
  required_missing: number
  is_complete: boolean
}

interface DocumentManagerTabProps {
  orderId: string
  orderNumber: string
  currentStatus: OrderStatus
  onDocumentUpload?: () => void
}

export function DocumentManagerTab({ 
  orderId, 
  orderNumber, 
  currentStatus,
  onDocumentUpload 
}: DocumentManagerTabProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [requirementsByStatus, setRequirementsByStatus] = useState<Record<string, DocumentRequirement[]>>({})
  const [statusCompletion, setStatusCompletion] = useState<Record<string, StatusCompletion>>({})
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus>(currentStatus)
  const [showUploadDialog, setShowUploadDialog] = useState(false)
  const [uploadDocType, setUploadDocType] = useState<string>("")

  // 加载文档要求
  useEffect(() => {
    fetchDocumentRequirements()
  }, [orderId])

  const fetchDocumentRequirements = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/orders/${orderId}/documents/requirements`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '获取文档要求失败')
      }

      setRequirementsByStatus(data.requirements_by_status || {})
      setStatusCompletion(data.status_completion || {})
    } catch (error) {
      console.error('获取文档要求失败:', error)
      toast({
        title: "加载失败",
        description: "无法加载文档要求",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  // 处理文档上传成功
  const handleUploadSuccess = () => {
    fetchDocumentRequirements()
    if (onDocumentUpload) {
      onDocumentUpload()
    }
    toast({
      title: "上传成功",
      description: "文档已成功上传"
    })
  }

  // 处理文件预览
  const handlePreview = (file: any) => {
    // TODO: 实现文件预览
    window.open(file.path, '_blank')
  }

  // 处理文件下载
  const handleDownload = (file: any) => {
    window.open(file.path, '_blank')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">加载中...</p>
        </div>
      </div>
    )
  }

  const statuses = Object.keys(requirementsByStatus) as OrderStatus[]

  return (
    <div className="space-y-6">
      {/* 总体进度 */}
      <Card>
        <CardHeader>
          <CardTitle>文档管理</CardTitle>
          <CardDescription>
            管理订单各阶段所需的文档，标记为"必需"的文档在推进到下一阶段前必须上传
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {statuses.map(status => {
              const completion = statusCompletion[status]
              if (!completion) return null

              const isCurrentStatus = status === currentStatus
              const percentage = completion.required > 0 
                ? Math.round((completion.required_uploaded / completion.required) * 100)
                : 100

              return (
                <Card key={status} className={cn(
                  "relative",
                  isCurrentStatus && "border-primary"
                )}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium">
                        {ORDER_STATUS_LABELS[status]}
                      </CardTitle>
                      {isCurrentStatus && (
                        <Badge variant="default" className="text-xs">当前</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">必需文档</span>
                        <span className={cn(
                          "font-semibold",
                          completion.is_complete ? "text-green-600" : "text-orange-600"
                        )}>
                          {completion.required_uploaded}/{completion.required}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={cn(
                            "h-2 rounded-full transition-all",
                            completion.is_complete ? "bg-green-500" : "bg-orange-500"
                          )}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {completion.is_complete ? (
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-orange-500" />
                        )}
                        <span>
                          {completion.is_complete 
                            ? "文档齐全" 
                            : `还需 ${completion.required_missing} 个文档`}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* 按阶段展示文档清单 */}
      <Card>
        <CardHeader>
          <CardTitle>文档清单</CardTitle>
          <CardDescription>
            按订单阶段查看和上传文档
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible defaultValue={currentStatus}>
            {statuses.map(status => {
              const requirements = requirementsByStatus[status] || []
              const completion = statusCompletion[status]

              return (
                <AccordionItem key={status} value={status}>
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex items-center justify-between w-full pr-4">
                      <div className="flex items-center gap-3">
                        {completion?.is_complete ? (
                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                        ) : (
                          <Circle className="h-5 w-5 text-gray-400" />
                        )}
                        <span className="font-semibold">{ORDER_STATUS_LABELS[status]}</span>
                        {status === currentStatus && (
                          <Badge variant="default" className="text-xs">当前阶段</Badge>
                        )}
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {completion?.required_uploaded}/{completion?.required} 必需
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4 pt-4">
                      {requirements.map(req => (
                        <div key={req.id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h4 className="font-medium">{req.document_name}</h4>
                                <Badge variant={req.is_required ? "destructive" : "secondary"}>
                                  {req.is_required ? "必需" : "可选"}
                                </Badge>
                                {req.uploaded && (
                                  <Badge variant="outline" className="text-green-600 border-green-600">
                                    <CheckCircle2 className="h-3 w-3 mr-1" />
                                    已上传 ({req.uploaded_count})
                                  </Badge>
                                )}
                              </div>
                              {req.description && (
                                <p className="text-sm text-muted-foreground mb-3">{req.description}</p>
                              )}
                              
                              {/* 已上传的文件列表 */}
                              {req.files.length > 0 && (
                                <div className="space-y-2 mb-3">
                                  {req.files.map(file => (
                                    <div key={file.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                                      <FileText className="h-4 w-4 text-gray-500" />
                                      <span className="text-sm flex-1">{file.file_name}</span>
                                      <div className="flex items-center gap-1">
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handlePreview(file)}
                                        >
                                          <Eye className="h-4 w-4" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handleDownload(file)}
                                        >
                                          <Download className="h-4 w-4" />
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          
                          {/* 上传按钮 */}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setUploadDocType(req.document_type)
                              setShowUploadDialog(true)
                            }}
                          >
                            <Upload className="h-4 w-4 mr-2" />
                            {req.uploaded ? "继续上传" : "上传文档"}
                          </Button>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              )
            })}
          </Accordion>
        </CardContent>
      </Card>

      {/* 文件上传对话框 - 待实现 */}
      {showUploadDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>上传文档</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                文件上传功能待实现
              </p>
              <Button onClick={() => setShowUploadDialog(false)} className="w-full">
                关闭
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
