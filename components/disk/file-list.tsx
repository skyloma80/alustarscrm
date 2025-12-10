"use client"

import { useState, useEffect, useMemo } from "react"
import { 
  Download, Trash2, FileIcon, Loader2, Folder, 
  ChevronRight, ChevronDown, Home, ArrowLeft,
  FileText, FileSpreadsheet, FileImage, FileVideo, FileAudio,
  Archive, Code, File, X, Eye, CloudDownload, CloudUpload
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/use-toast"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { createClient } from "@/lib/supabase/client"
import { formatFileSize } from "@/lib/utils"
import { syncFromCloud, downloadAllAsZip, syncToCloud } from "@/lib/supabase/storage-sync"
import * as XLSX from 'xlsx'

const STORAGE_BUCKET = 'documents'

// 根据文件扩展名获取图标和颜色 (来自 filetest)
const getFileIcon = (fileName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  
  if (['xlsx', 'xls', 'xlsm', 'csv'].includes(ext)) {
    return { Icon: FileSpreadsheet, color: 'text-green-600', bg: 'bg-green-50' }
  }
  if (['docx', 'doc', 'docm'].includes(ext)) {
    return { Icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' }
  }
  if (ext === 'pdf') {
    return { Icon: FileText, color: 'text-red-600', bg: 'bg-red-50' }
  }
  if (['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp', 'ico'].includes(ext)) {
    return { Icon: FileImage, color: 'text-purple-600', bg: 'bg-purple-50' }
  }
  if (['dwg', 'dxf', 'dwf'].includes(ext)) {
    return { Icon: File, color: 'text-orange-600', bg: 'bg-orange-50' }
  }
  if (['step', 'stp', 'iges', 'igs', 'stl', 'obj', '3ds'].includes(ext)) {
    return { Icon: File, color: 'text-cyan-600', bg: 'bg-cyan-50' }
  }
  if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(ext)) {
    return { Icon: Archive, color: 'text-yellow-600', bg: 'bg-yellow-50' }
  }
  if (['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv', 'webm'].includes(ext)) {
    return { Icon: FileVideo, color: 'text-pink-600', bg: 'bg-pink-50' }
  }
  if (['mp3', 'wav', 'flac', 'aac', 'ogg', 'wma'].includes(ext)) {
    return { Icon: FileAudio, color: 'text-indigo-600', bg: 'bg-indigo-50' }
  }
  if (['js', 'ts', 'tsx', 'jsx', 'py', 'java', 'cpp', 'c', 'h', 'cs', 'php', 'rb', 'go', 'rs', 'swift'].includes(ext)) {
    return { Icon: Code, color: 'text-gray-700', bg: 'bg-gray-50' }
  }
  if (['txt', 'md', 'json', 'xml', 'yaml', 'yml', 'log'].includes(ext)) {
    return { Icon: FileText, color: 'text-gray-600', bg: 'bg-gray-50' }
  }
  
  return { Icon: FileIcon, color: 'text-gray-400', bg: 'bg-gray-50' }
}

// 解码 Base64 文件名 (来自 filetest)
const decodeFileName = (encoded: string): string => {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '==='.slice((base64.length + 3) % 4)
    return decodeURIComponent(escape(atob(padded)))
  } catch (e) {
    return encoded
  }
}

// 从存储文件名中提取原始文件名 (来自 filetest)
const extractOriginalName = (storageName: string): string => {
  const fileName = storageName.split('/').pop() || storageName
  const parts = fileName.split('_')
  
  if (parts.length >= 3) {
    const ext = fileName.split('.').pop()
    const encodedPart = parts.slice(2).join('_').replace(`.${ext}`, '')
    const decodedName = decodeFileName(encodedPart)
    return ext && ext !== encodedPart ? `${decodedName}.${ext}` : decodedName
  }
  
  return fileName
}

// 解码目录路径 (来自 filetest)
const decodeDirectoryPath = (path: string): string => {
  if (!path || !path.includes('/')) return path
  
  return path.split('/').map(part => {
    if (!part) return ''
    return decodeFileName(part)
  }).join('/')
}

