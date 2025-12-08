'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MainLayout } from '@/components/layout/main-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Plus, 
  Search, 
  Edit, 
  Eye, 
  Trash2,
  Truck,
  Star,
  MapPin,
  Phone,
  Mail,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface LogisticsProvider {
  id: string
  company_name: string
  company_code: string
  short_name: string
  contact_person: string
  email: string
  phone: string
  mobile: string
  address: string
  service_types: string[]
  service_areas: string[]
  rating: number
  review_count: number
  total_orders: number
  on_time_rate: number
  status: string
  is_preferred: boolean
  tags: string[]
  created_at: string
}

export default function LogisticsProvidersPage() {
  const [providers, setProviders] = useState<LogisticsProvider[]>([])
  const [filteredProviders, setFilteredProviders] = useState<LogisticsProvider[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    loadProviders()
    
    // 实时订阅数据变化（可选）
    const channel = supabase
      .channel('logistics_providers_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'logistics_providers' },
        () => {
          console.log('Data changed, reloading...')
          loadProviders()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  useEffect(() => {
    filterProviders()
  }, [providers, searchTerm, statusFilter])

  async function loadProviders() {
    try {
      setLoading(true)
      let query = supabase
        .from('logistics_providers')
        .select('*')
        .order('rating', { ascending: false })

      const { data, error } = await query

      if (error) throw error
      
      setProviders(data || [])
    } catch (error) {
      console.error('Error loading providers:', error)
    } finally {
      setLoading(false)
    }
  }

  function filterProviders() {
    let filtered = [...providers]

    // 状态筛选
    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(p => p.status === statusFilter)
    }

    // 搜索筛选
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(p => 
        p.company_name?.toLowerCase().includes(term) ||
        p.company_code?.toLowerCase().includes(term) ||
        p.contact_person?.toLowerCase().includes(term) ||
        p.email?.toLowerCase().includes(term)
      )
    }

    setFilteredProviders(filtered)
  }

  async function handleDelete(id: string) {
    if (!confirm('确定要删除这个物流服务商吗？')) return

    try {
      const { error } = await supabase
        .from('logistics_providers')
        .delete()
        .eq('id', id)

      if (error) throw error

      // 刷新列表
      loadProviders()
    } catch (error) {
      console.error('Error deleting provider:', error)
      alert('删除失败，请重试')
    }
  }

  function getStatusBadge(status: string) {
    const variants: Record<string, 'default' | 'secondary' | 'destructive'> = {
      ACTIVE: 'default',
      INACTIVE: 'secondary',
      SUSPENDED: 'destructive',
    }
    
    const labels: Record<string, string> = {
      ACTIVE: '活跃',
      INACTIVE: '未激活',
      SUSPENDED: '暂停',
    }

    return (
      <Badge variant={variants[status] || 'secondary'}>
        {labels[status] || status}
      </Badge>
    )
  }

  return (
    <MainLayout>
      <div className="container mx-auto py-6 space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Truck className="h-8 w-8 text-primary" />
              物流服务商管理
            </h1>
            <p className="text-muted-foreground mt-1">
              管理国内运输、仓储、装卸等物流服务供应商
            </p>
          </div>
          <Link href="/service-providers/logistics/new">
            <Button size="lg">
              <Plus className="mr-2 h-4 w-4" />
              新增服务商
            </Button>
          </Link>
        </div>

        {/* 统计卡片 */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">总服务商</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{providers.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">活跃服务商</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {providers.filter(p => p.status === 'ACTIVE').length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">优选服务商</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {providers.filter(p => p.is_preferred).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">平均评分</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {providers.length > 0 
                  ? (providers.reduce((sum, p) => sum + (p.rating || 0), 0) / providers.length).toFixed(1)
                  : '0.0'
                }
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 筛选和搜索 */}
        <Card>
          <CardHeader>
            <CardTitle>服务商列表</CardTitle>
            <CardDescription>
              共 {filteredProviders.length} 个服务商
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Search & Filters */}
            <div className="pb-6 mb-6 border-b">
              <div className="flex flex-col sm:flex-row gap-4">
              {/* 搜索框 */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="搜索公司名称、代码、联系人、邮箱..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* 状态筛选 */}
              <div className="flex gap-2">
                <Button
                  variant={statusFilter === 'ALL' ? 'default' : 'outline'}
                  onClick={() => setStatusFilter('ALL')}
                  size="sm"
                >
                  全部
                </Button>
                <Button
                  variant={statusFilter === 'ACTIVE' ? 'default' : 'outline'}
                  onClick={() => setStatusFilter('ACTIVE')}
                  size="sm"
                >
                  活跃
                </Button>
                <Button
                  variant={statusFilter === 'INACTIVE' ? 'default' : 'outline'}
                  onClick={() => setStatusFilter('INACTIVE')}
                  size="sm"
                >
                  未激活
                </Button>
              </div>
              </div>
            </div>

            {/* Table */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <p className="text-muted-foreground mt-2">Loading...</p>
              </div>
            ) : filteredProviders.length === 0 ? (
              <div className="text-center py-12">
                <Truck className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                <p className="text-lg font-medium">没有找到符合条件的服务商</p>
                <p className="text-sm text-muted-foreground mt-1">尝试调整搜索条件或筛选器</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>公司信息</TableHead>
                      <TableHead>联系方式</TableHead>
                      <TableHead>服务类型</TableHead>
                      <TableHead>评价</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProviders.map((provider) => (
                      <TableRow key={provider.id}>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-start gap-2">
                              <div className="flex-1">
                                <div className="font-medium">{provider.company_name}</div>
                                <div className="text-sm text-muted-foreground mt-0.5">
                                  {provider.company_code}
                                </div>
                              </div>
                              {provider.is_preferred && (
                                <div className="flex-shrink-0" title="优选服务商">
                                  <Star className="h-4 w-4 fill-amber-400 text-amber-400 mt-0.5" />
                                </div>
                              )}
                            </div>
                            {provider.address && (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin className="h-3 w-3" />
                                {provider.address}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1 text-sm">
                            <div>{provider.contact_person}</div>
                            {provider.phone && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Phone className="h-3 w-3" />
                                {provider.phone}
                              </div>
                            )}
                            {provider.email && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Mail className="h-3 w-3" />
                                {provider.email}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {provider.service_types?.slice(0, 3).map((type, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {type}
                              </Badge>
                            ))}
                            {provider.service_types?.length > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{provider.service_types.length - 3}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                              <span className="font-medium">{provider.rating || 0}</span>
                              <span className="text-xs text-muted-foreground">
                                ({provider.review_count || 0})
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              订单: {provider.total_orders || 0}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            {getStatusBadge(provider.status)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/service-providers/logistics/${provider.id}`)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/service-providers/logistics/${provider.id}/edit`)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(provider.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
