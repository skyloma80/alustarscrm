"use client"

import { useState, useMemo, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { 
  Search, 
  Filter, 
  Download, 
  Trash2, 
  FileText, 
  Image, 
  Video, 
  File,
  Grid3x3,
  List,
  Calendar,
  Tag as TagIcon
} from "lucide-react"
import { cn } from "@/lib/utils"

// 文件类型定义
export type FileItem = {
  id: string
  name: string
  path: string
  size: number
  type: string
  tags?: string[]
  scope: string
  ref_id?: string
  document_type: string
  uploadedAt: string
  uploadedBy: string
  downloadUrl?: string
}

// 文档类型配置
const DOCUMENT_TYPES = [
  { value: 'all', label: '全部类型', icon: File },
  { value: 'general', label: '通用文档', icon: FileText },
  { value: 'specification', label: '规格书', icon: FileText },
  { value: 'quotation', label: '报价单', icon: FileText },
  { value: 'contract', label: '合同', icon: FileText },
  { value: 'invoice', label: '发票', icon: FileText },
  { value: 'certificate', label: '证书', icon: FileText },
  { value: 'drawing', label: '图纸', icon: Image },
  { value: 'photo', label: '照片', icon: Image },
  { value: 'video', label: '视频', icon: Video },
]

// 范围配置
const SCOPES = [
  { value: 'all', label: '全部范围' },
  { value: 'project', label: '项目文档' },
  { value: 'customer', label: '客户文档' },
  { value: 'supplier', label: '供应商文档' },
  { value: 'product', label: '产品文档' },
  { value: 'rfq', label: 'RFQ文档' },
  { value: 'quotation', label: '报价单' },
  { value: 'purchase_order', label: '采购订单' },
]

type FileManagerProps = {
  files: FileItem[]
  onDownload?: (file: FileItem) => void
  onDelete?: (file: FileItem) => void
  onUpload?: () => void
  viewMode?: 'grid' | 'list'
}

export default function FileManager({ 
  files, 
  onDownload, 
  onDelete,
  onUpload,
  viewMode: initialViewMode = 'list' 
}: FileManagerProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedScope, setSelectedScope] = useState("all")
  const [selectedDocType, setSelectedDocType] = useState("all")
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(initialViewMode)
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'size'>('date')

  // 提取所有标签
  const allTags = useMemo(() => {
    const tagSet = new Set<string>()
    files.forEach(file => {
      file.tags?.forEach(tag => tagSet.add(tag))
    })
    return Array.from(tagSet)
  }, [files])

  // 过滤和排序文件
  const filteredFiles = useMemo(() => {
    let result = [...files]

    // 按搜索关键词过滤
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(file =>
        file.name.toLowerCase().includes(query) ||
        file.tags?.some(tag => tag.toLowerCase().includes(query))
      )
    }

    // 按范围过滤
    if (selectedScope !== 'all') {
      result = result.filter(file => file.scope === selectedScope)
    }

    // 按文档类型过滤
    if (selectedDocType !== 'all') {
      result = result.filter(file => file.document_type === selectedDocType)
    }

    // 按标签过滤
    if (selectedTags.length > 0) {
      result = result.filter(file =>
        selectedTags.some(tag => file.tags?.includes(tag))
      )
    }

    // 排序
    result.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name)
        case 'size':
          return b.size - a.size
        case 'date':
        default:
          return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
      }
    })

    return result
  }, [files, searchQuery, selectedScope, selectedDocType, selectedTags, sortBy])

  // 按文档类型分组统计
  const fileStats = useMemo(() => {
    const stats: Record<string, number> = {}
    files.forEach(file => {
      stats[file.document_type] = (stats[file.document_type] || 0) + 1
    })
    return stats
  }, [files])

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
  }

  const formatDate = (dateStr: string): string => {
    return new Date(dateStr).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
  }

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return Image
    if (type.startsWith('video/')) return Video
    return FileText
  }

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    )
  }

  return (
    <div className="space-y-4">
      {/* 搜索和筛选栏 */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4">
            {/* 搜索框 */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="搜索文件名或标签..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="icon"
                onClick={() => setViewMode('list')}
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="icon"
                onClick={() => setViewMode('grid')}
              >
                <Grid3x3 className="h-4 w-4" />
              </Button>
            </div>

            {/* 筛选器 */}
            <div className="flex flex-wrap gap-2">
              <Select value={selectedScope} onValueChange={setSelectedScope}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="选择范围" />
                </SelectTrigger>
                <SelectContent>
                  {SCOPES.map(scope => (
                    <SelectItem key={scope.value} value={scope.value}>
                      {scope.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedDocType} onValueChange={setSelectedDocType}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="文档类型" />
                </SelectTrigger>
                <SelectContent>
                  {DOCUMENT_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="排序" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">按日期</SelectItem>
                  <SelectItem value="name">按名称</SelectItem>
                  <SelectItem value="size">按大小</SelectItem>
                </SelectContent>
              </Select>

              {selectedTags.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedTags([])}
                >
                  清除筛选
                </Button>
              )}
            </div>

            {/* 标签筛选 */}
            {allTags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <TagIcon className="h-4 w-4 mt-1.5 text-muted-foreground" />
                {allTags.map(tag => (
                  <Badge
                    key={tag}
                    variant={selectedTags.includes(tag) ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 统计信息 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{files.length}</div>
            <div className="text-sm text-muted-foreground">总文件数</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{filteredFiles.length}</div>
            <div className="text-sm text-muted-foreground">筛选结果</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {formatFileSize(files.reduce((sum, f) => sum + f.size, 0))}
            </div>
            <div className="text-sm text-muted-foreground">总大小</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{allTags.length}</div>
            <div className="text-sm text-muted-foreground">标签数</div>
          </CardContent>
        </Card>
      </div>

      {/* 文件展示区 - 按标签页分组 */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList>
          <TabsTrigger value="all">
            全部 ({filteredFiles.length})
          </TabsTrigger>
          {DOCUMENT_TYPES.filter(t => t.value !== 'all' && fileStats[t.value]).map(type => (
            <TabsTrigger key={type.value} value={type.value}>
              {type.label} ({fileStats[type.value] || 0})
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="all" className="mt-4">
          {viewMode === 'list' ? (
            <FileListView
              files={filteredFiles}
              onDownload={onDownload}
              onDelete={onDelete}
              formatFileSize={formatFileSize}
              formatDate={formatDate}
              getFileIcon={getFileIcon}
            />
          ) : (
            <FileGridView
              files={filteredFiles}
              onDownload={onDownload}
              onDelete={onDelete}
              formatFileSize={formatFileSize}
              getFileIcon={getFileIcon}
            />
          )}
        </TabsContent>

        {DOCUMENT_TYPES.filter(t => t.value !== 'all' && fileStats[t.value]).map(type => (
          <TabsContent key={type.value} value={type.value} className="mt-4">
            {viewMode === 'list' ? (
              <FileListView
                files={filteredFiles.filter(f => f.document_type === type.value)}
                onDownload={onDownload}
                onDelete={onDelete}
                formatFileSize={formatFileSize}
                formatDate={formatDate}
                getFileIcon={getFileIcon}
              />
            ) : (
              <FileGridView
                files={filteredFiles.filter(f => f.document_type === type.value)}
                onDownload={onDownload}
                onDelete={onDelete}
                formatFileSize={formatFileSize}
                getFileIcon={getFileIcon}
              />
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

// 列表视图组件
function FileListView({ 
  files, 
  onDownload, 
  onDelete, 
  formatFileSize, 
  formatDate,
  getFileIcon 
}: any) {
  if (files.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <FileText className="h-12 w-12 text-muted-foreground/60 mb-4" />
          <p className="text-muted-foreground">暂无文件</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12"></TableHead>
              <TableHead>文件名</TableHead>
              <TableHead>类型</TableHead>
              <TableHead>范围</TableHead>
              <TableHead>标签</TableHead>
              <TableHead>大小</TableHead>
              <TableHead>上传时间</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {files.map((file: FileItem) => {
              const Icon = getFileIcon(file.type)
              return (
                <TableRow key={file.id}>
                  <TableCell>
                    <Icon className="h-5 w-5 text-muted-foreground" />
                  </TableCell>
                  <TableCell className="font-medium">{file.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{file.document_type}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{file.scope}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {file.tags?.slice(0, 2).map(tag => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {(file.tags?.length || 0) > 2 && (
                        <Badge variant="outline" className="text-xs">
                          +{(file.tags?.length || 0) - 2}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatFileSize(file.size)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(file.uploadedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {onDownload && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => onDownload(file)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      )}
                      {onDelete && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => onDelete(file)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

// 网格视图组件
function FileGridView({ files, onDownload, onDelete, formatFileSize, getFileIcon }: any) {
  if (files.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <FileText className="h-12 w-12 text-muted-foreground/60 mb-4" />
          <p className="text-muted-foreground">暂无文件</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
      {files.map((file: FileItem) => {
        const Icon = getFileIcon(file.type)
        return (
          <Card key={file.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex flex-col items-center gap-2">
                <div className="w-16 h-16 rounded-lg bg-secondary flex items-center justify-center">
                  <Icon className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="w-full text-center">
                  <p className="text-sm font-medium truncate" title={file.name}>
                    {file.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(file.size)}
                  </p>
                </div>
                {file.tags && file.tags.length > 0 && (
                  <div className="flex gap-1 flex-wrap justify-center">
                    {file.tags.slice(0, 2).map(tag => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
                <div className="flex gap-1 w-full">
                  {onDownload && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => onDownload(file)}
                    >
                      <Download className="h-3 w-3" />
                    </Button>
                  )}
                  {onDelete && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-destructive"
                      onClick={() => onDelete(file)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
