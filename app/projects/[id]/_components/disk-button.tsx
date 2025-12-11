"use client"

import { FolderOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"

interface DiskButtonProps {
  customerName: string
  projectName: string
}

export function DiskButton({ customerName, projectName }: DiskButtonProps) {
  const router = useRouter()

  const handleOpenDisk = () => {
    // Navigate to disk with pre-selected path
    router.push(`/disk?path=${encodeURIComponent(`${customerName}/${projectName}`)}`)
  }

  return (
    <Button 
      size="sm" 
      variant="outline"
      onClick={handleOpenDisk}
      title={`Open files in disk: ${customerName}/${projectName}`}
    >
      <FolderOpen className="h-4 w-4 mr-2" />
      Disk
    </Button>
  )
}
