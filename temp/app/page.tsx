"use client"

import { FileUpload } from "@/components/file-upload"
import { FileList } from "@/components/file-list"
import { useState } from "react"

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0)

  const handleUploadSuccess = () => {
    setRefreshKey(prev => prev + 1)
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Supabase 文件上传 Demo
          </h1>
          <p className="text-lg text-gray-600">
            使用 Supabase Storage 实现的文件上传和管理功能
          </p>
        </div>

        <div className="space-y-8">
          <FileUpload onUploadSuccess={handleUploadSuccess} />
          <FileList key={refreshKey} />
        </div>
      </div>
    </main>
  )
}
