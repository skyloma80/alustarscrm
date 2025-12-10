"use client"

import { useState, useCallback, useRef } from "react"
import { Upload, X, FolderUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/components/ui/use-toast"
import { createClient } from "@/lib/supabase/client"

const STORAGE_BUCKET = 'documents'

interface FileUploadProps {
  onUploadSuccess?: () => void
}

export function FileUpload({ onUploadSuccess }: FileUploadProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [allowOverwrite, setAllowOverwrite] = useState(false)
  const [targetDirectory, setTargetDirectory] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files)
      setSelectedFiles(prev => [...prev, ...filesArray])
      
      // 智能检测是否为文件夹
      const hasFolder = filesArray.some(file => file.webkitRelativePath)
      if (hasFolder) {
        toast({
          title: "✅ 文件夹已选择",
          description: `已选择 ${filesArray.length} 个文件，将保留文件夹结构`,
        })
      } else {
        toast({
          title: "✅ 文件已选择",
          description: `已选择 ${filesArray.length} 个文件`,
        })
      }
    }
  }

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleDrop = useCallback(async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()

    const items = e.dataTransfer.items
    const files: File[] = []

    if (items) {
      // 使用 DataTransferItem API 来处理文件夹
      const promises: Promise<void>[] = []
      
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        if (item.kind === 'file') {
          const entry = item.webkitGetAsEntry?.()
          if (entry) {
            promises.push(traverseFileTree(entry, '', files))
          } else {
            // 降级处理
            const file = item.getAsFile()
            if (file) files.push(file)
          }
        }
      }
      
      // 等待所有文件和文件夹被处理完成
      await Promise.all(promises)
    } else if (e.dataTransfer.files) {
      // 降级：直接使用 files
      files.push(...Array.from(e.dataTransfer.files))
    }

    if (files.length > 0) {
      setSelectedFiles(prev => [...prev, ...files])
      const hasFolder = files.some(file => file.webkitRelativePath && file.webkitRelativePath.includes('/'))
      toast({
        title: hasFolder ? "✅ 文件夹已拖入" : "✅ 文件已拖入",
        description: `已添加 ${files.length} 个文件${hasFolder ? '，将保留文件夹结构' : ''}`,
      })
    }
  }, [toast])

  // 递归遍历文件树
  const traverseFileTree = async (item: any, path: string, files: File[]): Promise<void> => {
    if (item.isFile) {
      return new Promise<void>((resolve) => {
        item.file((file: File) => {
          // 为文件添加相对路径
          Object.defineProperty(file, 'webkitRelativePath', {
            value: path + file.name,
            writable: false
          })
          files.push(file)
          resolve()
        })
      })
    } else if (item.isDirectory) {
      const dirReader = item.createReader()
      
      // 读取目录中的所有条目（可能需要多次调用）
      const readAllEntries = async (): Promise<any[]> => {
        const allEntries: any[] = []
        
        const readBatch = (): Promise<any[]> => {
          return new Promise((resolve) => {
            dirReader.readEntries((entries: any[]) => {
              resolve(entries)
            })
          })
        }
        
        let entries = await readBatch()
        while (entries.length > 0) {
          allEntries.push(...entries)
          entries = await readBatch()
        }
        
        return allEntries
      }
      
      const entries = await readAllEntries()
      for (const entry of entries) {
        await traverseFileTree(entry, path + item.name + '/', files)
      }
    }
  }

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const uploadFiles = async () => {
    if (selectedFiles.length === 0) return

    setUploading(true)
    setUploadProgress(0)
    const supabase = createClient()

    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i]
        
        // 将中文文件名编码为 Base64（URL-safe）
        const encodeFileName = (name: string): string => {
          try {
            // 使用 Base64 编码，并转换为 URL-safe 格式
            const base64 = btoa(unescape(encodeURIComponent(name)))
              .replace(/\+/g, '-')
              .replace(/\//g, '_')
              .replace(/=/g, '')  // 移除填充符
            return base64
          } catch (e) {
            console.error('编码文件名失败:', e)
            return 'file'
          }
        }

        // 生成安全的存储文件名：timestamp_base64编码的文件名.扩展名
        const generateStorageName = (originalName: string, index: number) => {
          const ext = originalName.split('.').pop() || ''
          const nameWithoutExt = originalName.substring(0, originalName.lastIndexOf('.')) || originalName
          const timestamp = Date.now()
          const encodedName = encodeFileName(nameWithoutExt)
          
          // 格式: timestamp_序号_base64编码.扩展名
          return ext ? `${timestamp}_${index}_${encodedName}.${ext}` : `${timestamp}_${index}_${encodedName}`
        }
        
        // 统一路径分隔符为正斜杠
        const normalizePath = (path: string) => {
          return path.replace(/\\/g, '/')  // 将反斜杠转为正斜杠
        }
        
        // 编码目录路径（支持中文目录）
        const encodeDirectoryPath = (path: string): string => {
          if (!path) return ''
          // 对路径的每个部分进行编码
          return path.split('/').map(part => {
            if (!part) return ''
            return encodeFileName(part)
          }).join('/')
        }

        // 构建文件路径和元数据
        let filePath: string
        let originalFullPath: string  // 保存原始完整路径（含中文）
        
        if (file.webkitRelativePath) {
          // 文件夹上传：保留文件夹结构
          const storageName = generateStorageName(file.name, i)
          originalFullPath = file.webkitRelativePath
          
          // 从 webkitRelativePath 提取目录路径
          const normalizedRelativePath = normalizePath(file.webkitRelativePath)
          const pathParts = normalizedRelativePath.split('/')
          const folderPath = pathParts.slice(0, -1).join('/')  // 去掉文件名，保留目录路径
          
          // 编码目录路径
          const encodedFolderPath = folderPath ? encodeDirectoryPath(folderPath) : ''
          
          // 如果指定了目标目录，添加到路径前面
          if (targetDirectory.trim()) {
            const normalizedTarget = normalizePath(targetDirectory.trim())
              .replace(/\/+$/g, '')
            const encodedTarget = encodeDirectoryPath(normalizedTarget)
            filePath = encodedFolderPath 
              ? `${encodedTarget}/${encodedFolderPath}/${storageName}`
              : `${encodedTarget}/${storageName}`
          } else {
            filePath = encodedFolderPath ? `${encodedFolderPath}/${storageName}` : storageName
          }
        } else {
          // 单文件上传：使用 timestamp_序号 命名
          const storageName = generateStorageName(file.name, i)
          originalFullPath = file.name
          
          // 如果指定了目标目录，上传到该目录（编码）
          if (targetDirectory.trim()) {
            const normalizedTarget = normalizePath(targetDirectory.trim())
              .replace(/\/+$/g, '')
            const encodedTarget = encodeDirectoryPath(normalizedTarget)
            filePath = `${encodedTarget}/${storageName}`
          } else {
            filePath = storageName
          }
        }

        const { error } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(filePath, file, {
            upsert: allowOverwrite,
            contentType: file.type,
            cacheControl: '3600'
            // 不再需要 metadata，文件名中已包含所有信息
          })

        if (error) {
          // 继续上传其他文件而不是完全失败
          const errorObj = error as any
          const errorMessage = errorObj?.message || String(error)
          const statusCode = errorObj?.statusCode || errorObj?.status
          
          // 文件已存在 - 静默跳过或仅在控制台记录
          if (statusCode === '409' || statusCode === 409 || errorMessage.toLowerCase().includes('already exists')) {
            console.log(`文件已存在，跳过: ${filePath}`)
            // 不显示 toast，只记录日志
          } else if (statusCode === '504' || statusCode === 504 || errorMessage.toLowerCase().includes('timeout')) {
            // 超时错误 - 可能是文件太大或网络慢
            console.error(`上传超时: ${filePath}`)
            toast({
              title: "上传超时",
              description: `文件 ${file.name} 上传超时，可能文件太大或网络较慢`,
              variant: "destructive",
            })
          } else if (statusCode === '500' || statusCode === 500) {
            // 服务器错误 - 可能是文件名太长
            console.error(`服务器错误: ${filePath}`)
            toast({
              title: "服务器错误",
              description: `文件 ${file.name} 上传失败，可能文件名过长或服务器问题`,
              variant: "destructive",
            })
          } else {
            // 其他错误显示提示
            console.error(`上传文件 ${filePath} 失败:`, error)
            toast({
              title: "上传失败",
              description: `${file.name}: ${errorMessage}`,
              variant: "destructive",
            })
          }
        }

        setUploadProgress(Math.round(((i + 1) / selectedFiles.length) * 100))
      }

      toast({
        title: "上传成功",
        description: `成功上传 ${selectedFiles.length} 个文件`,
      })

      setSelectedFiles([])
      setUploadProgress(0)
      onUploadSuccess?.()
    } catch (error) {
      console.error('Upload error:', error)
      toast({
        title: "上传失败",
        description: error instanceof Error ? error.message : "文件上传时发生错误",
        variant: "destructive",
      })
    } finally {
      setUploading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>上传文件</CardTitle>
        <CardDescription>
          🎯 智能识别文件或文件夹 • 自动检测并保留目录结构
          <br />
          <span className="text-xs text-green-600">
            ✅ 完美支持中文！文件名和目录名都采用 Base64 编码存储，显示和下载时自动解码恢复原始中文名称。
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 文件输入 */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileSelect}
          className="hidden"
          disabled={uploading}
        />

        {/* 目标目录输入 */}
        <div className="space-y-2">
          <label htmlFor="targetDirectory" className="text-sm font-medium text-gray-700">
            目标目录（可选）
          </label>
          <div className="flex gap-2">
            <input
              id="targetDirectory"
              type="text"
              value={targetDirectory}
              onChange={(e) => {
                // 自动清理路径：反斜杠转正斜杠，多个斜杠替换为单个
                let value = e.target.value
                  .replace(/\\/g, '/')        // 反斜杠转正斜杠
                  .replace(/\/+/g, '/')       // 多个斜杠替换为单个
                  .replace(/^\/+/g, '')       // 移除开头的斜杠（但保留结尾，允许继续输入）
                setTargetDirectory(value)
              }}
              placeholder="支持中文：文档/2024/报告 或 images/产品图片"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
              disabled={uploading}
            />
            {targetDirectory && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTargetDirectory('')}
                disabled={uploading}
                className="shrink-0"
              >
                清除
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="text-xs text-gray-500">快捷:</span>
            {['images', 'documents', 'videos', 'archives', '文档', '图片', '视频'].map((dir) => (
              <button
                key={dir}
                onClick={() => setTargetDirectory(dir)}
                disabled={uploading}
                className="text-xs px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded transition-colors disabled:opacity-50"
              >
                {dir}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500">
            💡 留空则上传到根目录。<strong>支持中文和多级目录</strong>（如 文档/2024/报告），目录不存在会自动创建
          </p>
        </div>

        {/* 上传按钮区域 */}
        <div
          onClick={() => fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 hover:bg-blue-50/30 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-center gap-3 mb-3">
            <Upload className="h-12 w-12 text-gray-400" />
            <FolderUp className="h-12 w-12 text-blue-400" />
          </div>
          <p className="text-base text-gray-700 font-medium mb-1">
            点击选择文件 或 拖拽文件/文件夹
          </p>
          <p className="text-sm text-gray-500">
            💡 <strong>点击</strong>=多文件 • <strong>拖拽</strong>=文件+文件夹（保留结构）
          </p>
        </div>

        {selectedFiles.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-medium text-sm">已选择 {selectedFiles.length} 个文件:</h3>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {selectedFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between bg-gray-50 p-2 rounded"
                >
                  <div className="flex-1 min-w-0">
                    <span className="text-sm truncate block">
                      {file.webkitRelativePath || file.name}
                    </span>
                    {file.webkitRelativePath && (
                      <span className="text-xs text-blue-600">📁 来自文件夹</span>
                    )}
                  </div>
                  <span className="text-xs text-gray-500 mx-2">
                    {(file.size / 1024).toFixed(1)} KB
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile(index)}
                    disabled={uploading}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {uploading && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>上传中...</span>
              <span>{uploadProgress}%</span>
            </div>
            <Progress value={uploadProgress} />
          </div>
        )}

        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            id="allowOverwrite"
            checked={allowOverwrite}
            onChange={(e) => setAllowOverwrite(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-2 focus:ring-primary"
            disabled={uploading}
          />
          <label htmlFor="allowOverwrite" className="text-sm text-gray-600 cursor-pointer">
            覆盖已存在的同名文件
          </label>
        </div>

        <Button
          onClick={uploadFiles}
          disabled={selectedFiles.length === 0 || uploading}
          className="w-full"
        >
          {uploading ? "上传中..." : `上传 ${selectedFiles.length} 个文件`}
        </Button>
      </CardContent>
    </Card>
  )
}
