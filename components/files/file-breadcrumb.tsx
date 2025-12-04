'use client'

import { useEffect, useState } from 'react'
import { ChevronRight, Home } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

interface FileBreadcrumbProps {
  path: string
  onNavigate: (path: string) => void
}

export function FileBreadcrumb({ path, onNavigate }: FileBreadcrumbProps) {
  const segments = path.split('/').filter(Boolean)
  const [customerShortNames, setCustomerShortNames] = useState<Record<string, string>>({})

  // 加载客户简称
  useEffect(() => {
    const loadCustomerShortNames = async () => {
      if (segments.length === 0) return

      const supabase = createClient()
      
      // 获取所有客户的名称和简称映射
      const { data: customers } = await supabase
        .from('customers')
        .select('name, short_name')
      
      if (customers) {
        const mapping: Record<string, string> = {}
        customers.forEach(customer => {
          if (customer.short_name) {
            mapping[customer.name] = customer.short_name
          }
        })
        setCustomerShortNames(mapping)
      }
    }

    loadCustomerShortNames()
  }, [path])

  // 获取段的显示名称
  const getSegmentDisplayName = (segment: string, index: number) => {
    // 第一个段是客户名，尝试使用简称
    if (index === 0 && customerShortNames[segment]) {
      return customerShortNames[segment]
    }
    // 将下划线转换回空格显示（用户友好）
    return segment.replace(/_/g, ' ')
  }

  return (
    <div className="flex items-center gap-1 text-sm overflow-x-auto pb-2">
      {/* 根目录 */}
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2"
        onClick={() => onNavigate('')}
      >
        <Home className="h-4 w-4" />
      </Button>

      {segments.length > 0 && <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />}

      {/* 路径段 */}
      {segments.map((segment, index) => {
        const segmentPath = segments.slice(0, index + 1).join('/')
        const isLast = index === segments.length - 1
        const displayName = getSegmentDisplayName(segment, index)

        return (
          <div key={index} className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'h-7 px-2 font-normal',
                isLast && 'font-medium text-foreground'
              )}
              onClick={() => onNavigate(segmentPath)}
              title={index === 0 && displayName !== segment ? segment : undefined}
            >
              {displayName}
            </Button>
            {!isLast && (
              <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            )}
          </div>
        )
      })}
    </div>
  )
}