// 编码文件名（用于路径比较）
const encodeFileName = (name: string): string => {
  try {
    const base64 = btoa(unescape(encodeURIComponent(name)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')
    return base64
  } catch (e) {
    return name
  }
}

// 编码目录路径
const encodeDirectoryPath = (path: string): string => {
  if (!path) return ''
  return path.split('/').map(part => {
    if (!part) return ''
    return encodeFileName(part)
  }).join('/')
}

// 从完整存储路径中提取信息 (来自 filetest)
const extractPathInfo = (storagePath: string) => {
  const parts = storagePath.split('/')
  
  if (parts.length === 1) {
    return {
      fileName: extractOriginalName(storagePath),
      directory: '',
      hasDirectory: false,
      fullPath: extractOriginalName(storagePath)
    }
  }
  
  const fileName = parts.pop() || ''
  const encodedDir = parts.join('/')
  const decodedDir = decodeDirectoryPath(encodedDir)
  
  return {
    fileName: extractOriginalName(fileName),
    directory: decodedDir,
    encodedDirectory: encodedDir,
    hasDirectory: true,
    fullPath: `${decodedDir}/${extractOriginalName(fileName)}`
  }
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

export function FileList() {
  const [files, setFiles] = useState<FileObject[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPath, setCurrentPath] = useState<string>('')
  const [previewFile, setPreviewFile] = useState<{ 
    url: string
    name: string
    type: 'image' | 'pdf' | 'excel'
    htmlContent?: string
  } | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [syncProgress, setSyncProgress] = useState({ current: 0, total: 0, fileName: '' })
  const [fileToDelete, setFileToDelete] = useState<{ path: string; displayName: string } | null>(null)
  const { toast } = useToast()

  // 自动刷新默认开启
  const autoRefresh = true

  // 递归加载所有文件（包括子目录）
  const loadAllFiles = async (path = '', allFiles: any[] = []): Promise<any[]> => {
    const supabase = createClient()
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
    }
  }

  // 初始加载
  useEffect(() => {
    loadFiles()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 自动刷新 - 支持 Realtime 和定时轮询自动降级
  useEffect(() => {
    if (!autoRefresh) return

    const supabase = createClient()
    let interval: NodeJS.Timeout | null = null
    let usePolling = false
    
    console.log('🔌 尝试启动 Realtime 监听...')
    
    // 订阅 storage.objects 表的变化
    const channel = supabase
      .channel('storage-files-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'storage',
          table: 'objects',
          filter: `bucket_id=eq.${STORAGE_BUCKET}`
        },
        (payload) => {
          console.log('📡 ✅ 检测到文件变化!', payload.eventType)
          const fileName = (payload.new as any)?.name || (payload.old as any)?.name
          if (fileName) console.log('   文件:', fileName)
          loadFiles(true)
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('📡 ✅ Realtime 已启用! 实时同步文件变化')
          // 清除定时器（如果有）
          if (interval) {
            clearInterval(interval)
            interval = null
          }
        } else if (status === 'CHANNEL_ERROR') {
          console.warn('📡 ⚠️ Realtime 不可用，降级到定时轮询（每5秒）')
          usePolling = true
          // 启动定时轮询作为备选
          interval = setInterval(() => {
            loadFiles(true)
          }, 5000)
        }
      })

    // 5秒后如果还没订阅成功，也启用定时轮询
    const fallbackTimer = setTimeout(() => {
      if (!usePolling && interval === null) {
        console.warn('📡 ⚠️ Realtime 连接超时，降级到定时轮询')
        interval = setInterval(() => {
          loadFiles(true)
        }, 5000)
      }
    }, 5000)

    // 清理
    return () => {
      clearTimeout(fallbackTimer)
      if (interval) clearInterval(interval)
      console.log('📡 清理订阅')
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRefresh])

  // 获取当前目录下的项目（文件夹和文件）
  const getCurrentDirectoryItems = () => {
    const items: { name: string; type: 'folder' | 'file'; file?: FileObject; encodedName?: string }[] = []
    const folders = new Set<string>()
    
    console.log('🔍 当前路径 (currentPath):', currentPath)
    console.log('🔍 解码后:', currentPath ? decodeDirectoryPath(currentPath) : '根目录')
    
    files.forEach(file => {
      const pathInfo = extractPathInfo(file.name)
      
      // 如果在根目录
      if (!currentPath) {
        if (!pathInfo.hasDirectory) {
          // 根目录的文件
          items.push({ name: pathInfo.fileName, type: 'file', file })
        } else {
          // 获取第一层目录名（使用编码的路径，避免重名）
          const firstDir = pathInfo.encodedDirectory?.split('/')[0]
          if (firstDir) folders.add(firstDir)
        }
      } else {
        // 在子目录中
        // currentPath 是编码的路径
        const currentEncoded = pathInfo.encodedDirectory || ''
        
        if (currentEncoded === currentPath) {
          // 当前目录的文件
          items.push({ name: pathInfo.fileName, type: 'file', file })
        } else if (currentEncoded.startsWith(currentPath + '/')) {
          // 子目录
          const relativePath = currentEncoded.substring(currentPath.length + 1)
          const nextDir = relativePath.split('/')[0]
          if (nextDir) folders.add(nextDir)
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
      })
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

  // 预览文件（图片、PDF、Excel）
  const previewFileHandler = async (fileName: string, displayName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase() || ''
    
    // 检查是否为可预览的文件类型
    const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp', 'ico']
    const excelExts = ['xlsx', 'xls', 'xlsm', 'csv']
    const pdfExt = 'pdf'
    
    // Excel 文件预览
    if (excelExts.includes(ext)) {
      try {
        const supabase = createClient()
        // 下载文件
        const { data: fileData, error } = await supabase.storage
          .from(STORAGE_BUCKET)
          .download(fileName)
        
        if (error) throw error
        
        // 读取 Excel
        const arrayBuffer = await fileData.arrayBuffer()
        const workbook = XLSX.read(arrayBuffer, { type: 'array' })
        
        // 获取第一个工作表
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
        
        // 转换为 HTML 表格
        const htmlTable = XLSX.utils.sheet_to_html(firstSheet, {
          id: 'excel-preview',
          editable: false
        })
        
        // 显示预览
        setPreviewFile({
          url: '',
          name: displayName,
          type: 'excel',
          htmlContent: htmlTable
        })
        
      } catch (error) {
        console.error('Excel 预览失败:', error)
        toast({
          title: "预览失败",
          description: "无法预览该 Excel 文件，将自动下载",
          variant: "destructive",
        })
        downloadFile(fileName)
      }
      return
    }
    
    // 图片和 PDF 预览
    if (!imageExts.includes(ext) && ext !== pdfExt) {
      // 不支持预览，直接下载
      downloadFile(fileName)
      return
    }
    
    try {
      const supabase = createClient()
      // 使用签名 URL（支持 RLS 权限控制）
      const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(fileName, 3600) // 1小时有效期
      
      if (error) {
        console.error('创建签名URL失败:', error)
        throw error
      }
      
      if (data?.signedUrl) {
        setPreviewFile({
          url: data.signedUrl,
          name: displayName,
          type: imageExts.includes(ext) ? 'image' : 'pdf',
          htmlContent: undefined
        })
      }
    } catch (error) {
      console.error('预览失败:', error)
      toast({
        title: "预览失败",
        description: error instanceof Error ? error.message : "无法预览该文件",
        variant: "destructive",
      })
    }
  }

  const downloadFile = async (fileName: string) => {
    try {
      const supabase = createClient()
      const { data: fileData, error: downloadError } = await supabase
        .storage
        .from(STORAGE_BUCKET)
        .download(fileName)

      if (downloadError) throw downloadError

      const pathInfo = extractPathInfo(fileName)
      const originalName = pathInfo.fileName
      
      const url = URL.createObjectURL(fileData)
      const a = document.createElement('a')
      a.href = url
      a.download = originalName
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

  // 显示删除确认对话框
  const deleteFile = (fileName: string) => {
    const pathInfo = extractPathInfo(fileName)
    setFileToDelete({
      path: fileName,
      displayName: pathInfo.fileName
    })
  }

  // 执行删除操作
  const confirmDeleteFile = async () => {
    if (!fileToDelete) return

    try {
      const supabase = createClient()
      const { error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([fileToDelete.path])

      if (error) throw error

      toast({
        title: "删除成功",
        description: `文件 "${fileToDelete.displayName}" 已删除`,
      })

      loadFiles()
    } catch (error) {
      console.error('Delete error:', error)
      toast({
        title: "删除失败",
        description: error instanceof Error ? error.message : "删除文件时发生错误",
        variant: "destructive",
      })
    } finally {
      setFileToDelete(null)
    }
  }

  // 下载所有文件为 ZIP（当前目录）
  const handleDownloadAll = async () => {
    try {
      setSyncing(true)
      
      const result = await downloadAllAsZip(
        currentPath,
        currentPath 
          ? `${currentPath.split('/').pop()}-${new Date().toISOString().split('T')[0]}.zip`
          : `all-documents-${new Date().toISOString().split('T')[0]}.zip`,
        (current, total, fileName) => {
          setSyncProgress({ current, total, fileName })
        }
      )

      if (result.success) {
        toast({
          title: "下载成功",
          description: `已下载 ${result.downloadedCount} 个文件`,
        })
      } else {
        throw result.error
      }
    } catch (error) {
      console.error('Download error:', error)
      toast({
        title: "下载失败",
        description: error instanceof Error ? error.message : "下载文件时发生错误",
        variant: "destructive",
      })
    } finally {
      setSyncing(false)
      setSyncProgress({ current: 0, total: 0, fileName: '' })
    }
  }

  // 下载单个文件夹
  const handleDownloadFolder = async (folderName: string, encodedFolderName: string) => {
    try {
      setSyncing(true)
      
      const folderPath = currentPath ? `${currentPath}/${encodedFolderName}` : encodedFolderName
      
      const result = await downloadAllAsZip(
        folderPath,
        `${folderName}-${new Date().toISOString().split('T')[0]}.zip`,
        (current, total, fileName) => {
          setSyncProgress({ current, total, fileName })
        }
      )

      if (result.success) {
        toast({
          title: "下载成功",
          description: `已下载文件夹 ${folderName}，共 ${result.downloadedCount} 个文件`,
        })
      } else {
        throw result.error
      }
    } catch (error) {
      console.error('Download error:', error)
      toast({
        title: "下载失败",
        description: error instanceof Error ? error.message : "下载文件夹时发生错误",
        variant: "destructive",
      })
    } finally {
      setSyncing(false)
      setSyncProgress({ current: 0, total: 0, fileName: '' })
    }
  }

  // 上传本地文件夹
  const handleUploadFolder = async () => {
    try {
      // 创建文件选择器
      const input = document.createElement('input')
      input.type = 'file'
      input.multiple = true
      input.webkitdirectory = true
      
      input.onchange = async (e) => {
        const files = (e.target as HTMLInputElement).files
        if (!files || files.length === 0) return

        try {
          setSyncing(true)
          
          const result = await syncToCloud(
            files,
            currentPath,
            (current, total, fileName) => {
              setSyncProgress({ current, total, fileName })
            }
          )

          if (result.success) {
            toast({
              title: "上传成功",
              description: `已上传 ${result.uploadedCount} 个文件`,
            })
            loadFiles()
          } else {
            throw result.error
          }
        } catch (error) {
          console.error('Upload error:', error)
          toast({
            title: "上传失败",
            description: error instanceof Error ? error.message : "上传文件时发生错误",
            variant: "destructive",
          })
        } finally {
          setSyncing(false)
          setSyncProgress({ current: 0, total: 0, fileName: '' })
        }
      }
      
      input.click()
    } catch (error) {
      console.error('Upload folder error:', error)
      toast({
        title: "上传失败",
        description: "无法打开文件选择器",
        variant: "destructive",
      })
    }
  }

  // 使用 useMemo 缓存结果，避免重复计算
  const currentItems = useMemo(() => getCurrentDirectoryItems(), [files, currentPath])

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400 mx-auto mb-2" />
          <p className="text-sm text-gray-600">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <>
    <div className="h-full flex flex-col">
      {/* 工具栏 */}
      <div className="bg-white border-b px-4 py-2 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-gray-900">文件管理</h2>
            <span className="text-sm text-gray-600">
              {files.length > 0 ? `共 ${files.length} 个文件` : "暂无文件"}
              {autoRefresh && <span className="ml-2 text-xs text-green-600">● 自动刷新中</span>}
            </span>
          </div>
          <div className="flex gap-2">
            {/* 下载当前目录 - 在任何目录都可用 */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadAll}
              disabled={syncing || currentItems.length === 0}
              title={currentPath ? `下载 ${currentPath.split('/').pop()} 文件夹` : '下载所有文件'}
            >
              <CloudDownload className="h-4 w-4 mr-1" />
              {currentPath ? '下载此文件夹' : '下载全部'}
            </Button>
            {/* 上传文件夹 */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleUploadFolder}
              disabled={syncing}
            >
              <CloudUpload className="h-4 w-4 mr-1" />
              上传文件夹
            </Button>
          </div>
        </div>
      </div>
      
      {/* 主内容区 */}
      <div className="flex-1 overflow-auto bg-gray-50 p-3">
        {/* 同步进度提示 */}
        {syncing && syncProgress.total > 0 && (
          <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-medium text-blue-900">
                正在同步... {syncProgress.current}/{syncProgress.total}
              </span>
              <span className="text-xs text-blue-600">
                {Math.round((syncProgress.current / syncProgress.total) * 100)}%
              </span>
            </div>
            <div className="w-full bg-blue-200 rounded-full h-1.5 mb-1.5">
              <div
                className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${(syncProgress.current / syncProgress.total) * 100}%` }}
              />
            </div>
            {syncProgress.fileName && (
              <p className="text-xs text-blue-700 truncate">
                {syncProgress.fileName}
              </p>
            )}
          </div>
        )}

        {files.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <FileIcon className="h-16 w-16 mx-auto mb-3 text-gray-300" />
              <p className="text-sm">还没有上传任何文件</p>
              <p className="text-xs text-gray-400 mt-1">点击工具栏的"上传文件夹"按钮开始上传</p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {/* 导航栏 */}
            <div className="flex items-center gap-1 p-1.5 bg-white border rounded-lg">
              <Button
                variant="ghost"
                size="sm"
                onClick={goHome}
                disabled={!currentPath}
                className="h-7"
              >
                <Home className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={goBack}
                disabled={!currentPath}
                className="h-7"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </Button>
              
              {/* 面包屑导航 - 可点击 */}
              <div className="flex items-center gap-0.5 flex-1 min-w-0 text-sm">
                <button
                  onClick={goHome}
                  className="px-1.5 py-0.5 hover:bg-gray-100 rounded transition-colors text-gray-700"
                >
                  根目录
                </button>
                {currentPath && currentPath.split('/').map((part, index, arr) => (
                  <div key={index} className="flex items-center">
                    <ChevronRight className="h-3.5 w-3.5 text-gray-400 mx-0.5" />
                    <button
                      onClick={() => {
                        const targetPath = arr.slice(0, index + 1).join('/')
                        setCurrentPath(targetPath)
                      }}
                      className="px-1.5 py-0.5 hover:bg-gray-100 rounded transition-colors text-gray-700"
                    >
                      {decodeFileName(part)}
                    </button>
                  </div>
                ))}
              </div>
            </div>
            
            {/* 文件和文件夹网格 */}
            <div className="grid grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12 gap-2">
              {currentItems.map((item, index) => {
                if (item.type === 'folder') {
                  return (
                    <div
                      key={`folder-${index}`}
                      onClick={() => enterFolder(item.encodedName || item.name)}
                      className="relative flex flex-col items-center p-2 rounded-lg hover:bg-blue-50 cursor-pointer transition-colors group"
                    >
                      <Folder className="h-12 w-12 text-yellow-500 mb-1" />
                      <span className="text-xs text-center truncate w-full" title={item.name}>
                        {item.name}
                      </span>
                      {/* 文件夹悬停时显示下载按钮 */}
                      <div className="absolute top-0.5 right-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDownloadFolder(item.name, item.encodedName || item.name)
                          }}
                          className="h-6 w-6 p-0"
                          title={`下载 ${item.name} 文件夹`}
                          disabled={syncing}
                        >
                          <Download className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  )
                } else {
                  const { Icon, color, bg } = getFileIcon(item.name)
                  const ext = item.name.split('.').pop()?.toLowerCase() || ''
                  const isPreviewable = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp', 'ico', 'pdf', 'xlsx', 'xls', 'xlsm', 'csv'].includes(ext)
                  
                  return (
                    <div
                      key={`file-${index}`}
                      onClick={() => isPreviewable && previewFileHandler(item.file!.name, item.name)}
                      className={`relative flex flex-col items-center p-2 rounded-lg hover:shadow-md transition-all group ${bg} ${isPreviewable ? 'cursor-pointer' : ''}`}
                    >
                      <Icon className={`h-12 w-12 mb-1 ${color}`} />
                      <span className="text-xs text-center truncate w-full font-medium" title={item.name}>
                        {item.name}
                      </span>
                      <span className={`text-[10px] mt-0.5 px-1.5 py-0.5 rounded ${color} bg-white/80`}>
                        {item.name.split('.').pop()?.toUpperCase() || 'FILE'}
                      </span>
                      {item.file && (
                        <span className="text-[10px] text-gray-500">
                          {formatFileSize(item.file.metadata?.size || 0)}
                        </span>
                      )}
                      {/* 悬停时显示操作按钮 */}
                      <div className="absolute top-0.5 right-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex gap-0.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            downloadFile(item.file!.name)
                          }}
                          className="h-6 w-6 p-0"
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
                          className="h-6 w-6 p-0"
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
      </div>
    </div>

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
            ) : previewFile.type === 'excel' ? (
              <div 
                className="excel-preview p-4"
                dangerouslySetInnerHTML={{ __html: previewFile.htmlContent || '' }}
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

    {/* 删除确认对话框 */}
    <AlertDialog open={!!fileToDelete} onOpenChange={(open) => !open && setFileToDelete(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>确认删除文件</AlertDialogTitle>
          <AlertDialogDescription>
            您确定要删除文件 <span className="font-semibold text-gray-900">"{fileToDelete?.displayName}"</span> 吗？
            <br />
            此操作无法撤销。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction
            onClick={confirmDeleteFile}
            className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
          >
            删除
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>
  )
}
