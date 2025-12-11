"use client"

import { FileList } from "@/components/disk/file-list"
import { useSearchParams } from "next/navigation"

export default function DiskPage() {
  const searchParams = useSearchParams()
  const mode = searchParams.get('mode')
  const projectId = searchParams.get('project_id')
  const returnUrl = searchParams.get('return_url')
  const path = searchParams.get('path')

  return (
    <main className="h-screen flex flex-col bg-gray-50">
      {/* 云盘文件管理 */}
      <FileList 
        mode={mode || undefined}
        projectId={projectId || undefined}
        returnUrl={returnUrl || undefined}
        initialPath={path || undefined}
      />
    </main>
  )
}
