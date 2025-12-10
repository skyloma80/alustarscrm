"use client"

import { FileList } from "@/components/disk/file-list"

export default function DiskPage() {

  return (
    <main className="h-screen flex flex-col bg-gray-50">
      {/* 云盘文件管理 */}
      <FileList />
    </main>
  )
}
