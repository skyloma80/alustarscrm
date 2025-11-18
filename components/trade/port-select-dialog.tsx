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
import { Badge } from '@/components/ui/badge'
import { Search, Anchor, Ship, Plane, Truck, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export interface Port {
  id: string
  code: string
  name: string
  name_cn: string
  country: string
  country_cn: string
  city?: string
  type: 'sea_port' | 'air_port' | 'land_port'
  is_active: boolean
}

interface PortSelectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectPort: (port: Port) => void
  selectedPortCode?: string
  title?: string
  description?: string
  portType?: 'sea_port' | 'air_port' | 'land_port' | 'all'
}

export function PortSelectDialog({
  open,
  onOpenChange,
  onSelectPort,
  selectedPortCode,
  title = '选择港口',
  description = '选择装运港或目的港',
  portType = 'all',
}: PortSelectDialogProps) {
  const [ports, setPorts] = useState<Port[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(false)
  const [filterType, setFilterType] = useState<string>(portType === 'all' ? 'all' : portType)
  const supabase = createClient()

  useEffect(() => {
    if (open) {
      loadPorts()
      setSearchTerm('')
    }
  }, [open])

  const loadPorts = async () => {
    setLoading(true)
    try {
      let query = supabase
        .from('ports')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true })

      // 如果指定了港口类型，只查询该类型
      if (portType !== 'all') {
        query = query.eq('type', portType)
      }

      const { data, error } = await query

      if (error) throw error
      setPorts(data || [])
    } catch (error) {
      console.error('加载港口失败:', error)
      setPorts([])
    } finally {
      setLoading(false)
    }
  }

  const getPortIcon = (type: string) => {
    switch (type) {
      case 'sea_port':
        return <Ship className="h-4 w-4" />
      case 'air_port':
        return <Plane className="h-4 w-4" />
      case 'land_port':
        return <Truck className="h-4 w-4" />
      default:
        return <Anchor className="h-4 w-4" />
    }
  }

  const getPortTypeLabel = (type: string) => {
    switch (type) {
      case 'sea_port':
        return '海运港'
      case 'air_port':
        return '空运港'
      case 'land_port':
        return '陆运港'
      default:
        return '港口'
    }
  }

  const filteredPorts = ports.filter(port => {
    // 类型过滤
    if (filterType !== 'all' && port.type !== filterType) {
      return false
    }

    // 搜索过滤
    if (!searchTerm) return true
    
    const searchLower = searchTerm.toLowerCase()
    return (
      port.name.toLowerCase().includes(searchLower) ||
      port.name_cn.includes(searchTerm) ||
      port.code.toLowerCase().includes(searchLower) ||
      port.country.toLowerCase().includes(searchLower) ||
      port.country_cn.includes(searchTerm) ||
      (port.city && (
        port.city.toLowerCase().includes(searchLower) ||
        port.city.includes(searchTerm)
      ))
    )
  })

  const handleSelectPort = (port: Port) => {
    onSelectPort(port)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Anchor className="h-5 w-5" />
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="搜索港口名称、代码、国家、城市..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Type Filter */}
          {portType === 'all' && (
            <div className="flex gap-2">
              <Button
                variant={filterType === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('all')}
              >
                全部
              </Button>
              <Button
                variant={filterType === 'sea_port' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('sea_port')}
              >
                <Ship className="h-4 w-4 mr-1" />
                海运港
              </Button>
              <Button
                variant={filterType === 'air_port' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('air_port')}
              >
                <Plane className="h-4 w-4 mr-1" />
                空运港
              </Button>
              <Button
                variant={filterType === 'land_port' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('land_port')}
              >
                <Truck className="h-4 w-4 mr-1" />
                陆运港
              </Button>
            </div>
          )}

          {/* Ports List */}
          <ScrollArea className="h-[450px] border rounded-lg">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredPorts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Anchor className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <p className="text-lg font-medium mb-1">
                  {searchTerm ? '未找到匹配的港口' : '暂无港口数据'}
                </p>
                <p className="text-sm">
                  {searchTerm ? '请尝试其他搜索关键词' : '请联系管理员添加港口信息'}
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {filteredPorts.map((port) => {
                  const isSelected = port.code === selectedPortCode
                  const displayName = `${port.name} / ${port.name_cn}`
                  const displayLocation = port.city 
                    ? `${port.city}, ${port.country_cn}` 
                    : port.country_cn

                  return (
                    <div
                      key={port.id}
                      className={`p-4 hover:bg-muted cursor-pointer transition-colors ${
                        isSelected ? 'bg-muted border-l-4 border-primary' : ''
                      }`}
                      onClick={() => handleSelectPort(port)}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <h4 className="font-medium">{displayName}</h4>
                            <Badge variant="outline" className="text-xs">
                              {port.code}
                            </Badge>
                            {isSelected && (
                              <Badge className="text-xs">
                                已选
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                            <div className="flex items-center gap-1">
                              {getPortIcon(port.type)}
                              <span>{getPortTypeLabel(port.type)}</span>
                            </div>
                            <span>•</span>
                            <span>{displayLocation}</span>
                          </div>
                        </div>
                        <div className="flex-shrink-0">
                          {getPortIcon(port.type)}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </ScrollArea>

          {/* Result Count */}
          {!loading && filteredPorts.length > 0 && (
            <div className="text-sm text-muted-foreground text-center">
              共找到 {filteredPorts.length} 个港口
            </div>
          )}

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
