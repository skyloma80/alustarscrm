"use client"

import { FileList } from "@/components/disk/file-list"

export default function Home() {

  return (
    <main className="h-screen flex flex-col bg-gray-50">
      {/* 全屏文件列表 */}
      <FileList />
    </main>
  )
}
