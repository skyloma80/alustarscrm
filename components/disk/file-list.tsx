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

interface FileListProps {
  mode?: string
  projectId?: string
  returnUrl?: string
  initialPath?: string
}

export function FileList({ mode, projectId, returnUrl, initialPath }: FileListProps = {}) {
  const [files, setFiles] = useState<FileObject[]>([])
  const [loading, setLoading] = useState(true)
  // 如果有 initialPath，需要将其编码为存储路径
  const encodedInitialPath = initialPath ? encodeDirectoryPath(initialPath) : ''
  const [currentPath, setCurrentPath] = useState<string>(encodedInitialPath)
  const [previewFile, setPreviewFile] = useState<{ 
    url: string
    name: string
    type: 'image' | 'pdf' | 'excel'
    htmlContent?: string
    storagePath?: string  // 添加存储路径，用于下载
  } | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [syncProgress, setSyncProgress] = useState({ current: 0, total: 0, fileName: '' })
  const [fileToDelete, setFileToDelete] = useState<{ path: string; displayName: string } | null>(null)
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set())
  const { toast } = useToast()

  // 是否为选择模式
  const isSelectMode = mode === 'select'
  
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

  // 为空目录创建说明文件
  const createInfoFileForEmptyFolder = async (folderPath: string) => {
    const supabase = createClient()
    
    // 检查当前目录是否有文件
    const { data: existingFiles, error: listError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list(folderPath, { limit: 10 })
    
    // 如果目录不存在或为空，才创建
    // 注意：Supabase 如果目录不存在会返回空数组，不会返回错误
    if (existingFiles && existingFiles.length > 0) {
      console.log(`📁 Folder ${folderPath} already has ${existingFiles.length} files, skip creating info.md`)
      return
    }
    
    console.log(`📝 Creating info.md for empty folder: ${folderPath}`)
    
    // 解码路径以获取可读的文件夹名称
    const pathParts = folderPath.split('/').map(part => decodeFileName(part))
    const isCustomerFolder = pathParts.length === 1
    const isProjectFolder = pathParts.length === 2
    const currentFolderName = pathParts[pathParts.length - 1].toLowerCase()
    
    let content = ''
    
    if (isCustomerFolder) {
      // 客户文件夹
      content = `# ${pathParts[0]} - Customer Folder

This folder contains all documents and files related to ${pathParts[0]}.

## Recommended Structure:
- Project folders for each project
- Contracts and agreements
- General correspondence
- Company information

Created: ${new Date().toLocaleDateString()}
`
    } else if (isProjectFolder) {
      // 项目文件夹
      content = `# ${pathParts[1]} - Project Folder

Customer: ${pathParts[0]}
Project: ${pathParts[1]}

This folder contains all documents and files related to this project.

## Recommended Sub-folders:
- **Orders** - Sales orders and order confirmations
- **PI** - Proforma invoices
- **PO** - Purchase orders to suppliers
- **CI** - Commercial invoices
- **Quotations** - Price quotations to customer
- **Contracts** - Agreements and contracts
- **Shipping** - Shipping documents (BL, Packing List, etc.)
- **Technical** - Specifications, drawings, certificates

Created: ${new Date().toLocaleDateString()}
`
    } else {
      // 业务子文件夹 - 根据文件夹名称提供特定说明
      const parentPath = pathParts.slice(0, -1).join(' > ')
      
      if (currentFolderName.includes('order')) {
        content = `# ${pathParts[pathParts.length - 1]} - Sales Orders

Path: ${pathParts.join(' > ')}

This folder contains sales orders and related documents.

## Document Types:
- Sales order confirmations
- Order amendments
- Customer PO (Purchase Orders)
- Order-related correspondence
- Shipping instructions

Created: ${new Date().toLocaleDateString()}
`
      } else if (currentFolderName === 'pi') {
        content = `# PI - Proforma Invoices

Path: ${pathParts.join(' > ')}

This folder contains proforma invoices.

## Document Types:
- Proforma invoices (PI)
- PI revisions
- Payment instructions
- Bank information

Created: ${new Date().toLocaleDateString()}
`
      } else if (currentFolderName === 'po') {
        content = `# PO - Purchase Orders

Path: ${pathParts.join(' > ')}

This folder contains purchase orders to suppliers.

## Document Types:
- Purchase orders to suppliers
- PO acknowledgments
- PO amendments
- Supplier quotations

Created: ${new Date().toLocaleDateString()}
`
      } else if (currentFolderName === 'ci') {
        content = `# CI - Commercial Invoices

Path: ${pathParts.join(' > ')}

This folder contains commercial invoices.

## Document Types:
- Commercial invoices
- Packing lists
- Certificates of origin
- Export documents

Created: ${new Date().toLocaleDateString()}
`
      } else if (currentFolderName.includes('quotation')) {
        content = `# ${pathParts[pathParts.length - 1]} - Quotations

Path: ${pathParts.join(' > ')}

This folder contains price quotations and related documents.

## Document Types:
- Price quotations
- Technical specifications
- Product catalogs
- Quotation revisions

Created: ${new Date().toLocaleDateString()}
`
      } else if (currentFolderName.includes('contract')) {
        content = `# ${pathParts[pathParts.length - 1]} - Contracts

Path: ${pathParts.join(' > ')}

This folder contains contracts and agreements.

## Document Types:
- Sales contracts
- Framework agreements
- Terms and conditions
- Contract amendments

Created: ${new Date().toLocaleDateString()}
`
      } else if (currentFolderName.includes('shipping') || currentFolderName.includes('shipment')) {
        content = `# ${pathParts[pathParts.length - 1]} - Shipping Documents

Path: ${pathParts.join(' > ')}

This folder contains shipping and logistics documents.

## Document Types:
- Bill of Lading (BL)
- Packing lists
- Shipping instructions
- Cargo insurance
- Customs documents
- Tracking information

Created: ${new Date().toLocaleDateString()}
`
      } else if (currentFolderName.includes('technical') || currentFolderName.includes('spec')) {
        content = `# ${pathParts[pathParts.length - 1]} - Technical Documents

Path: ${pathParts.join(' > ')}

This folder contains technical specifications and related documents.

## Document Types:
- Technical specifications
- Product drawings
- CAD files
- Test reports
- Certificates (CE, RoHS, etc.)
- User manuals

Created: ${new Date().toLocaleDateString()}
`
      } else {
        // 检查是否是订单号目录（在 Orders 文件夹下）
        const parentFolder = pathParts.length > 1 ? pathParts[pathParts.length - 2].toLowerCase() : ''
        const isOrderSubfolder = parentFolder.includes('order')
        
        if (isOrderSubfolder) {
          // 订单子目录
          content = `# ${pathParts[pathParts.length - 1]} - Order Files

Path: ${pathParts.join(' > ')}

This folder contains all documents related to this order.

## Recommended Documents:
- **Order Confirmation** - Customer order confirmation
- **Proforma Invoice (PI)** - PI for this order
- **Purchase Orders (PO)** - POs to suppliers for this order
- **Production Documents** - Production schedules, quality reports
- **Shipping Documents** - Packing list, shipping instructions, BL
- **Commercial Invoice (CI)** - Final invoice and customs documents
- **Payment Records** - Payment confirmations and receipts
- **Customer Communications** - Emails and correspondence

## Status Tracking:
You can create sub-folders for different stages:
- Draft
- Confirmed
- In Production
- Shipped
- Completed

Created: ${new Date().toLocaleDateString()}
`
        } else {
          // 通用文件夹
          content = `# ${pathParts[pathParts.length - 1]}

Path: ${pathParts.join(' > ')}

This folder is ready for your documents.

## Suggestions:
Organize your files by:
- Document type
- Date
- Status (draft, final, approved)

Created: ${new Date().toLocaleDateString()}
`
        }
      }
    }
    
    // 创建 info.md 文件
    const blob = new Blob([content], { type: 'text/markdown' })
    const fileName = 'info.md'
    const filePath = folderPath ? `${folderPath}/${fileName}` : fileName
    
    try {
      await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, blob, {
          cacheControl: '3600',
          upsert: false
        })
      console.log(`✅ Created info.md for: ${folderPath}`)
    } catch (error) {
      console.log(`Info file already exists or creation failed for: ${folderPath}`)
    }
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

  // 监听路径变化，为空目录创建 info.md（包括父级目录）
  useEffect(() => {
    if (!currentPath) return
    
    // 延迟执行，等待文件加载完成
    const timer = setTimeout(async () => {
      const supabase = createClient()
      let needsReload = false
      
      // 获取所有父级路径
      const pathParts = currentPath.split('/')
      const parentPaths: string[] = []
      
      for (let i = 0; i < pathParts.length; i++) {
        const parentPath = pathParts.slice(0, i + 1).join('/')
        parentPaths.push(parentPath)
      }
      
      console.log(`🔍 Checking folders:`, pathParts.map(p => decodeFileName(p)))
      
      // 为每个层级检查并创建 info.md
      for (const path of parentPaths) {
        // 直接查询 Storage，不依赖内存中的 files
        const { data: pathFiles, error } = await supabase.storage
          .from(STORAGE_BUCKET)
          .list(path, { limit: 10 })
        
        const isEmpty = !pathFiles || pathFiles.length === 0
        const decodedPath = path.split('/').map(p => decodeFileName(p)).join('/')
        
        if (isEmpty) {
          console.log(`📝 Empty folder: ${decodedPath}, creating info.md`)
          await createInfoFileForEmptyFolder(path)
          needsReload = true
        } else {
          console.log(`✅ Folder has files: ${decodedPath} (${pathFiles.length} files)`)
        }
      }
      
      // 如果创建了文件，重新加载
      if (needsReload) {
        console.log(`🔄 Reloading files...`)
        await loadFiles(true)
      }
    }, 1000) // 延迟 1 秒确保文件已加载
    
    return () => clearTimeout(timer)
  }, [currentPath])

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
    console.log('🔍 预览文件:', { 
      存储路径: fileName, 
      显示名称: displayName 
    })
    
    // 从显示名称获取扩展名（而不是从编码的文件名）
    const ext = displayName.split('.').pop()?.toLowerCase() || ''
    
    console.log('📝 文件扩展名:', ext)
    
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
          htmlContent: htmlTable,
          storagePath: fileName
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
          htmlContent: undefined,
          storagePath: fileName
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
      console.log('⬇️ 下载文件:', fileName)
      
      const supabase = createClient()
      const { data: fileData, error: downloadError } = await supabase
        .storage
        .from(STORAGE_BUCKET)
        .download(fileName)

      if (downloadError) {
        console.error('❌ 下载失败:', downloadError)
        throw downloadError
      }

      // 从文件路径提取文件名（最后一个斜杠后的部分）
      const encodedFileName = fileName.split('/').pop() || fileName
      // 解码文件名
      const decodedFileName = decodeFileName(encodedFileName)
      
      console.log('📝 文件名解码:', { 编码名: encodedFileName, 解码名: decodedFileName })
      
      const url = URL.createObjectURL(fileData)
      const a = document.createElement('a')
      a.href = url
      a.download = decodedFileName
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast({
        title: "下载成功",
        description: `文件 ${decodedFileName} 已下载`,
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
            <h2 className="text-base font-semibold text-gray-900">
              {isSelectMode ? '选择文件' : '文件管理'}
            </h2>
            <span className="text-sm text-gray-600">
              {isSelectMode && selectedFiles.size > 0 
                ? `已选择 ${selectedFiles.size} 个文件` 
                : files.length > 0 ? `共 ${files.length} 个文件` : "暂无文件"}
              {!isSelectMode && autoRefresh && <span className="ml-2 text-xs text-green-600">● 自动刷新中</span>}
            </span>
          </div>
          <div className="flex gap-2">
            {isSelectMode ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.location.href = returnUrl || '/'}
                >
                  取消
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    // 返回选中的文件信息
                    const selected = Array.from(selectedFiles).map(filePath => {
                      const file = files.find(f => f.name === filePath)
                      if (!file) return null
                      const pathInfo = extractPathInfo(file.name)
                      return {
                        id: file.id,
                        name: pathInfo.fileName,
                        path: file.name,
                        size: file.metadata.size
                      }
                    }).filter(Boolean)
                    
                    // 保存到 sessionStorage 并返回
                    sessionStorage.setItem('selected_files', JSON.stringify(selected))
                    window.location.href = returnUrl || '/'
                  }}
                  disabled={selectedFiles.size === 0}
                >
                  确认选择 ({selectedFiles.size})
                </Button>
              </>
            ) : (
              <>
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
              </>
            )}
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
                  const decodedName = decodeFileName(item.name)
                  const { Icon, color, bg } = getFileIcon(decodedName)
                  const ext = decodedName.split('.').pop()?.toLowerCase() || ''
                  const isPreviewable = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp', 'ico', 'pdf', 'xlsx', 'xls', 'xlsm', 'csv', 'md', 'txt'].includes(ext)
                  
                  const isSelected = selectedFiles.has(item.file!.name)
                  
                  return (
                    <div
                      key={`file-${index}`}
                      onClick={() => {
                        if (isSelectMode) {
                          // 选择模式：切换选中状态
                          const newSelected = new Set(selectedFiles)
                          if (isSelected) {
                            newSelected.delete(item.file!.name)
                          } else {
                            newSelected.add(item.file!.name)
                          }
                          setSelectedFiles(newSelected)
                        } else if (isPreviewable) {
                          // 预览模式 - item.file!.name 包含完整的存储路径
                          previewFileHandler(item.file!.name, decodedName)
                        }
                      }}
                      className={`relative flex flex-col items-center p-2 rounded-lg hover:shadow-md transition-all group ${bg} ${isSelectMode || isPreviewable ? 'cursor-pointer' : ''} ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
                    >
                      {isSelectMode && (
                        <div className="absolute top-1 left-1 z-10">
                          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${isSelected ? 'bg-blue-500 border-blue-500' : 'bg-white border-gray-300'}`}>
                            {isSelected && <span className="text-white text-xs">✓</span>}
                          </div>
                        </div>
                      )}
                      <Icon className={`h-12 w-12 mb-1 ${color}`} />
                      <span className="text-xs text-center truncate w-full font-medium" title={decodeFileName(item.name)}>
                        {decodeFileName(item.name)}
                      </span>
                      <span className={`text-[10px] mt-0.5 px-1.5 py-0.5 rounded ${color} bg-white/80`}>
                        {decodeFileName(item.name).split('.').pop()?.toUpperCase() || 'FILE'}
                      </span>
                      {item.file && (
                        <span className="text-[10px] text-gray-500">
                          {formatFileSize(item.file.metadata?.size || 0)}
                        </span>
                      )}
                      {/* 悬停时显示操作按钮（非选择模式） */}
                      {!isSelectMode && (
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
                      )}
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
                onClick={() => previewFile.storagePath && downloadFile(previewFile.storagePath)}
                disabled={!previewFile.storagePath}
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
