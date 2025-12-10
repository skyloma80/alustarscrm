'use client'

/**
 * 产品查看文件按钮（客户端组件）
 * 用于服务端产品详情页
 */

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { FolderOpen } from 'lucide-react'

interface ViewFilesButtonProps {
  productName: string
  projectName?: string
  customerName?: string
}

export function ViewFilesButton({ 
  productName, 
  projectName, 
  customerName 
}: ViewFilesButtonProps) {
  const router = useRouter()

  const handleViewFiles = () => {
    // 如果有项目和客户信息，跳转到网盘
    if (customerName && projectName) {
      router.push(
        `/files?customer=${encodeURIComponent(customerName)}&project=${encodeURIComponent(projectName)}&type=products&entity=${encodeURIComponent(productName)}`
      )
    } else {
      // 如果没有项目关联，提示用户
      alert('该产品未关联到任何项目，无法查看文件。')
    }
  }

  return (
    <Button
      variant="outline"
      onClick={handleViewFiles}
      className="flex items-center gap-2"
    >
      <FolderOpen className="h-4 w-4" />
      查看文件
    </Button>
  )
}
