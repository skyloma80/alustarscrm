import { MainLayout } from "@/components/layout/main-layout"
import { FilesContent } from "./_components/files-content-new"

export const metadata = {
  title: "网盘 - AlustarsCRM",
  description: "文件管理中心 - 按客户和项目分层浏览",
}

export default function FilesPage() {
  return (
    <MainLayout>
      <div className="space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">网盘</h1>
            <p className="text-muted-foreground mt-2">
              按客户和项目分层浏览和管理文件
            </p>
          </div>
        </div>

        {/* 文件管理器 */}
        <FilesContent />
      </div>
    </MainLayout>
  )
}

function FilesSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-32 rounded-lg border bg-muted animate-pulse" />
      <div className="grid grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 rounded-lg border bg-muted animate-pulse" />
        ))}
      </div>
      <div className="h-96 rounded-lg border bg-muted animate-pulse" />
    </div>
  )
}
