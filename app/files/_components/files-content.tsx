"use client"

import { useState, useCallback } from "react"
import FileManager, { type FileItem } from "@/components/files/file-manager"
import { createClient } from "@/lib/supabase/client"
import { sanitizeFileName } from "@/lib/supabase/storage"
import { useToast } from "@/components/ui/use-toast"
import { Button } from "@/components/ui/button"
import { Upload, Plus } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type FilesContentProps = {
  files: FileItem[]
}

export function FilesContent({ files: initialFiles }: FilesContentProps) {
  const [files, setFiles] = useState<FileItem[]>(initialFiles)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadScope, setUploadScope] = useState("general")
  const [uploadDocType, setUploadDocType] = useState("general")
  const [uploadTags, setUploadTags] = useState("")
  const { toast } = useToast()

  const handleDownload = useCallback(async (file: FileItem) => {
    try {
      // 使用永久API（需要登录，无token过期）
      const downloadUrl = `/api/files/${file.id}/download`
      window.location.href = downloadUrl
    } catch (error) {
      console.error("Download failed:", error)
      toast({
        title: "下载失败",
        description: error instanceof Error ? error.message : "请重试",
        variant: "destructive",
      })
    }
  }, [toast])

  const handlePreview = useCallback((file: FileItem) => {
    // 使用永久API预览（需要登录，无token过期）
    const previewUrl = `/api/files/${file.id}/view`
    window.open(previewUrl, "_blank")
  }, [])

  const handleDelete = useCallback(
    async (file: FileItem) => {
      if (!confirm(`确定要删除 "${file.name}" 吗？此操作无法撤销。`)) {
        return
      }

      const supabase = createClient()

      try {
        // 删除存储文件
        const { error: storageError } = await supabase.storage
          .from("documents")
          .remove([file.path])

        if (storageError) throw storageError

        // 删除数据库记录
        const { error: dbError } = await supabase
          .from("files")
          .delete()
          .eq("id", file.id)

        if (dbError) throw dbError

        // 更新本地状态
        setFiles((prev) => prev.filter((f) => f.id !== file.id))

        toast({
          title: "删除成功",
          description: `文件 "${file.name}" 已删除`,
        })
      } catch (error) {
        console.error("Delete failed:", error)
        toast({
          title: "删除失败",
          description: error instanceof Error ? error.message : "请重试",
          variant: "destructive",
        })
      }
    },
    [toast]
  )

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setSelectedFile(file)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) {
      toast({
        title: "请选择文件",
        variant: "destructive",
      })
      return
    }

    setUploading(true)
    const supabase = createClient()

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        throw new Error("用户未登录")
      }

      // 上传到存储
      const sanitizedName = sanitizeFileName(selectedFile.name)
      const filePath = `${uploadScope}/general/${Date.now()}-${sanitizedName}`

      const { error: storageError } = await supabase.storage
        .from("documents")
        .upload(filePath, selectedFile)

      if (storageError) throw storageError

      // 解析标签
      const tags = uploadTags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)

      // 记录到数据库
      const { data: newFile, error: dbError } = await supabase
        .from("files")
        .insert({
          name: selectedFile.name,
          path: filePath,
          size: selectedFile.size,
          type: selectedFile.type,
          scope: uploadScope,
          document_type: uploadDocType,
          tags,
          uploaded_by: user.id,
        })
        .select()
        .single()

      if (dbError) throw dbError

      // 添加到文件列表
      const newFileItem: FileItem = {
        id: newFile.id,
        name: newFile.name,
        path: newFile.path,
        size: newFile.size,
        type: newFile.type,
        tags: newFile.tags || [],
        scope: newFile.scope,
        ref_id: newFile.ref_id,
        document_type: newFile.document_type,
        uploadedAt: newFile.created_at,
        uploadedBy: newFile.uploaded_by,
      }

      setFiles((prev) => [newFileItem, ...prev])

      toast({
        title: "上传成功",
        description: `文件 "${selectedFile.name}" 已上传`,
      })

      // 重置表单
      setSelectedFile(null)
      setUploadScope("general")
      setUploadDocType("general")
      setUploadTags("")
      setUploadDialogOpen(false)
    } catch (error) {
      console.error("Upload failed:", error)
      toast({
        title: "上传失败",
        description: error instanceof Error ? error.message : "请重试",
        variant: "destructive",
      })
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* 上传按钮 */}
      <div className="flex justify-end">
        <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Upload className="mr-2 h-4 w-4" />
              上传文件
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>上传文件</DialogTitle>
              <DialogDescription>
                选择文件并设置分类信息
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="file">文件</Label>
                <Input
                  id="file"
                  type="file"
                  onChange={handleFileSelect}
                  disabled={uploading}
                />
                {selectedFile && (
                  <p className="text-sm text-muted-foreground">
                    已选择: {selectedFile.name}
                  </p>
                )}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="scope">范围</Label>
                <Select value={uploadScope} onValueChange={setUploadScope}>
                  <SelectTrigger id="scope">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">通用</SelectItem>
                    <SelectItem value="project">项目</SelectItem>
                    <SelectItem value="customer">客户</SelectItem>
                    <SelectItem value="supplier">供应商</SelectItem>
                    <SelectItem value="product">产品</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="doctype">文档类型</Label>
                <Select value={uploadDocType} onValueChange={setUploadDocType}>
                  <SelectTrigger id="doctype">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">通用</SelectItem>
                    <SelectItem value="specification">规格书</SelectItem>
                    <SelectItem value="quotation">报价单</SelectItem>
                    <SelectItem value="contract">合同</SelectItem>
                    <SelectItem value="invoice">发票</SelectItem>
                    <SelectItem value="certificate">证书</SelectItem>
                    <SelectItem value="drawing">图纸</SelectItem>
                    <SelectItem value="photo">照片</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="tags">标签（用逗号分隔）</Label>
                <Input
                  id="tags"
                  placeholder="例如: urgent, 2024Q4, final"
                  value={uploadTags}
                  onChange={(e) => setUploadTags(e.target.value)}
                  disabled={uploading}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setUploadDialogOpen(false)}
                disabled={uploading}
              >
                取消
              </Button>
              <Button onClick={handleUpload} disabled={uploading || !selectedFile}>
                {uploading ? "上传中..." : "上传"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* 文件管理器 */}
      <FileManager
        files={files}
        onDownload={handleDownload}
        onDelete={handleDelete}
        viewMode="list"
      />
    </div>
  )
}
