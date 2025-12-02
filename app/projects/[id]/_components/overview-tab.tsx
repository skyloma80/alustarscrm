"use client"

import { useMemo, useState } from "react"
import { Download, FileText, FileImage, FileCode, FileArchive, File, FileSpreadsheet, Presentation } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { createClient } from "@/lib/supabase/client"
import { formatDate as formatDateUtil } from "@/lib/utils/date"

type Project = {
  id: string
  project_number: string
  name: string
  customer_id: string
  customer_name: string
  expected_close_date: string | null
  notes: string | null
}

type Customer = {
  id: string
  name: string
  email: string | null
  phone: string | null
  primary_contact: string | null
} | null

type ProjectDocument = {
  id: string
  name: string
  size: string
  uploadedAt: string
  downloadUrl?: string
}

type OverviewTabProps = {
  project: Project
  customer: Customer
  projectId: string
  documents?: ProjectDocument[]
}

export default function OverviewTab({ project, customer, projectId, documents: initialDocuments = [] }: OverviewTabProps) {
  const [documents] = useState(initialDocuments)

  const sortedDocuments = useMemo(
    () =>
      [...documents].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()),
    [documents],
  )

  const formatDate = (value: string) => formatDateUtil(value)

  const getFileIcon = (file: ProjectDocument) => {
    const ext = file.name.split('.').pop()?.toLowerCase()
    
    // PDF
    if (ext === 'pdf') {
      return <FileText className="h-6 w-6 text-red-500" />
    }
    // Word
    if (['doc', 'docx'].includes(ext || '')) {
      return <FileText className="h-6 w-6 text-blue-600" />
    }
    // Excel
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) {
      return <FileSpreadsheet className="h-6 w-6 text-green-600" />
    }
    // PPT
    if (['ppt', 'pptx'].includes(ext || '')) {
      return <Presentation className="h-6 w-6 text-orange-600" />
    }
    // 图片
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(ext || '')) {
      return <FileImage className="h-6 w-6 text-purple-500" />
    }
    // 压缩包
    if (['zip', 'rar', '7z'].includes(ext || '')) {
      return <FileArchive className="h-6 w-6 text-amber-600" />
    }
    // CAD/工程图
    if (['dwg', 'dxf', 'stp', 'step', 'igs', 'iges'].includes(ext || '')) {
      return <FileCode className="h-6 w-6 text-cyan-600" />
    }
    // 默认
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

  const handleDownload = async (doc: ProjectDocument) => {
    if (!doc.downloadUrl) {
      const supabase = createClient()
      const { data: fileRow } = await supabase
        .from("files")
        .select("path")
        .eq("id", doc.id)
        .single()
      
      if (fileRow) {
        const { data: signedUrlData } = await supabase.storage
          .from("documents")
          .createSignedUrl(fileRow.path, 3600)
        
        if (signedUrlData?.signedUrl) {
          window.open(signedUrlData.signedUrl, "_blank")
        }
      }
    } else {
      window.open(doc.downloadUrl, "_blank")
    }
  }

  return (
    <div className="space-y-6">
      {/* 项目信息和客户信息 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Project Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                <div>
                  <div className="text-xs text-muted-foreground">Project Number</div>
                  <div className="mt-1 font-medium">{project.project_number}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Expected Close Date</div>
                  <div className="mt-1">
                    {project.expected_close_date ? new Date(project.expected_close_date).toLocaleDateString() : "—"}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Project Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-muted-foreground whitespace-pre-line">
                {project.notes || "No description"}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Customer Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <div className="text-xs text-muted-foreground">Company Name</div>
                  <div className="mt-1 font-medium">{project.customer_name}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Contact Person</div>
                  <div className="mt-1">{customer?.primary_contact || "—"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Email</div>
                  <div className="mt-1">{customer?.email || "—"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Phone</div>
                  <div className="mt-1">{customer?.phone || "—"}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 文档管理 */}
      <div className="space-y-4">
        <Card className="border-0 shadow-sm rounded-2xl">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Project Documents</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {sortedDocuments.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                <FileText className="h-10 w-10 text-muted-foreground/60" />
                <span>No documents</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {sortedDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    className="group relative flex flex-col p-4 rounded-xl border-0 bg-gradient-to-br from-background to-muted/30 hover:from-primary/5 hover:to-accent/20 hover:shadow-lg hover:scale-[1.03] transition-all duration-200 cursor-pointer"
                    onClick={() => handleDownload(doc)}
                  >
                    <div className="flex justify-center mb-3">
                      <div className="p-3 rounded-2xl bg-gradient-to-br from-accent/60 to-accent/30 group-hover:from-primary/20 group-hover:to-accent/40 transition-all">
                        {getFileIcon(doc)}
                      </div>
                    </div>
                    <p className="font-medium text-sm text-center truncate mb-2" title={doc.name}>
                      {doc.name}
                    </p>
                    <div className="text-xs text-muted-foreground text-center space-y-1">
                      <div>{doc.size}</div>
                      <div>{formatDate(doc.uploadedAt)}</div>
                      <Badge variant="outline" className="text-xs">
                        {getDocumentType(doc.name)}
                      </Badge>
                    </div>
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="secondary"
                        size="icon"
                        className="h-8 w-8 rounded-xl shadow-md hover:shadow-lg"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDownload(doc)
                        }}
                        title="Download"
                      >
                        <Download className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function formatFileSize(bytes: number): string {
  if (!bytes || bytes < 0) return "0 B"
  const units = ["B", "KB", "MB", "GB", "TB"]
  const base = Math.log(bytes) / Math.log(1024)
  const index = Math.floor(base)
  const value = bytes / Math.pow(1024, index)
  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`
}


