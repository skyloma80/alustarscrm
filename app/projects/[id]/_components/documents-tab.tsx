"use client"

import { useMemo, useState, useRef, type KeyboardEvent, useCallback, type ChangeEvent } from "react"
import { UploadCloud, Download, FileText, Loader2, Trash2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { FileIcon, Trash2Icon, UploadIcon, DownloadIcon } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { sanitizeFileName } from "@/lib/supabase/storage"
import { useToast } from "@/components/ui/use-toast"
import { formatDate as formatDateUtil } from "@/lib/utils/date"
import { cn } from "@/lib/utils"

export type ProjectDocument = {
  id: string
  name: string
  size: string
  uploadedAt: string
  downloadUrl?: string
}

type DocumentsTabProps = {
  projectId: string
  documents?: ProjectDocument[]
}

export default function DocumentsTab({ projectId, documents: initialDocuments = [] }: DocumentsTabProps) {
  const [documents, setDocuments] = useState(initialDocuments)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 })
  const [deleting, setDeleting] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const { toast } = useToast()

  const sortedDocuments = useMemo(
    () =>
      [...documents].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()),
    [documents],
  )

  const isClickable = !uploading

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isClickable) return
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      fileInputRef.current?.click()
    }
  }

  const formatDate = (value: string) => formatDateUtil(value)

  const handleOpenFileDialog = useCallback(() => {
    if (uploading) return
    fileInputRef.current?.click()
  }, [uploading])

  const uploadFile = useCallback(
    async (file: File): Promise<boolean> => {
      // 允许的文件扩展名白名单
      const allowedExtensions = [
        // 文档
        'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv',
        // 图片
        'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg', 'tiff',
        // CAD/3D
        'dwg', 'stp', 'step',
        // 压缩包
        'zip', 'rar', '7z'
      ];

      // 检查文件扩展名
      const fileExt = file.name.split('.').pop()?.toLowerCase();
      if (!fileExt || !allowedExtensions.includes(fileExt)) {
        toast({
          title: "文件被拒绝",
          description: `不支持的文件类型: ${file.name}`,
          variant: "destructive",
        });
        return false;
      }

      const supabase = createClient()

      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()
        if (userError || !user) {
          throw new Error("Unable to verify current user.")
        }

        const sanitizedName = sanitizeFileName(file.name)
        const filePath = `projects/${projectId}/${Date.now()}-${sanitizedName}`
        const { error: storageError } = await supabase.storage
          .from("documents")
          .upload(filePath, file, { cacheControl: "3600", upsert: false })

        if (storageError) {
          throw storageError
        }

        const { data: inserted, error: insertError } = await supabase
          .from("files")
          .insert({
            name: file.name,
            path: filePath,
            size: file.size,
            type: file.type,
            scope: "project",
            ref_id: projectId,
            uploaded_by: user.id,
          })
          .select("id,name,path,size,created_at")
          .single()

        if (insertError || !inserted) {
          throw insertError || new Error("Failed to record document metadata.")
        }

        // Generate a signed URL for the private document (valid for 1 hour)
        const { data: signedUrlData, error: urlError } = await supabase.storage
          .from("documents")
          .createSignedUrl(filePath, 3600)

        if (urlError) {
          console.warn("Failed to generate signed URL:", urlError)
        }

        const newDocument: ProjectDocument = {
          id: inserted.id,
          name: inserted.name,
          size: formatFileSize(inserted.size),
          uploadedAt: inserted.created_at,
          downloadUrl: signedUrlData?.signedUrl || undefined,
        }

        setDocuments((prev) => [newDocument, ...prev])
        return true
      } catch (error) {
        console.error("Failed to upload project document:", error)
        toast({
          title: "上传失败",
          description: `${file.name}: ${error instanceof Error ? error.message : "请重试"}`,
          variant: "destructive",
        })
        return false
      }
    },
    [projectId, toast],
  )

  const handleFileSelected = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      if (uploading) return
      const files = event.target.files
      if (!files || files.length === 0) return
      
      setUploading(true)
      setUploadProgress({ current: 0, total: files.length })
      
      // 上传所有选中的文件
      for (let i = 0; i < files.length; i++) {
        setUploadProgress({ current: i + 1, total: files.length })
        await uploadFile(files[i])
      }
      
      setUploading(false)
      setUploadProgress({ current: 0, total: 0 })
      event.target.value = ""
      
      toast({
        title: "上传完成",
        description: `成功上传 ${files.length} 个文件`,
      })
    },
    [uploadFile, uploading, toast],
  )

  const handleDragEnter = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    if (!uploading && event.dataTransfer.types.includes("Files")) {
      setIsDragging(true)
    }
  }, [uploading])

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    if (!uploading && event.dataTransfer.types.includes("Files")) {
      event.dataTransfer.dropEffect = "copy"
    }
  }, [uploading])

  const handleDragLeave = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    // 检查是否真的离开了卡片区域（而不是进入子元素）
    const relatedTarget = event.relatedTarget as Node | null
    if (!event.currentTarget.contains(relatedTarget)) {
      setIsDragging(false)
    }
  }, [])

  const handleDrop = useCallback(
    async (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      event.stopPropagation()
      setIsDragging(false)

      if (uploading) return

      const files = Array.from(event.dataTransfer.files)
      if (files.length === 0) return

      setUploading(true)
      setUploadProgress({ current: 0, total: files.length })
      
      // 上传所有拖拽的文件
      let successCount = 0
      for (let i = 0; i < files.length; i++) {
        setUploadProgress({ current: i + 1, total: files.length })
        const result = await uploadFile(files[i])
        if (result) successCount++
      }
      
      setUploading(false)
      setUploadProgress({ current: 0, total: 0 })
      
      toast({
        title: "上传完成",
        description: `成功上传 ${successCount}/${files.length} 个文件`,
      })
    },
    [uploadFile, uploading, toast],
  )

  const handleDelete = useCallback(
    async (documentId: string, documentName: string) => {
      if (!confirm(`确定要删除文档 "${documentName}" 吗？此操作无法撤销。`)) {
        return
      }

      setDeleting(documentId)
      const supabase = createClient()

      try {
        // 获取文档信息
        const { data: fileData, error: fetchError } = await supabase
          .from("files")
          .select("path")
          .eq("id", documentId)
          .single()

        if (fetchError || !fileData) {
          throw new Error("Failed to fetch file information")
        }

        // 从存储桶删除文件
        const { error: storageError } = await supabase.storage
          .from("documents")
          .remove([fileData.path])

        if (storageError) {
          throw storageError
        }

        // 从数据库删除记录
        const { error: dbError } = await supabase
          .from("files")
          .delete()
          .eq("id", documentId)

        if (dbError) {
          throw dbError
        }

        // 更新本地状态
        setDocuments((prev) => prev.filter((doc) => doc.id !== documentId))

        toast({
          title: "删除成功",
          description: `文档 "${documentName}" 已删除`,
        })
      } catch (error) {
        console.error("Failed to delete document:", error)
        toast({
          title: "删除失败",
          description: error instanceof Error ? error.message : "请重试",
          variant: "destructive",
        })
      } finally {
        setDeleting(null)
      }
    },
    [toast],
  )

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileSelected}
        // Accept attribute is optional - server-side validation is the source of truth
        // If you want to restrict file types, uncomment and modify the accept attribute
        // accept=".pdf,.doc,.docx,.xls,.xlsx,.pptx,.zip,.rar,.7z,.jpg,.jpeg,.png,.gif,.txt,.csv"
        disabled={uploading}
      />
      <Card
        className={cn(
          "border-2 border-dashed transition-colors",
          isClickable
            ? "cursor-pointer hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring"
            : "cursor-not-allowed opacity-80",
          isDragging && "border-primary bg-primary/5",
        )}
        role={isClickable ? "button" : undefined}
        tabIndex={isClickable ? 0 : undefined}
        aria-busy={uploading}
        onClick={isClickable ? handleOpenFileDialog : undefined}
        onKeyDown={isClickable ? handleKeyDown : undefined}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <UploadCloud className="h-6 w-6" />}
          </div>
          <div className="space-y-1">
            {uploading && uploadProgress.total > 0 ? (
              <>
                <p className="text-sm font-semibold text-foreground">
                  正在上传文件... ({uploadProgress.current}/{uploadProgress.total})
                </p>
                <p className="text-sm text-muted-foreground">
                  请稍候，正在处理您的文件
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-foreground">
                  拖拽文件到此处 或{" "}
                  <Button
                    type="button"
                    variant="link"
                    className="px-0 text-sm font-semibold"
                    onClick={(event) => {
                      event.stopPropagation()
                      handleOpenFileDialog()
                    }}
                    disabled={uploading}
                  >
                    点击上传
                  </Button>
                </p>
                <p className="text-sm text-muted-foreground">
                  支持格式：文档、图片、压缩包等 | 支持多文件同时上传
                </p>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-lg">Project Files</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {sortedDocuments.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <FileText className="h-10 w-10 text-muted-foreground/60" />
              <span>No documents uploaded yet.</span>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-1/2">File Name</TableHead>
                  <TableHead>File Size</TableHead>
                  <TableHead>Date Uploaded</TableHead>
                  <TableHead className="w-32 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedDocuments.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell className="font-medium text-foreground">{doc.name}</TableCell>
                    <TableCell className="text-muted-foreground">{doc.size}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(doc.uploadedAt)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={async () => {
                            if (!doc.downloadUrl) {
                              // Generate a new signed URL if the old one expired
                              const supabase = createClient()
                              const { data: fileRow } = await supabase
                                .from("files")
                                .select("path")
                                .eq("id", doc.id)
                                .single()
                              
                              if (fileRow) {
                                const { data: signedUrlData } = await supabase.storage
                                  .from("documents")
                                  .createSignedUrl(fileRow.path, 3600)
                                
                                if (signedUrlData?.signedUrl) {
                                  window.open(signedUrlData.signedUrl, "_blank")
                                }
                              }
                            } else {
                              window.open(doc.downloadUrl, "_blank")
                            }
                          }}
                          aria-label={`Download ${doc.name}`}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDelete(doc.id, doc.name)}
                          disabled={deleting === doc.id}
                          aria-label={`Delete ${doc.name}`}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          {deleting === doc.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function formatFileSize(bytes: number): string {
  if (!bytes || bytes < 0) return "0 B"
  const units = ["B", "KB", "MB", "GB", "TB"]
  const base = Math.log(bytes) / Math.log(1024)
  const index = Math.floor(base)
  const value = bytes / Math.pow(1024, index)
  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`
}



