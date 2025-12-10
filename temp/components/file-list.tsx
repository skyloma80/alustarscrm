"use client"

import { useState, useEffect } from "react"
import { 
  Download, Trash2, FileIcon, Loader2, RefreshCw, Folder, 
  ChevronRight, ChevronDown, Home, ArrowLeft,
  FileText, FileSpreadsheet, FileImage, FileVideo, FileAudio,
  Archive, Code, File, X, Eye
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/components/ui/use-toast"
import { supabase, STORAGE_BUCKET } from "@/lib/supabase"
import { formatFileSize, formatDate } from "@/lib/utils"

// 根据文件扩展名获取图标和颜色
const getFileIcon = (fileName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  
  // Excel 文件
  if (['xlsx', 'xls', 'xlsm', 'csv'].includes(ext)) {
    return { Icon: FileSpreadsheet, color: 'text-green-600', bg: 'bg-green-50' }
  }
  // Word 文件
  if (['docx', 'doc', 'docm'].includes(ext)) {
    return { Icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' }
  }
  // PDF 文件
  if (ext === 'pdf') {
    return { Icon: FileText, color: 'text-red-600', bg: 'bg-red-50' }
  }
  // 图片文件
  if (['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp', 'ico'].includes(ext)) {
    return { Icon: FileImage, color: 'text-purple-600', bg: 'bg-purple-50' }
  }
  // CAD 文件
  if (['dwg', 'dxf', 'dwf'].includes(ext)) {
    return { Icon: File, color: 'text-orange-600', bg: 'bg-orange-50' }
  }
  // 3D 模型文件
  if (['step', 'stp', 'iges', 'igs', 'stl', 'obj', '3ds'].includes(ext)) {
    return { Icon: File, color: 'text-cyan-600', bg: 'bg-cyan-50' }
  }
  // 压缩文件
  if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(ext)) {
    return { Icon: Archive, color: 'text-yellow-600', bg: 'bg-yellow-50' }
  }
  // 视频文件
  if (['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv', 'webm'].includes(ext)) {
    return { Icon: FileVideo, color: 'text-pink-600', bg: 'bg-pink-50' }
  }
  // 音频文件
  if (['mp3', 'wav', 'flac', 'aac', 'ogg', 'wma'].includes(ext)) {
    return { Icon: FileAudio, color: 'text-indigo-600', bg: 'bg-indigo-50' }
  }
  // 代码文件
  if (['js', 'ts', 'tsx', 'jsx', 'py', 'java', 'cpp', 'c', 'h', 'cs', 'php', 'rb', 'go', 'rs', 'swift'].includes(ext)) {
    return { Icon: Code, color: 'text-gray-700', bg: 'bg-gray-50' }
  }
  // 文本文件
  if (['txt', 'md', 'json', 'xml', 'yaml', 'yml', 'log'].includes(ext)) {
    return { Icon: FileText, color: 'text-gray-600', bg: 'bg-gray-50' }
  }
  
  // 默认图标
  return { Icon: FileIcon, color: 'text-gray-400', bg: 'bg-gray-50' }
}

// 解码 Base64 文件名
const decodeFileName = (encoded: string): string => {
  try {
    // 将 URL-safe Base64 转回标准 Base64
    const base64 = encoded
      .replace(/-/g, '+')
      .replace(/_/g, '/')
    // 补充填充符
    const padded = base64 + '==='.slice((base64.length + 3) % 4)
    // 解码
    return decodeURIComponent(escape(atob(padded)))
  } catch (e) {
    console.warn('解码文件名失败:', e)
    return encoded  // 解码失败返回原始值
  }
}

// 从存储文件名中提取原始文件名
const extractOriginalName = (storageName: string): string => {
  // 格式: timestamp_序号_base64编码.扩展名
  // 或者: 目录/timestamp_序号_base64编码.扩展名
  const fileName = storageName.split('/').pop() || storageName
  const parts = fileName.split('_')
  
  if (parts.length >= 3) {
    // 有编码的文件名
    const ext = fileName.split('.').pop()
    const encodedPart = parts.slice(2).join('_').replace(`.${ext}`, '')
    const decodedName = decodeFileName(encodedPart)
    return ext && ext !== encodedPart ? `${decodedName}.${ext}` : decodedName
  }
  
  // 如果格式不匹配，返回原始文件名
  return fileName
}

// 解码目录路径（支持中文目录）
const decodeDirectoryPath = (path: string): string => {
  if (!path || !path.includes('/')) return path
  
  // 对路径的每个部分进行解码
  return path.split('/').map(part => {
    if (!part) return ''
    // 尝试解码，如果失败则返回原值
    return decodeFileName(part)
  }).join('/')
}

// 从完整存储路径中提取信息
const extractPathInfo = (storagePath: string) => {
  const parts = storagePath.split('/')
  
  if (parts.length === 1) {
    // 根目录文件
    return {
      fileName: extractOriginalName(storagePath),
      directory: '',
      hasDirectory: false,
      fullPath: extractOriginalName(storagePath)
    }
  }
  
  // 有目录的文件
  const fileName = parts.pop() || ''
  const encodedDir = parts.join('/')
  const decodedDir = decodeDirectoryPath(encodedDir)
  
  return {
    fileName: extractOriginalName(fileName),
    directory: decodedDir,
    hasDirectory: true,
    fullPath: `${decodedDir}/${extractOriginalName(fileName)}`
  }
}

// 构建目录树结构
interface TreeNode {
  name: string
  type: 'file' | 'folder'
  storagePath?: string
  children?: TreeNode[]
  file?: FileObject
}

const buildDirectoryTree = (files: FileObject[]): TreeNode => {
  const root: TreeNode = {
    name: '根目录',
    type: 'folder',
    children: []
  }

  files.forEach(file => {
    const pathInfo = extractPathInfo(file.name)
    const pathParts = pathInfo.directory ? pathInfo.directory.split('/') : []
    
    let currentNode = root
    
    // 递归创建目录节点
    pathParts.forEach(dirName => {
      if (!currentNode.children) {
        currentNode.children = []
      }
      
      let childNode = currentNode.children.find(
        child => child.name === dirName && child.type === 'folder'
      )
      
      if (!childNode) {
        childNode = {
          name: dirName,
          type: 'folder',
          children: []
        }
        currentNode.children.push(childNode)
      }
      
      currentNode = childNode
    })
    
    // 添加文件节点
    if (!currentNode.children) {
      currentNode.children = []
    }
    currentNode.children.push({
      name: pathInfo.fileName,
      type: 'file',
      storagePath: file.name,
      file: file
    })
  })
  
  return root
}

interface FileObject {
  name: string
  id: string
  updated_at: string
  created_at: string
  last_accessed_at: string
  metadata: {
    size: number
    mimetype: string
  }
}

// 递归树节点组件
interface TreeNodeComponentProps {
  node: TreeNode
  level: number
  onDownload: (path: string) => void
  onDelete: (path: string) => void
}

function TreeNodeComponent({ node, level, onDownload, onDelete }: TreeNodeComponentProps) {
  const [isExpanded, setIsExpanded] = useState(level < 2) // 默认展开前两层

  if (node.type === 'file' && node.file && node.storagePath) {
    // 文件节点
    return (
      <div 
        className="flex items-center justify-between p-2 rounded hover:bg-gray-50 transition-colors border-b border-gray-100"
        style={{ paddingLeft: `${level * 24 + 12}px` }}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <FileIcon className="h-4 w-4 text-gray-400 flex-shrink-0" />
          <span className="text-sm truncate">{node.name}</span>
          <span className="text-xs text-gray-400">
            ({formatFileSize(node.file.metadata?.size || 0)})
          </span>
        </div>
        <div className="flex gap-1 flex-shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              onDownload(node.storagePath!)
            }}
            className="h-7 w-7 p-0"
          >
            <Download className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(node.storagePath!)
            }}
            className="h-7 w-7 p-0"
          >
            <Trash2 className="h-3 w-3 text-red-500" />
          </Button>
        </div>
      </div>
    )
  }

  // 文件夹节点 - 递归计算所有子节点
  const hasChildren = node.children && node.children.length > 0
  
  // 递归统计所有文件和文件夹
  const countNodes = (n: TreeNode): { files: number, folders: number } => {
    if (!n.children) return { files: 0, folders: 0 }
    
    let files = 0
    let folders = 0
    
    n.children.forEach(child => {
      if (child.type === 'file') {
        files++
      } else {
        folders++
        const subCount = countNodes(child)
        files += subCount.files
        folders += subCount.folders
      }
    })
    
    return { files, folders }
  }
  
  const counts = countNodes(node)

  return (
    <div>
      <div 
        className="flex items-center gap-2 p-2 rounded hover:bg-blue-50 cursor-pointer transition-colors border-b border-gray-200"
        style={{ paddingLeft: `${level * 24}px` }}
        onClick={() => hasChildren && setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {hasChildren ? (
            isExpanded ? 
              <ChevronDown className="h-4 w-4 text-gray-600 flex-shrink-0" /> : 
              <ChevronRight className="h-4 w-4 text-gray-600 flex-shrink-0" />
          ) : (
            <span className="w-4"></span>
          )}
          <Folder className="h-5 w-5 text-blue-500 flex-shrink-0" />
          <span className="text-sm font-semibold text-gray-800">{node.name}</span>
          <span className="text-xs text-gray-500">
            ({counts.folders > 0 ? `${counts.folders} 个文件夹, ` : ''}{counts.files} 个文件)
          </span>
        </div>
      </div>
      {isExpanded && hasChildren && (
        <div className="bg-white">
          {node.children!.map((child, index) => (
            <TreeNodeComponent 
              key={`${child.name}-${index}`}
              node={child}
              level={level + 1}
              onDownload={onDownload}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function FileList() {
  const [files, setFiles] = useState<FileObject[]>([])
  const [loading, setLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [currentPath, setCurrentPath] = useState<string>('') // 当前浏览的目录路径
  const [previewFile, setPreviewFile] = useState<{ url: string; name: string; type: string } | null>(null)
  const { toast } = useToast()

  // 递归加载所有文件（包括子目录）
  const loadAllFiles = async (path = '', allFiles: any[] = []): Promise<any[]> => {
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list(path, {
        limit: 1000,
        sortBy: { column: 'created_at', order: 'desc' }
      })

    if (error) throw error
    if (!data) return allFiles

    for (const item of data) {
      const itemPath = path ? `${path}/${item.name}` : item.name
      
      // 如果 id 为 null，说明是文件夹
      if (item.id === null) {
        // 递归加载文件夹内容
        await loadAllFiles(itemPath, allFiles)
      } else {
        // 是文件，添加完整路径
        allFiles.push({
          ...item,
          name: itemPath
        })
      }
    }

    return allFiles
  }

  const loadFiles = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      setIsRefreshing(true)
      
      // 递归加载所有文件
      const filesWithMetadata = await loadAllFiles()
      
      setFiles(filesWithMetadata)
    } catch (error) {
      console.error('Error loading files:', error)
      if (!silent) {
        toast({
          title: "加载失败",
          description: "无法加载文件列表",
          variant: "destructive",
        })
      }
    } finally {
      setLoading(false)
      setIsRefreshing(false)
    }
  }
  
  // 获取当前目录下的项目（文件夹和文件）
  const getCurrentDirectoryItems = () => {
    const items: { name: string; type: 'folder' | 'file'; file?: FileObject }[] = []
    const folders = new Set<string>()
    
    files.forEach(file => {
      const pathInfo = extractPathInfo(file.name)
      
      // 如果在根目录
      if (!currentPath) {
        if (!pathInfo.hasDirectory) {
          // 根目录的文件
          items.push({ name: pathInfo.fileName, type: 'file', file })
        } else {
          // 获取第一层目录名（已编码）
          const firstDir = pathInfo.directory.split('/')[0]
          folders.add(firstDir)
        }
      } else {
        // 在子目录中
        if (pathInfo.directory === currentPath) {
          // 当前目录的文件
          items.push({ name: pathInfo.fileName, type: 'file', file })
        } else if (pathInfo.directory.startsWith(currentPath + '/')) {
          // 子目录
          const relativePath = pathInfo.directory.substring(currentPath.length + 1)
          const nextDir = relativePath.split('/')[0]
          folders.add(nextDir)
        }
      }
    })
    
    // 添加文件夹（解码名称，放在前面）
    folders.forEach(encodedFolderName => {
      const decodedName = decodeFileName(encodedFolderName)
      items.unshift({ 
        name: decodedName, 
        type: 'folder',
        // 保存原始编码名用于导航
        encodedName: encodedFolderName
      } as any)
    })
    
    return items
  }
  
  // 进入文件夹
  const enterFolder = (folderName: string) => {
    const newPath = currentPath ? `${currentPath}/${folderName}` : folderName
    setCurrentPath(newPath)
  }
  
  // 返回上一级
  const goBack = () => {
    const pathParts = currentPath.split('/')
    pathParts.pop()
    setCurrentPath(pathParts.join('/'))
  }
  
  // 返回根目录
  const goHome = () => {
    setCurrentPath('')
  }
  
  // 跳转到面包屑中的某个路径
  const navigateToPath = (index: number) => {
    const pathParts = currentPath.split('/')
    setCurrentPath(pathParts.slice(0, index + 1).join('/'))
  }

  // 初始加载
  useEffect(() => {
    loadFiles()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 自动刷新
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      loadFiles(true) // silent mode - 不显示加载状态
    }, 5000) // 每5秒刷新一次

    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRefresh])

  // 预览文件（图片和PDF）
  const previewFileHandler = async (fileName: string, displayName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase() || ''
    
    // 检查是否为可预览的文件类型
    const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp', 'ico']
    const pdfExt = 'pdf'
    
    if (!imageExts.includes(ext) && ext !== pdfExt) {
      // 不支持预览，直接下载
      downloadFile(fileName)
      return
    }
    
    try {
      // 获取文件的公共URL
      const { data } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(fileName)
      
      if (data?.publicUrl) {
        setPreviewFile({
          url: data.publicUrl,
          name: displayName,
          type: imageExts.includes(ext) ? 'image' : 'pdf'
        })
      }
    } catch (error) {
      console.error('预览失败:', error)
      toast({
        title: "预览失败",
        description: "无法预览该文件",
        variant: "destructive",
      })
    }
  }

  const downloadFile = async (fileName: string) => {
    try {
      // 获取文件数据
      const { data: fileData, error: downloadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .download(fileName)

      if (downloadError) throw downloadError

      // 从编码的路径中恢复原始中文文件名
      const pathInfo = extractPathInfo(fileName)
      const originalName = pathInfo.fileName
      
      const url = URL.createObjectURL(fileData)
      const a = document.createElement('a')
      a.href = url
      a.download = originalName  // 使用解码后的原始文件名
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast({
        title: "下载成功",
        description: `文件 ${originalName} 已下载`,
      })
    } catch (error) {
      console.error('Download error:', error)
      toast({
        title: "下载失败",
        description: error instanceof Error ? error.message : "下载文件时发生错误",
        variant: "destructive",
      })
    }
  }

  const deleteFile = async (fileName: string) => {
    if (!confirm(`确定要删除文件 "${fileName}" 吗?`)) return

    try {
      const { error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([fileName])

      if (error) throw error

      toast({
        title: "删除成功",
        description: `文件 ${fileName} 已删除`,
      })

      loadFiles()
    } catch (error) {
      console.error('Delete error:', error)
      toast({
        title: "删除失败",
        description: error instanceof Error ? error.message : "删除文件时发生错误",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>文件列表</CardTitle>
          <CardDescription>查看和管理已上传的文件</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle>文件列表</CardTitle>
            <CardDescription>
              {files.length > 0 ? `共 ${files.length} 个文件` : "暂无文件"}
              {autoRefresh && <span className="ml-2 text-xs text-green-600">● 自动刷新中</span>}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadFiles()}
              disabled={isRefreshing}
            >
              <RefreshCw className={`h-4 w-4 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
              刷新
            </Button>
            <Button
              variant={autoRefresh ? "default" : "outline"}
              size="sm"
              onClick={() => setAutoRefresh(!autoRefresh)}
            >
              {autoRefresh ? "停止自动刷新" : "开启自动刷新"}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {files.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <FileIcon className="h-12 w-12 mx-auto mb-2 text-gray-300" />
            <p>还没有上传任何文件</p>
          </div>
        ) : (
          // 资源管理器视图（类似 Windows 文件管理器）
          <div className="space-y-3">
            {/* 导航栏 */}
            <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg border">
              <Button
                variant="ghost"
                size="sm"
                onClick={goHome}
                disabled={!currentPath}
                className="h-8"
              >
                <Home className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={goBack}
                disabled={!currentPath}
                className="h-8"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              
              {/* 面包屑导航 */}
              <div className="flex items-center gap-1 flex-1 min-w-0">
                <button
                  onClick={goHome}
                  className="text-sm px-2 py-1 hover:bg-gray-200 rounded transition-colors"
                >
                  根目录
                </button>
                {currentPath && currentPath.split('/').map((part, index) => (
                  <div key={index} className="flex items-center">
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                    <button
                      onClick={() => navigateToPath(index)}
                      className="text-sm px-2 py-1 hover:bg-gray-200 rounded transition-colors truncate"
                    >
                      {decodeFileName(part)}
                    </button>
                  </div>
                ))}
              </div>
            </div>
            
            {/* 文件和文件夹网格 */}
            <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
              {getCurrentDirectoryItems().map((item, index) => {
                if (item.type === 'folder') {
                  // 文件夹
                  return (
                    <div
                      key={`folder-${index}`}
                      onClick={() => enterFolder((item as any).encodedName || item.name)}
                      className="flex flex-col items-center p-3 rounded-lg hover:bg-blue-50 cursor-pointer transition-colors group"
                    >
                      <Folder className="h-16 w-16 text-yellow-500 mb-2" />
                      <span className="text-xs text-center truncate w-full" title={item.name}>
                        {item.name}
                      </span>
                    </div>
                  )
                } else {
                  // 文件
                  const { Icon, color, bg } = getFileIcon(item.name)
                  const ext = item.name.split('.').pop()?.toLowerCase() || ''
                  const isPreviewable = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp', 'ico', 'pdf'].includes(ext)
                  
                  return (
                    <div
                      key={`file-${index}`}
                      onClick={() => isPreviewable && previewFileHandler(item.file!.name, item.name)}
                      className={`relative flex flex-col items-center p-3 rounded-lg hover:shadow-md transition-all group ${bg} ${isPreviewable ? 'cursor-pointer' : ''}`}
                    >
                      <Icon className={`h-16 w-16 mb-2 ${color}`} />
                      <span className="text-xs text-center truncate w-full font-medium" title={item.name}>
                        {item.name}
                      </span>
                      {/* 文件扩展名标签 */}
                      <span className={`text-[10px] mt-1 px-1.5 py-0.5 rounded ${color} bg-white/80`}>
                        {item.name.split('.').pop()?.toUpperCase() || 'FILE'}
                      </span>
                    {/* 悬停时显示操作按钮 */}
                    <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          downloadFile(item.file!.name)
                        }}
                        className="h-7 w-7 p-0"
                      >
                        <Download className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          deleteFile(item.file!.name)
                        }}
                        className="h-7 w-7 p-0"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                    </div>
                  )
                }
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>

    {/* 文件预览模态框 */}
    {previewFile && (
      <div 
        className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        onClick={() => setPreviewFile(null)}
      >
        <div 
          className="relative max-w-7xl max-h-[90vh] w-full bg-white rounded-lg overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* 标题栏 */}
          <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
            <h3 className="text-lg font-semibold truncate">{previewFile.name}</h3>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadFile(files.find(f => extractPathInfo(f.name).fileName === previewFile.name)?.name || '')}
              >
                <Download className="h-4 w-4 mr-2" />
                下载
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPreviewFile(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          {/* 预览内容 */}
          <div className="overflow-auto max-h-[calc(90vh-60px)]">
            {previewFile.type === 'image' ? (
              <img 
                src={previewFile.url} 
                alt={previewFile.name}
                className="w-full h-auto"
              />
            ) : (
              <iframe
                src={previewFile.url}
                className="w-full h-[calc(90vh-60px)]"
                title={previewFile.name}
              />
            )}
          </div>
        </div>
      </div>
    )}
  </>
  )
}
