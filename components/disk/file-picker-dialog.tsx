'use client'

import { useState, useEffect, useMemo } from 'react'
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
  File, Search, Folder, FileText, Image, Package, 
  FileSpreadsheet, FileVideo, FileAudio, ChevronRight, Home
} from 'lucide-react'

const STORAGE_BUCKET = 'documents'

// 解码 Base64 文件名
const decodeFileName = (encoded: string): string => {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '==='.slice((base64.length + 3) % 4)
    return decodeURIComponent(escape(atob(padded)))
  } catch (e) {
    return encoded
  }
}

// 从存储文件名中提取原始文件名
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

// 解码目录路径
const decodeDirectoryPath = (path: string): string => {
  if (!path || !path.includes('/')) return path
  
  return path.split('/').map(part => {
    if (!part) return ''
    return decodeFileName(part)
  }).join('/')
}

// 从完整存储路径中提取信息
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

interface StorageFile {
  name: string  // 存储路径（编码的）
  id: string
  updated_at: string
  created_at: string
  metadata: {
    size?: number
    mimetype?: string
    [key: string]: any
  }
}

interface SelectedFile {
  id: string
  name: string  // 原始文件名（解码的）
  path: string  // 完整路径（解码的）
  storagePath: string  // 存储路径（编码的）
  size: number
  type: string
  directory: string
}

interface DiskFilePickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (files: SelectedFile[]) => void
  multiple?: boolean
  title?: string
  description?: string
  acceptTypes?: string[]  // 可选：限制文件类型，如 ['pdf', 'docx']
}

