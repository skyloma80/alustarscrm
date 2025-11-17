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
import { Search, FileText, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { ScrollArea } from '@/components/ui/scroll-area'

interface TermsSelectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectTerms: (terms: string) => void
  title?: string
  description?: string
}

export function TermsSelectDialog({
  open,
  onOpenChange,
  onSelectTerms,
  title = '选择条款模板',
  description = '从历史报价单中选择常用的条款与条件，选中后可继续编辑。',
}: TermsSelectDialogProps) {
  const [termsList, setTermsList] = useState<string[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    if (open) {
      loadTerms()
      setSearchTerm('')
    }
  }, [open])

  const loadTerms = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('quotations')
        .select('terms')
        .not('terms', 'is', null)
        .not('terms', 'eq', '')
        .order('created_at', { ascending: false })

      if (error) throw error

      // 去重
      const uniqueTerms = Array.from(
        new Set(data?.map(item => item.terms).filter(Boolean) || [])
      )
      setTermsList(uniqueTerms)
    } catch (error) {
      console.error('Error loading terms:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredTerms = termsList.filter(terms =>
    terms.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleSelectTerms = (terms: string) => {
    onSelectTerms(terms)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="搜索条款内容..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Terms List */}
          <ScrollArea className="h-[400px] border rounded-lg">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredTerms.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <p className="text-lg font-medium mb-1">
                  {searchTerm ? '未找到匹配的条款' : '暂无历史条款'}
                </p>
                <p className="text-sm">
                  {searchTerm ? '请尝试其他搜索关键词' : '创建报价单后，条款将显示在这里'}
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {filteredTerms.map((terms, index) => (
                  <div
                    key={index}
                    className="p-4 hover:bg-muted cursor-pointer transition-colors"
                    onClick={() => handleSelectTerms(terms)}
                  >
                    <div className="flex items-start gap-3">
                      <FileText className="h-5 w-5 text-muted-foreground mt-1 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm whitespace-pre-wrap break-words">
                          {terms}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <div className="flex justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              取消
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
