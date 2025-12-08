'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { deleteFileWithHierarchy } from '@/lib/supabase/storage'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Upload,
  Download,
  Trash2,
  Search,
  Eye,
  FileText,
  Image as ImageIcon,
  File,
  Folder,
  FolderOpen,
  FileSpreadsheet,
  FileVideo,
  FileAudio,
  FileArchive,
  FileCode,
  Presentation,
} from 'lucide-react'
import { FileTreeNav, type TreeNode } from '@/components/files/file-tree-nav'
import { FileBreadcrumb } from '@/components/files/file-breadcrumb'
import { parseFilePath } from '@/lib/utils/file-paths'
import { uploadFileWithHierarchy } from '@/lib/supabase/storage'
import { Progress } from '@/components/ui/progress'

interface FileItem {
  id: string
  name: string
  path: string
  size: number
  type: string
  scope: string
  document_type: string
  created_at: string
  tags: string[]
}

export function FilesContent() {
  const [files, setFiles] = useState<FileItem[]>([])
  const [filteredFiles, setFilteredFiles] = useState<FileItem[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPath, setSelectedPath] = useState('')
  const [selectedNode, setSelectedNode] = useState<TreeNode | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({})
  const [customerShortNames, setCustomerShortNames] = useState<Record<string, string>>({})
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set())
  const [selectedFileDetails, setSelectedFileDetails] = useState<Map<string, FileItem>>(new Map())
  const [selectionMode, setSelectionMode] = useState(false)
  const [returnUrl, setReturnUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  // 读取 URL 参数检测选择模式和初始路径
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const mode = params.get('mode')
    const returnPath = params.get('return_url')
    const initialPath = params.get('path')
    
    if (mode === 'select') {
      setSelectionMode(true)
      if (returnPath) {
        setReturnUrl(returnPath)
      }
    }
    
    // 如果有初始路径，设置选中路径并加载文件
    if (initialPath) {
      const decodedPath = decodeURIComponent(initialPath)
      console.log('🔗 从 URL 加载路径:', decodedPath)
      setSelectedPath(decodedPath)
      // 延迟加载文件，等待树形导航加载完成
      setTimeout(() => {
        loadFiles(decodedPath, 'folder')
      }, 500)
    }
  }, [])

  // 切换文件选中状态
  const toggleFileSelection = (fileId: string) => {
    setSelectedFiles(prev => {
      const newSet = new Set(prev)
      if (newSet.has(fileId)) {
        newSet.delete(fileId)
        // 同时从详情中移除
        setSelectedFileDetails(prevDetails => {
          const newMap = new Map(prevDetails)
          newMap.delete(fileId)
          return newMap
        })
      } else {
        newSet.add(fileId)
        // 同时保存文件详情
        const file = files.find(f => f.id === fileId)
        if (file) {
          setSelectedFileDetails(prevDetails => {
            const newMap = new Map(prevDetails)
            newMap.set(fileId, file)
            return newMap
          })
        }
      }
      return newSet
    })
  }

  // 确认选择并返回
  const confirmSelection = () => {
    if (selectedFiles.size === 0) {
      toast({
        title: 'No files selected',
        description: 'Please select at least one file',
        variant: 'destructive',
      })
      return
    }
    
    // 从保存的文件详情 Map 中获取所有选中的文件
    const selectedFileData = Array.from(selectedFileDetails.values())
    
    console.log('📋 确认选择:', {
      selectedFilesCount: selectedFiles.size,
      selectedFileData: selectedFileData,
      selectedIds: Array.from(selectedFiles),
      detailsMapSize: selectedFileDetails.size
    })
    
    // 保存到 sessionStorage 供返回页面使用
    sessionStorage.setItem('selected_files', JSON.stringify(selectedFileData))
    
    // 返回到原页面
    if (returnUrl) {
      window.location.href = returnUrl
    } else {
      window.history.back()
    }
  }

  // 加载文件
  const loadFiles = useCallback(async (pathPrefix?: string, nodeType?: string) => {
    // 清理路径：确保与存储路径格式一致（空格→下划线，移除中文和特殊字符）
    const cleanPathForQuery = (path: string): string => {
      return path.split('/').map(part => {
        return part
          .replace(/[/\\?*:|"<>]/g, '-')     // 替换文件系统不允许的字符
          .replace(/\s+/g, '_')               // 空格替换为下划线
          .replace(/[\u4e00-\u9fa5]/g, '')    // 移除中文字符（与上传时保持一致）
          .replace(/[^\w.-]/g, '_')           // 其他非字母数字的字符替换为下划线
          .replace(/_+/g, '_')                // 多个连续下划线合并为一个
          .replace(/^[._-]+|[._-]+$/g, '')    // 移除开头和结尾的特殊字符
          .trim()
      }).join('/')
    }
    
    setLoading(true)
    const supabase = createClient()

    try {
      // 清理路径前缀以匹配存储格式
      const cleanedPathPrefix = pathPrefix ? cleanPathForQuery(pathPrefix) : undefined
      
      console.log('🔍 loadFiles 调用:', {
        原始路径: pathPrefix,
        清理后路径: cleanedPathPrefix,
        nodeType
      })

      let query = supabase
        .from('files')
        .select('*')
        .order('created_at', { ascending: false })

      // 如果指定了路径，按路径过滤
      if (cleanedPathPrefix) {
        query = query.like('path', `${cleanedPathPrefix}%`)
      }

      const { data, error } = await query

      if (error) {
        console.error('❌ 查询文件失败:', {
          error,
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
          pathPrefix: cleanedPathPrefix
        })
        throw error
      }

      // 根据节点类型过滤文件
      let filteredData = data || []
      
      if (cleanedPathPrefix) {
        if (nodeType === 'customer') {
          // 客户节点：只显示直接在客户目录下的文件（不包含项目子目录）
          filteredData = (data || []).filter(file => {
            const pathParts = file.path.split('/')
            const prefixParts = cleanedPathPrefix.split('/')
            // 客户级文件：路径层级应该是客户名/文件名（2层）
            // 项目级文件：路径层级应该是客户名/项目名/...（3层或更多）
            return pathParts.length === prefixParts.length + 1
          })
        } else if (nodeType === 'folder') {
          // 文件夹节点：只显示该文件夹下的直接文件
          filteredData = (data || []).filter(file => {
            const pathParts = file.path.split('/')
            const prefixParts = cleanedPathPrefix.split('/')
            // 文件应该正好在文件夹下一层：prefix/文件名
            // 例如: "客户/项目/rfqs" 应该只匹配 "客户/项目/rfqs/文件.pdf"
            // 不匹配: "客户/项目/rfqs/子文件夹/文件.pdf"
            return pathParts.length === prefixParts.length + 1
          })
          console.log(`📂 文件夹节点过滤: 原始="${pathPrefix}", 清理后="${cleanedPathPrefix}", 找到 ${filteredData.length} 个文件`)
        } else if (nodeType === 'project') {
          // 项目节点：只显示项目根目录下的文件（不包含子文件夹）
          filteredData = (data || []).filter(file => {
            const pathParts = file.path.split('/')
            const prefixParts = cleanedPathPrefix.split('/')
            // 项目级文件：路径层级应该是客户名/项目名/文件名（3层）
            // 不包含：客户名/项目名/rfqs/文件名（4层或更多）
            return pathParts.length === prefixParts.length + 1
          })
        }
      }

      setFiles(filteredData)
      setFilteredFiles(filteredData)
    } catch (error) {
      console.error('Failed to load files:', error)
      toast({
        title: '加载失败',
        description: error instanceof Error ? error.message : '请重试',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  // 初始加载
  useEffect(() => {
    loadFiles()
  }, [loadFiles])

  // 加载客户简称映射
  useEffect(() => {
    const loadCustomerShortNames = async () => {
      const supabase = createClient()
      const { data: customers } = await supabase
        .from('customers')
        .select('name, short_name')
      
      if (customers) {
        const mapping: Record<string, string> = {}
        customers.forEach(customer => {
          if (customer.short_name) {
            mapping[customer.name] = customer.short_name
          }
        })
        setCustomerShortNames(mapping)
      }
    }
    
    loadCustomerShortNames()
  }, [])

  // 将路径中的完整客户名转换为简称显示
  const getDisplayPath = (path: string): string => {
    if (!path) return path
    
    const segments = path.split('/')
    if (segments.length > 0 && customerShortNames[segments[0]]) {
      segments[0] = customerShortNames[segments[0]]
    }
    
    return segments.join(' > ')
  }

  // 搜索过滤
  useEffect(() => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      const filtered = files.filter(
        (file) =>
          file.name.toLowerCase().includes(query) ||
          file.path.toLowerCase().includes(query) ||
          file.tags.some((tag) => tag.toLowerCase().includes(query))
      )
      setFilteredFiles(filtered)
    } else {
      setFilteredFiles(files)
    }
  }, [searchQuery, files])

  // 选择路径
  const handleSelectPath = (path: string, node: TreeNode) => {
    setSelectedPath(path)
    setSelectedNode(node)
    
    // 加载该路径下的文件，传入节点类型
    if (path) {
      loadFiles(path, node.type)
    } else {
      loadFiles()
    }
  }

  // 导航到路径
  const handleNavigate = (path: string) => {
    setSelectedPath(path)
    if (path) {
      // 根据路径推断节点类型
      const pathParts = path.split('/').filter(Boolean)
      let nodeType: string | undefined
      
      if (pathParts.length === 1) {
        nodeType = 'customer'
      } else if (pathParts.length === 2) {
        nodeType = 'project'
      } else {
        nodeType = 'folder'
      }
      
      loadFiles(path, nodeType)
    } else {
      loadFiles()
    }
  }

  // 下载文件
  const handleDownload = async (file: FileItem) => {
    try {
      // 使用永久API（需要登录，无token过期）
      const downloadUrl = `/api/files/${file.id}/download`
      window.location.href = downloadUrl
    } catch (error) {
      console.error('Download failed:', error)
      toast({
        title: '下载失败',
        description: error instanceof Error ? error.message : '请重试',
        variant: 'destructive',
      })
    }
  }

  // 预览文件
  const handlePreview = (file: FileItem) => {
    // 使用永久API预览（需要登录，无token过期）
    const previewUrl = `/api/files/${file.id}/view`
    window.open(previewUrl, '_blank')
  }

  // 删除文件
  const handleDelete = async (file: FileItem) => {
    if (!confirm(`确定要删除 "${file.name}" 吗？此操作无法撤销。`)) {
      return
    }

    try {
      const { error } = await deleteFileWithHierarchy(file.id)

      if (error) throw error

      setFiles((prev) => prev.filter((f) => f.id !== file.id))
      setFilteredFiles((prev) => prev.filter((f) => f.id !== file.id))

      toast({
        title: '删除成功',
        description: `文件 "${file.name}" 已删除`,
      })
    } catch (error) {
      console.error('Delete failed:', error)
      toast({
        title: '删除失败',
        description: error instanceof Error ? error.message : '请重试',
        variant: 'destructive',
      })
    }
  }

  // 处理多文件上传
  const handleUploadFiles = async (filesToUpload: File[]) => {
    if (filesToUpload.length === 0) return

    if (!selectedNode) {
      toast({
        title: '请选择上传位置',
        description: '请先在左侧选择一个客户或项目',
        variant: 'destructive',
      })
      return
    }

    setUploading(true)
    const newProgress: Record<string, number> = {}
    filesToUpload.forEach(file => {
      newProgress[file.name] = 0
    })
    setUploadProgress(newProgress)

    let successCount = 0
    let failCount = 0

    // 调试信息
    console.log('📤 开始上传文件', {
      node: selectedNode,
      path: selectedPath,
      fileCount: filesToUpload.length
    })

    for (const file of filesToUpload) {
      try {
        // 根据节点类型确定 scope、refId 和 category
        let scope: any = 'project'
        let refId = selectedNode.projectId || selectedNode.customerId || ''
        let category: any = 'general'

        if (selectedNode.type === 'customer') {
          scope = 'customer'
          refId = selectedNode.customerId || ''
          category = 'general'
          console.log(`📁 客户节点上传: scope=${scope}, refId=${refId}`)
        } else if (selectedNode.type === 'project') {
          scope = 'project'
          refId = selectedNode.projectId || ''
          category = 'general'
          console.log(`📁 项目节点上传: scope=${scope}, refId=${refId}`)
        } else if (selectedNode.type === 'folder') {
          // 文件夹节点，根据路径判断类型
          const folderName = selectedNode.name.toLowerCase()
          const nodePath = selectedNode.path || ''
          
          // 检查路径中是否包含 products/产品名
          const productsMatch = nodePath.match(/\/products\/([^\/]+)/)
          
          if (productsMatch) {
            // 这是产品子目录，使用 product scope
            scope = 'product'
            // 从 node id 获取产品 ID（格式: product-{id}）
            const productIdMatch = selectedNode.id.match(/product-(.+)/)
            refId = productIdMatch ? productIdMatch[1] : ''
            category = 'general'  // 产品的默认 category
            
            console.log(`📁 产品目录上传: product=${folderName}, scope=${scope}, refId=${refId}, path=${nodePath}`)
          } else {
            // 其他文件夹，使用 project scope
            refId = selectedNode.projectId || ''
            scope = 'project'
            
            // 从节点路径中提取项目后的相对路径
            // 例如：EEG/Industrial Machinery Import Deal/rfqs/RFQ-2025-00001
            // 提取：rfqs/RFQ-2025-00001
            const pathParts = nodePath.split('/')
            if (pathParts.length >= 3) {
              // 去掉客户和项目部分，保留后面的相对路径
              const relativeParts = pathParts.slice(2)
              category = relativeParts.join('/')
            } else if (folderName === 'products') {
              category = 'products'
            } else if (folderName === 'rfqs') {
              category = 'rfqs'
            } else if (folderName === 'orders') {
              category = 'orders'
            } else if (folderName === 'quotations') {
              category = 'quotations'
            } else {
              category = 'general'
            }
            
            console.log(`📁 文件夹节点上传: folder=${folderName}, scope=${scope}, category=${category}, refId=${refId}, path=${nodePath}`)
          }
        }

        if (!refId) {
          console.error('❌ 无法确定 refId', { selectedNode })
          throw new Error('无法确定上传位置的 refId，请选择具体的项目或客户')
        }

        setUploadProgress(prev => ({ ...prev, [file.name]: 50 }))

        console.log(`🚀 调用上传 API: scope=${scope}, refId=${refId}, category=${category}, fileName=${file.name}`)

        const { data, error } = await uploadFileWithHierarchy({
          file,
          scope,
          refId,
          category,
        })

        if (error) throw error

        setUploadProgress(prev => ({ ...prev, [file.name]: 100 }))
        successCount++
      } catch (error) {
        console.error(`上传失败: ${file.name}`, error)
        failCount++
        setUploadProgress(prev => ({ ...prev, [file.name]: -1 }))
      }
    }

    // 显示结果
    toast({
      title: '上传完成',
      description: `成功: ${successCount} 个文件, 失败: ${failCount} 个文件`,
      variant: failCount > 0 ? 'destructive' : 'default',
    })

    // 等待数据库操作完成后刷新
    setTimeout(async () => {
      // 重新加载文件列表，传入节点类型
      if (selectedPath && selectedNode) {
        await loadFiles(selectedPath, selectedNode.type)
      } else {
        await loadFiles()
      }
      
      // 清理状态
      setUploading(false)
      setUploadProgress({})
    }, 500)
  }

  // 获取文件图标（根据扩展名）
  const getFileIcon = (file: FileItem) => {
    // 获取文件扩展名
    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    
    // PDF 文件
    if (ext === 'pdf') {
      return <FileText className="h-6 w-6 text-red-500" />
    }
    
    // Word 文档
    if (['doc', 'docx'].includes(ext)) {
      return <FileText className="h-6 w-6 text-blue-600" />
    }
    
    // Excel 表格
    if (['xls', 'xlsx', 'csv'].includes(ext)) {
      return <FileSpreadsheet className="h-6 w-6 text-green-600" />
    }
    
    // PowerPoint 演示文稿
    if (['ppt', 'pptx'].includes(ext)) {
      return <Presentation className="h-6 w-6 text-orange-600" />
    }
    
    // 图片文件
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp', 'ico'].includes(ext)) {
      return <ImageIcon className="h-6 w-6 text-purple-500" />
    }
    
    // 视频文件
    if (['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv', 'webm'].includes(ext)) {
      return <FileVideo className="h-6 w-6 text-pink-500" />
    }
    
    // 音频文件
    if (['mp3', 'wav', 'flac', 'aac', 'm4a', 'ogg'].includes(ext)) {
      return <FileAudio className="h-6 w-6 text-indigo-500" />
    }
    
    // 压缩文件
    if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(ext)) {
      return <FileArchive className="h-6 w-6 text-amber-600" />
    }
    
    // 代码文件
    if (['js', 'ts', 'tsx', 'jsx', 'py', 'java', 'cpp', 'c', 'go', 'rs', 'php', 'rb', 'swift', 'kt', 'html', 'css', 'scss', 'json', 'xml', 'yaml', 'yml', 'sql', 'sh'].includes(ext)) {
      return <FileCode className="h-6 w-6 text-cyan-600" />
    }
    
    // 文本文件
    if (['txt', 'md', 'log'].includes(ext)) {
      return <FileText className="h-6 w-6 text-gray-600" />
    }
    
    // 默认文件图标
    return <File className="h-6 w-6 text-gray-500" />
  }

  // 格式化文件大小
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
  }

  // 格式化日期
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
  }

  return (
    <div className="flex gap-6">
      {/* 左侧树形导航 */}
      <Card className="w-72 flex-shrink-0 overflow-hidden border-0 shadow-sm bg-gradient-to-b from-background to-muted/20 rounded-2xl h-[calc(100vh-12rem)] sticky top-6">
        <div className="h-full">
          <FileTreeNav
            onSelectPath={handleSelectPath}
            selectedPath={selectedPath}
          />
        </div>
      </Card>

      {/* 右侧文件列表 */}
      <div className="flex-1 flex flex-col gap-6 min-h-0">
        {/* 顶部操作栏 */}
        <Card className="border-0 shadow-sm rounded-2xl sticky top-6 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4">
              {/* 选择模式提示和确认按钮 */}
              {selectionMode && (
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-xl border-2 border-blue-400 shadow-sm">
                  <div>
                    <p className="font-medium">Selection Mode</p>
                    <p className="text-sm text-muted-foreground">
                      {selectedFiles.size} file{selectedFiles.size !== 1 ? 's' : ''} selected
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => window.history.back()}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={confirmSelection}
                      disabled={selectedFiles.size === 0}
                    >
                      Confirm ({selectedFiles.size})
                    </Button>
                  </div>
                </div>
              )}

              {/* 面包屑导航 */}
              <FileBreadcrumb path={selectedPath} onNavigate={handleNavigate} />

              {/* 搜索框 */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="搜索文件..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 rounded-xl border-muted-foreground/20 focus:border-primary/50"
                />
              </div>

              {/* 拖拽上传区域（选择模式下隐藏） */}
              {!selectionMode && (
              <>
              <div
                className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
                  isDragOver 
                    ? 'border-primary bg-primary/10 border-solid shadow-lg scale-[1.02]' 
                    : 'border-muted-foreground/20 hover:border-primary/50 hover:bg-gradient-to-br hover:from-primary/5 hover:to-accent/50 hover:shadow-md'
                } ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragOver(true)
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setIsDragOver(false)
                  const files = Array.from(e.dataTransfer.files)
                  handleUploadFiles(files)
                }}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm font-medium mb-1">
                  {uploading ? '上传中...' : isDragOver ? '松开鼠标上传' : '拖拽文件到此处或点击上传'}
                </p>
                <p className="text-xs text-muted-foreground">
                  上传到: {selectedPath ? getDisplayPath(selectedPath) : '请先选择位置'}
                </p>
                
                {/* 上传进度 */}
                {uploading && Object.keys(uploadProgress).length > 0 && (
                  <div className="mt-4 space-y-2 text-left max-w-md mx-auto">
                    {Object.entries(uploadProgress).map(([fileName, progress]) => (
                      <div key={fileName} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="truncate flex-1">{fileName}</span>
                          <span className="ml-2">
                            {progress === -1 ? '失败' : progress === 100 ? '完成' : `${progress}%`}
                          </span>
                        </div>
                        <Progress 
                          value={progress === -1 ? 100 : progress} 
                          className={progress === -1 ? 'bg-destructive' : ''}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files || [])
                  handleUploadFiles(files)
                  e.target.value = '' // 重置以允许重复选择同一文件
                }}
              />
              </>
              )}

              {/* 当前位置信息 */}
              {selectedPath && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Folder className="h-4 w-4" />
                  <span>当前位置: {getDisplayPath(selectedPath)}</span>
                  <Badge variant="secondary" className="ml-2">
                    {filteredFiles.length} 个文件
                  </Badge>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 文件列表 */}
        <Card className="border-0 shadow-sm rounded-2xl">
          <CardContent className="p-6">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="text-muted-foreground">加载中...</div>
              </div>
            ) : filteredFiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                <FolderOpen className="h-16 w-16 mb-4 opacity-50" />
                <p className="text-lg font-medium">此位置暂无文件</p>
                <p className="text-sm">点击"上传文件"开始添加</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {filteredFiles.map((file) => {
                  return (
                    <div
                      key={file.id}
                      className={`group relative flex flex-col p-4 rounded-xl border-0 bg-gradient-to-br transition-all duration-200 cursor-pointer ${
                        selectedFiles.has(file.id)
                          ? 'from-primary/10 to-accent/30 border-2 border-primary shadow-lg scale-[1.03]'
                          : 'from-background to-muted/30 hover:from-primary/5 hover:to-accent/20 hover:shadow-lg hover:scale-[1.03]'
                      }`}
                      onClick={() => selectionMode ? toggleFileSelection(file.id) : handlePreview(file)}
                    >
                      {/* 选择模式下的复选框 */}
                      {selectionMode && (
                        <div className="absolute top-2 left-2 z-10">
                          <input
                            type="checkbox"
                            checked={selectedFiles.has(file.id)}
                            onChange={() => toggleFileSelection(file.id)}
                            className="h-5 w-5 rounded border-2"
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                      )}

                      {/* 文件图标 */}
                      <div className="flex justify-center mb-3">
                        <div className="p-3 rounded-2xl bg-gradient-to-br from-accent/60 to-accent/30 group-hover:from-primary/20 group-hover:to-accent/40 transition-all">
                          {getFileIcon(file)}
                        </div>
                      </div>

                      {/* 文件名 */}
                      <p className="font-medium text-sm text-center truncate mb-2" title={file.name}>
                        {file.name}
                      </p>

                      {/* 文件信息 */}
                      <div className="text-xs text-muted-foreground text-center space-y-1">
                        <div>{formatFileSize(file.size)}</div>
                        <div>{formatDate(file.created_at)}</div>
                        <Badge variant="outline" className="text-xs">
                          {file.document_type}
                        </Badge>
                      </div>

                      {/* 标签 */}
                      {file.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 justify-center mt-2">
                          {file.tags.slice(0, 2).map((tag) => (
                            <Badge
                              key={tag}
                              variant="secondary"
                              className="text-xs px-1.5 py-0"
                            >
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {/* 普通模式下的操作按钮 */}
                      {!selectionMode && (
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                          <Button
                            variant="secondary"
                            size="icon"
                            className="h-8 w-8 rounded-xl shadow-md hover:shadow-lg"
                            onClick={(e) => {
                              e.stopPropagation()
                              handlePreview(file)
                            }}
                            title="预览"
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="secondary"
                            size="icon"
                            className="h-8 w-8 rounded-xl shadow-md hover:shadow-lg"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDownload(file)
                            }}
                            title="下载"
                          >
                            <Download className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="icon"
                            className="h-8 w-8 rounded-xl shadow-md hover:shadow-lg"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDelete(file)
                            }}
                            title="删除"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