export function DiskFilePickerDialog({
  open,
  onOpenChange,
  onSelect,
  multiple = true,
  title = '从云盘选择文件',
  description = '选择已上传到云盘的文件',
  acceptTypes,
}: DiskFilePickerDialogProps) {
  const [files, setFiles] = useState<StorageFile[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFileIds, setSelectedFileIds] = useState<Set<string>>(new Set())
  const [currentPath, setCurrentPath] = useState<string>('')

  // 递归加载所有文件
  const loadAllFiles = async (path = '', allFiles: StorageFile[] = []): Promise<StorageFile[]> => {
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

  // 加载文件
  useEffect(() => {
    if (open) {
      loadFiles()
    }
  }, [open])

  const loadFiles = async () => {
    setLoading(true)
    try {
      const allFiles = await loadAllFiles()
      setFiles(allFiles)
    } catch (error) {
      console.error('Failed to load files:', error)
    } finally {
      setLoading(false)
    }
  }

  // 过滤和处理文件
  const processedFiles = useMemo(() => {
    let processed = files.map(file => {
      const pathInfo = extractPathInfo(file.name)
      const ext = pathInfo.fileName.split('.').pop()?.toLowerCase() || ''
      
      return {
        ...file,
        displayName: pathInfo.fileName,
        displayPath: pathInfo.fullPath,
        directory: pathInfo.directory,
        extension: ext,
        pathInfo
      }
    })

    // 类型过滤
    if (acceptTypes && acceptTypes.length > 0) {
      processed = processed.filter(file => 
        acceptTypes.includes(file.extension)
      )
    }

    // 搜索过滤
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      processed = processed.filter(file =>
        file.displayName.toLowerCase().includes(query) ||
        file.displayPath.toLowerCase().includes(query)
      )
    }

    // 路径过滤
    if (currentPath) {
      processed = processed.filter(file =>
        file.pathInfo.directory === currentPath
      )
    }

    return processed
  }, [files, searchQuery, currentPath, acceptTypes])

  // 获取目录列表
  const directories = useMemo(() => {
    const dirs = new Set<string>()
    files.forEach(file => {
      const pathInfo = extractPathInfo(file.name)
      if (pathInfo.hasDirectory) {
        // 添加所有层级的目录
        const parts = pathInfo.directory.split('/')
        for (let i = 1; i <= parts.length; i++) {
          dirs.add(parts.slice(0, i).join('/'))
        }
      }
    })
    return Array.from(dirs).sort()
  }, [files])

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
    const selectedFiles: SelectedFile[] = processedFiles
      .filter(file => selectedFileIds.has(file.id))
      .map(file => ({
        id: file.id,
        name: file.displayName,
        path: file.displayPath,
        storagePath: file.name,
        size: file.metadata.size || 0,
        type: file.metadata.mimetype || 'application/octet-stream',
        directory: file.directory
      }))
    
    onSelect(selectedFiles)
    onOpenChange(false)
    setSelectedFileIds(new Set())
    setCurrentPath('')
  }

  const handleCancel = () => {
    onOpenChange(false)
    setSelectedFileIds(new Set())
    setCurrentPath('')
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const getFileIcon = (file: any) => {
    const ext = file.extension
    const type = file.metadata.mimetype
    
    if (type?.startsWith('image/')) {
      return <Image className="h-4 w-4 text-blue-500" />
    }
    if (type === 'application/pdf') {
      return <FileText className="h-4 w-4 text-red-500" />
    }
    if (['xlsx', 'xls', 'csv'].includes(ext)) {
      return <FileSpreadsheet className="h-4 w-4 text-green-500" />
    }
    if (type?.startsWith('video/')) {
      return <FileVideo className="h-4 w-4 text-purple-500" />
    }
    if (type?.startsWith('audio/')) {
      return <FileAudio className="h-4 w-4 text-pink-500" />
    }
    if (type?.includes('zip') || type?.includes('rar')) {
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

        {/* 搜索和路径导航 */}
        <div className="space-y-3">
          {/* 搜索框 */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="搜索文件..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* 路径导航 */}
          <div className="flex items-center gap-1 text-sm">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPath('')}
              className="h-7 px-2"
            >
              <Home className="h-3.5 w-3.5 mr-1" />
              全部文件
            </Button>
            
            {currentPath && (
              <>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                <div className="flex items-center gap-1">
                  {currentPath.split('/').map((part, index, arr) => (
                    <div key={index} className="flex items-center">
                      {index > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground mx-1" />}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const newPath = arr.slice(0, index + 1).join('/')
                          setCurrentPath(newPath)
                        }}
                        className="h-7 px-2"
                      >
                        {part}
                      </Button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* 快速目录切换 */}
          {directories.length > 0 && !currentPath && (
            <div className="flex flex-wrap gap-2">
              {directories.slice(0, 5).map(dir => {
                const dirName = dir.split('/').pop() || dir
                return (
                  <Button
                    key={dir}
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPath(dir)}
                    className="h-7"
                  >
                    <Folder className="h-3.5 w-3.5 mr-1" />
                    {dirName}
                  </Button>
                )
              })}
            </div>
          )}
        </div>

        {/* 文件列表 */}
        <ScrollArea className="flex-1 border rounded-md">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-muted-foreground">加载中...</div>
            </div>
          ) : processedFiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <Folder className="h-12 w-12 mb-2 opacity-50" />
              <p>没有找到文件</p>
              {acceptTypes && acceptTypes.length > 0 && (
                <p className="text-sm mt-1">
                  仅显示: {acceptTypes.join(', ')} 文件
                </p>
              )}
            </div>
          ) : (
            <div className="p-4 space-y-2">
              {processedFiles.map((file) => {
                const isSelected = selectedFileIds.has(file.id)

                return (
                  <div
                    key={file.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-accent transition-colors ${
                      isSelected ? 'border-primary bg-accent' : ''
                    }`}
                    onClick={() => toggleFileSelection(file.id)}
                  >
                    {/* 复选框 */}
                    {multiple && (
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleFileSelection(file.id)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    )}

                    {/* 文件图标 */}
                    {getFileIcon(file)}

                    {/* 文件信息 */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate">{file.displayName}</p>
                        <Badge variant="outline" className="text-xs">
                          {file.extension.toUpperCase()}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                        {file.directory && (
                          <>
                            <span className="truncate">
                              <Folder className="inline h-3 w-3 mr-1" />
                              {file.directory}
                            </span>
                            <span>•</span>
                          </>
                        )}
                        <span>{formatFileSize(file.metadata.size || 0)}</span>
                        <span>•</span>
                        <span>{new Date(file.created_at).toLocaleDateString('zh-CN')}</span>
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
