"use client"

import { useMemo, useState, useEffect } from "react"
import { Download, FileText, FileImage, FileCode, FileArchive, File, FileSpreadsheet, Presentation, Upload, Trash2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { createClient } from "@/lib/supabase/client"
import { formatDate as formatDateUtil } from "@/lib/utils/date"
import { DiskFilePickerDialog } from "@/components/disk/file-picker-dialog"
import { useToast } from "@/hooks/use-toast"

const STORAGE_BUCKET = 'documents'

// Base64 encoding/decoding functions
const encodeFileName = (str: string): string => {
  try {
    const encoded = btoa(unescape(encodeURIComponent(str)))
    return encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
  } catch (e) {
    return str
  }
}

const decodeFileName = (encoded: string): string => {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '==='.slice((base64.length + 3) % 4)
    return decodeURIComponent(escape(atob(padded)))
  } catch (e) {
    return encoded
  }
}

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

export type StorageDocument = {
  name: string  // Storage path (encoded)
  id: string
  updated_at: string
  created_at: string
  metadata: {
    size?: number
    mimetype?: string
    [key: string]: any
  }
}

type DocumentsTabProps = {
  projectId: string
  projectName?: string
}

export default function DocumentsTabStorage({ projectId, projectName = 'project' }: DocumentsTabProps) {
  const [documents, setDocuments] = useState<StorageDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [showPicker, setShowPicker] = useState(false)
  const [uploading, setUploading] = useState(false)
  const { toast } = useToast()

  // Project folder path in storage
  const projectFolder = `projects/${projectId}`

  // Load documents from storage
  const loadDocuments = async () => {
    setLoading(true)
    const supabase = createClient()
    
    try {
      const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .list(projectFolder, {
          limit: 1000,
          sortBy: { column: 'created_at', order: 'desc' }
        })

      if (error) throw error
      
      // Filter out folders (items with null id)
      const files = (data || []).filter(item => item.id !== null)
      setDocuments(files)
    } catch (error) {
      console.error('Failed to load documents:', error)
      toast({
        title: "Error",
        description: "Failed to load documents",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDocuments()
  }, [projectId])

  const sortedDocuments = useMemo(
    () =>
      [...documents].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [documents],
  )

  const formatDate = (value: string) => formatDateUtil(value)

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase()
    
    if (ext === 'pdf') return <FileText className="h-6 w-6 text-red-500" />
    if (['doc', 'docx'].includes(ext || '')) return <FileText className="h-6 w-6 text-blue-600" />
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) return <FileSpreadsheet className="h-6 w-6 text-green-600" />
    if (['ppt', 'pptx'].includes(ext || '')) return <Presentation className="h-6 w-6 text-orange-600" />
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(ext || '')) return <FileImage className="h-6 w-6 text-purple-500" />
    if (['zip', 'rar', '7z'].includes(ext || '')) return <FileArchive className="h-6 w-6 text-amber-600" />
    if (['dwg', 'dxf', 'stp', 'step', 'igs', 'iges'].includes(ext || '')) return <FileCode className="h-6 w-6 text-cyan-600" />
    return <File className="h-6 w-6 text-gray-500" />
  }

  const getDocumentType = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase()
    if (['pdf', 'doc', 'docx'].includes(ext || '')) return 'document'
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) return 'spreadsheet'
    if (['ppt', 'pptx'].includes(ext || '')) return 'presentation'
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(ext || '')) return 'image'
    if (['zip', 'rar', '7z'].includes(ext || '')) return 'archive'
    if (['dwg', 'dxf', 'stp', 'step', 'igs', 'iges'].includes(ext || '')) return 'drawing'
    return 'general'
  }

  const formatFileSize = (bytes: number | undefined) => {
    if (!bytes || bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const handleDownload = async (doc: StorageDocument) => {
    const supabase = createClient()
    const filePath = `${projectFolder}/${doc.name}`
    
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(filePath)
    
    if (error) {
      toast({
        title: "Download failed",
        description: error.message,
        variant: "destructive",
      })
      return
    }
    
    // Create download link
    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url
    a.download = extractOriginalName(doc.name)
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleDelete = async (doc: StorageDocument) => {
    if (!confirm(`Delete ${extractOriginalName(doc.name)}?`)) return
    
    const supabase = createClient()
    const filePath = `${projectFolder}/${doc.name}`
    
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([filePath])
    
    if (error) {
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive",
      })
      return
    }
    
    toast({
      title: "Success",
      description: "File deleted successfully",
    })
    
    // Reload documents
    loadDocuments()
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    
    setUploading(true)
    const supabase = createClient()
    
    for (const file of files) {
      try {
        // Generate unique filename with timestamp and encoded name
        const timestamp = Date.now()
        const randomStr = Math.random().toString(36).substring(2, 8)
        const ext = file.name.split('.').pop()
        const nameWithoutExt = file.name.replace(`.${ext}`, '')
        const encodedName = encodeFileName(nameWithoutExt)
        const fileName = ext ? `${timestamp}_${randomStr}_${encodedName}.${ext}` : `${timestamp}_${randomStr}_${encodedName}`
        const filePath = `${projectFolder}/${fileName}`
        
        // Upload file
        const { error } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(filePath, file)
        
        if (error) throw error
        
        toast({
          title: "Success",
          description: `${file.name} uploaded successfully`,
        })
      } catch (error: any) {
        toast({
          title: "Upload failed",
          description: error.message || `Failed to upload ${file.name}`,
          variant: "destructive",
        })
      }
    }
    
    setUploading(false)
    // Reload documents
    loadDocuments()
    
    // Reset input
    e.target.value = ''
  }

  const handleSelectFromDisk = async (files: any[]) => {
    setUploading(true)
    const supabase = createClient()
    
    for (const file of files) {
      try {
        // Copy file from disk to project folder
        const sourceData = await supabase.storage
          .from(STORAGE_BUCKET)
          .download(file.storagePath)
        
        if (sourceData.error) throw sourceData.error
        
        // Generate new filename for project
        const timestamp = Date.now()
        const randomStr = Math.random().toString(36).substring(2, 8)
        const ext = file.name.split('.').pop()
        const nameWithoutExt = file.name.replace(`.${ext}`, '')
        const encodedName = encodeFileName(nameWithoutExt)
        const fileName = ext ? `${timestamp}_${randomStr}_${encodedName}.${ext}` : `${timestamp}_${randomStr}_${encodedName}`
        const filePath = `${projectFolder}/${fileName}`
        
        // Upload to project folder
        const { error } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(filePath, sourceData.data)
        
        if (error) throw error
        
        toast({
          title: "Success",
          description: `${file.name} linked to project`,
        })
      } catch (error: any) {
        toast({
          title: "Link failed",
          description: error.message || `Failed to link ${file.name}`,
          variant: "destructive",
        })
      }
    }
    
    setUploading(false)
    // Reload documents
    loadDocuments()
  }

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm rounded-2xl">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Project Files</CardTitle>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPicker(true)}
                disabled={uploading}
              >
                <FileText className="h-4 w-4 mr-2" />
                Select from Disk
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => document.getElementById('file-upload')?.click()}
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload Files
              </Button>
              <input
                id="file-upload"
                type="file"
                multiple
                className="hidden"
                onChange={handleUpload}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-sm text-muted-foreground">Loading...</div>
            </div>
          ) : sortedDocuments.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <FileText className="h-10 w-10 text-muted-foreground/60" />
              <span>No documents uploaded yet.</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {sortedDocuments.map((doc) => {
                const displayName = extractOriginalName(doc.name)
                return (
                  <div
                    key={doc.id}
                    className="group relative flex flex-col p-4 rounded-xl border-0 bg-gradient-to-br from-background to-muted/30 hover:from-primary/5 hover:to-accent/20 hover:shadow-lg hover:scale-[1.03] transition-all duration-200"
                  >
                    {/* Delete button */}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute top-2 right-2 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDelete(doc)
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>

                    {/* File Icon */}
                    <div 
                      className="flex justify-center mb-3 cursor-pointer"
                      onClick={() => handleDownload(doc)}
                    >
                      <div className="p-3 rounded-2xl bg-gradient-to-br from-accent/60 to-accent/30 group-hover:from-primary/20 group-hover:to-accent/40 transition-all">
                        {getFileIcon(displayName)}
                      </div>
                    </div>

                    {/* File Name */}
                    <p 
                      className="font-medium text-sm text-center truncate mb-2 cursor-pointer" 
                      title={displayName}
                      onClick={() => handleDownload(doc)}
                    >
                      {displayName}
                    </p>

                    {/* File Info */}
                    <div className="text-xs text-muted-foreground text-center space-y-1">
                      <div>{formatFileSize(doc.metadata?.size)}</div>
                      <div>{formatDate(doc.created_at)}</div>
                      <Badge variant="outline" className="text-xs">
                        {getDocumentType(displayName)}
                      </Badge>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* File Picker Dialog */}
      <DiskFilePickerDialog
        open={showPicker}
        onOpenChange={setShowPicker}
        onSelect={handleSelectFromDisk}
        multiple={true}
        title="Select Files from Disk"
        description="Choose files to link to this project"
      />
    </div>
  )
}
