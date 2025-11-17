'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Search, FolderKanban, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export interface Project {
  id: string
  name: string
  project_number: string
  customer_id?: string
  customers?: {
    name: string
  } | {
    name: string
  }[]
}

interface ProjectSelectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectProject: (project: Project) => void
  selectedProjectId?: string
  title?: string
  description?: string
}

export function ProjectSelectDialog({
  open,
  onOpenChange,
  onSelectProject,
  selectedProjectId,
  title = '选择项目',
  description = '选择一个项目以关联此报价单。',
}: ProjectSelectDialogProps) {
  const [projects, setProjects] = useState<Project[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    if (open) {
      loadProjects()
      setSearchTerm('')
    }
  }, [open])

  const loadProjects = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('projects')
        .select(`
          id,
          name,
          project_number,
          customer_id,
          customers:customer_id (
            name
          )
        `)
        .order('created_at', { ascending: false })

      if (error) throw error
      setProjects(data || [])
    } catch (error) {
      console.error('Error loading projects:', error)
      setProjects([])
    } finally {
      setLoading(false)
    }
  }

  const filteredProjects = projects.filter(project => {
    const customer = Array.isArray(project.customers) 
      ? project.customers[0] 
      : project.customers
    
    return project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.project_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (customer?.name && customer.name.toLowerCase().includes(searchTerm.toLowerCase()))
  })

  const handleSelectProject = (project: Project) => {
    onSelectProject(project)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FolderKanban className="h-5 w-5" />
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="搜索项目名称、编号或客户..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Projects List */}
          <ScrollArea className="h-[400px] border rounded-lg">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <FolderKanban className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <p className="text-lg font-medium mb-1">
                  {searchTerm ? '未找到匹配的项目' : '暂无项目'}
                </p>
                <p className="text-sm">
                  {searchTerm ? '请尝试其他搜索关键词' : '请先创建项目'}
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {filteredProjects.map((project) => {
                  const customer = Array.isArray(project.customers)
                    ? project.customers[0]
                    : project.customers
                  const isSelected = project.id === selectedProjectId

                  return (
                    <div
                      key={project.id}
                      className={`p-4 hover:bg-muted cursor-pointer transition-colors ${
                        isSelected ? 'bg-muted' : ''
                      }`}
                      onClick={() => handleSelectProject(project)}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium truncate">{project.name}</h4>
                            {isSelected && (
                              <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">
                                已选
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {project.project_number}
                          </p>
                          {customer && (
                            <p className="text-sm text-muted-foreground mt-1">
                              客户: {customer.name}
                            </p>
                          )}
                        </div>
                        <FolderKanban className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </ScrollArea>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              取消
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
