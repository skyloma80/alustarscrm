'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { File, Search, Folder, FileText, Image, Package } from 'lucide-react'
import { parseFilePath } from '@/lib/utils/file-paths'

interface FileItem {
  id: string
  name: string
  path: string
  size: number
  type: string
  scope: string
  document_type: string
  created_at: string
}

interface FilePickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (files: FileItem[]) => void
  projectId?: string
  multiple?: boolean
  title?: string
  description?: string
}

export function FilePickerDialog({
  open,
  onOpenChange,
  onSelect,
  projectId,
  multiple = true,
  title = '从网盘选择文件',
  description = '选择已上传到网盘的文件',
}: FilePickerDialogProps) {
  const [files, setFiles] = useState<FileItem[]>([])
  const [filteredFiles, setFilteredFiles] = useState<FileItem[]>([])
  const [selectedFileIds, setSelectedFileIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [scopeFilter, setScopeFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')

  // 加载文件
  useEffect(() => {
    if (open) {
      loadFiles()
    }
  }, [open, projectId])

  // 过滤文件
  useEffect(() => {
    let filtered = files

    // 搜索过滤
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (file) =>
          file.name.toLowerCase().includes(query) ||
          file.path.toLowerCase().includes(query)
      )
    }

    // 范围过滤
    if (scopeFilter !== 'all') {
      filtered = filtered.filter((file) => file.scope === scopeFilter)
    }

    // 类型过滤
    if (typeFilter !== 'all') {
      filtered = filtered.filter((file) => file.document_type === typeFilter)
    }

    setFilteredFiles(filtered)
  }, [files, searchQuery, scopeFilter, typeFilter])

  const loadFiles = async () => {
    setLoading(true)
    const supabase = createClient()

    try {
      let query = supabase
        .from('files')
        .select('*')
        .order('created_at', { ascending: false })

      // 如果指定了项目，优先显示该项目的文件
      if (projectId) {
        query = query.eq('ref_id', projectId)
      }

      const { data, error } = await query

      if (error) throw error

      setFiles(data || [])
    } catch (error) {
      console.error('Failed to load files:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleFileSelection = (fileId: string) => {
    const newSelection = new Set(selectedFileIds)
    
    if (multiple) {
      if (newSelection.has(fileId)) {
        newSelection.delete(fileId)
      } else {
        newSelection.add(fileId)
      }
    } else {
      // 单选模式
      newSelection.clear()
      newSelection.add(fileId)
    }
    
    setSelectedFileIds(newSelection)
  }

  const handleConfirm = () => {
    const selectedFiles = files.filter((file) => selectedFileIds.has(file.id))
    onSelect(selectedFiles)
    onOpenChange(false)
    setSelectedFileIds(new Set())
  }

  const handleCancel = () => {
    onOpenChange(false)
    setSelectedFileIds(new Set())
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const getFileIcon = (file: FileItem) => {
    if (file.type.startsWith('image/')) {
      return <Image className="h-4 w-4 text-blue-500" />
    }
    if (file.type === 'application/pdf') {
      return <FileText className="h-4 w-4 text-red-500" />
    }
    if (file.type.includes('zip') || file.type.includes('rar')) {
      return <Package className="h-4 w-4 text-amber-500" />
    }
    return <File className="h-4 w-4 text-gray-500" />
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {/* 过滤器 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 搜索 */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="搜索文件..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* 范围过滤 */}
          <Select value={scopeFilter} onValueChange={setScopeFilter}>
            <SelectTrigger>
              <SelectValue placeholder="所有范围" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">所有范围</SelectItem>
              <SelectItem value="project">项目</SelectItem>
              <SelectItem value="product">产品</SelectItem>
              <SelectItem value="rfq">RFQ</SelectItem>
              <SelectItem value="order">订单</SelectItem>
              <SelectItem value="quotation">报价</SelectItem>
              <SelectItem value="customer">客户</SelectItem>
            </SelectContent>
          </Select>

          {/* 文档类型过滤 */}
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger>
              <SelectValue placeholder="所有类型" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">所有类型</SelectItem>
              <SelectItem value="specification">规格书</SelectItem>
              <SelectItem value="quotation">报价单</SelectItem>
              <SelectItem value="pi">形式发票</SelectItem>
              <SelectItem value="po">采购订单</SelectItem>
              <SelectItem value="contract">合同</SelectItem>
              <SelectItem value="drawing">图纸</SelectItem>
              <SelectItem value="photo">照片</SelectItem>
              <SelectItem value="general">通用</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* 文件列表 */}
        <ScrollArea className="flex-1 border rounded-md">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-muted-foreground">加载中...</div>
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <Folder className="h-12 w-12 mb-2 opacity-50" />
              <p>没有找到文件</p>
              <p className="text-sm">请先在网盘中上传文件</p>
            </div>
          ) : (
            <div className="p-4 space-y-2">
              {filteredFiles.map((file) => {
                const isSelected = selectedFileIds.has(file.id)
                const pathInfo = parseFilePath(file.path)

                return (
                  <div
                    key={file.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-accent transition-colors ${
                      isSelected ? 'border-primary bg-accent' : ''
                    }`}
                    onClick={() => toggleFileSelection(file.id)}
                  >
                    {/* 复选框 */}
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleFileSelection(file.id)}
                      onClick={(e) => e.stopPropagation()}
                    />

                    {/* 文件图标 */}
                    {getFileIcon(file)}

                    {/* 文件信息 */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate">{file.name}</p>
                        <Badge variant="outline" className="text-xs">
                          {file.document_type}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                        <span className="truncate">
                          <Folder className="inline h-3 w-3 mr-1" />
                          {pathInfo.customerName || 'Unknown'} / {pathInfo.projectName || 'Unknown'}
                        </span>
                        <span>•</span>
                        <span>{formatFileSize(file.size)}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </ScrollArea>

        {/* 已选择提示 */}
        {selectedFileIds.size > 0 && (
          <div className="text-sm text-muted-foreground">
            已选择 {selectedFileIds.size} 个文件
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>
            取消
          </Button>
          <Button onClick={handleConfirm} disabled={selectedFileIds.size === 0}>
            确认选择 ({selectedFileIds.size})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
