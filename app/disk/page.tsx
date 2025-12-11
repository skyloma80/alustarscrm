"use client"

import { FileList } from "@/components/disk/file-list"
import { useSearchParams } from "next/navigation"
import { Suspense } from "react"

// 将使用 searchParams 的逻辑分离到子组件
function DiskContent() {
  const searchParams = useSearchParams()
  const mode = searchParams.get('mode')
  const projectId = searchParams.get('project_id')
  const returnUrl = searchParams.get('return_url')
  const path = searchParams.get('path')

  return (
    <FileList 
      mode={mode || undefined}
      projectId={projectId || undefined}
      returnUrl={returnUrl || undefined}
      initialPath={path || undefined}
    />
  )
}

export default function DiskPage() {
  return (
    <main className="h-screen flex flex-col bg-gray-50">
      {/* 云盘文件管理 */}
      <Suspense fallback={
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">加载中...</p>
          </div>
        </div>
      }>
        <DiskContent />
      </Suspense>
    </main>
  )
}
