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
  Plane,
  Star,
  MapPin,
  Phone,
  Mail,
  Award,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface FreightForwarder {
  id: string
  company_name: string
  company_code: string
  short_name: string
  contact_person: string
  email: string
  phone: string
  mobile: string
  address: string
  nvocc_license: string
  iata_code: string
  shipping_lines: string[]
  airlines: string[]
  service_routes: string[]
  has_customs_clearance: boolean
  has_warehouse: boolean
  has_insurance: boolean
  rating: number
  review_count: number
  total_shipments: number
  on_time_rate: number
  status: string
  is_preferred: boolean
  tags: string[]
  created_at: string
}

export default function FreightForwardersPage() {
  const [forwarders, setForwarders] = useState<FreightForwarder[]>([])
  const [filteredForwarders, setFilteredForwarders] = useState<FreightForwarder[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    loadForwarders()
    
    const channel = supabase
      .channel('freight_forwarders_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'freight_forwarders' },
        () => {
          console.log('Data changed, reloading...')
          loadForwarders()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  useEffect(() => {
    filterForwarders()
  }, [forwarders, searchTerm, statusFilter])

  async function loadForwarders() {
    try {
      setLoading(true)
      let query = supabase
        .from('freight_forwarders')
        .select('*')
        .order('rating', { ascending: false })

      const { data, error } = await query

      if (error) throw error
      
      setForwarders(data || [])
    } catch (error) {
      console.error('Error loading forwarders:', error)
    } finally {
      setLoading(false)
    }
  }

  function filterForwarders() {
    let filtered = [...forwarders]

    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(f => f.status === statusFilter)
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(f => 
        f.company_name?.toLowerCase().includes(term) ||
        f.company_code?.toLowerCase().includes(term) ||
        f.nvocc_license?.toLowerCase().includes(term) ||
        f.iata_code?.toLowerCase().includes(term) ||
        f.contact_person?.toLowerCase().includes(term) ||
        f.email?.toLowerCase().includes(term)
      )
    }

    setFilteredForwarders(filtered)
  }

  async function handleDelete(id: string) {
    if (!confirm('确定要删除这个国际货代吗？')) return

    try {
      const { error } = await supabase
        .from('freight_forwarders')
        .delete()
        .eq('id', id)

      if (error) throw error
      loadForwarders()
    } catch (error) {
      console.error('Error deleting forwarder:', error)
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Plane className="h-8 w-8 text-primary" />
              国际货代管理
            </h1>
            <p className="text-muted-foreground mt-1">
              管理国际运输、报关等服务的货运代理公司
            </p>
          </div>
          <Link href="/service-providers/freight/new">
            <Button size="lg">
              <Plus className="mr-2 h-4 w-4" />
              新增国际货代
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">总货代数</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{forwarders.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">活跃货代</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {forwarders.filter(f => f.status === 'ACTIVE').length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">优选货代</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {forwarders.filter(f => f.is_preferred).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">平均准时率</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {forwarders.length > 0 
                  ? (forwarders.reduce((sum, f) => sum + (f.on_time_rate || 0), 0) / forwarders.length).toFixed(1)
                  : '0.0'
                }%
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>国际货代列表</CardTitle>
            <CardDescription>
              共 {filteredForwarders.length} 个国际货代
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Search & Filters */}
            <div className="pb-6 mb-6 border-b">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="搜索货代名称、代码、NVOCC、IATA、联系人..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>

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
            ) : filteredForwarders.length === 0 ? (
              <div className="text-center py-12">
                <Plane className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                <p className="text-lg font-medium">没有找到符合条件的国际货代</p>
                <p className="text-sm text-muted-foreground mt-1">尝试调整搜索条件或筛选器</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>货代信息</TableHead>
                      <TableHead>联系方式</TableHead>
                      <TableHead>资质与航线</TableHead>
                      <TableHead>评价</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredForwarders.map((forwarder) => (
                      <TableRow key={forwarder.id}>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-start gap-2">
                              <div className="flex-1">
                                <div className="font-medium">{forwarder.company_name}</div>
                                <div className="text-sm text-muted-foreground mt-0.5">
                                  {forwarder.company_code}
                                </div>
                              </div>
                              {forwarder.is_preferred && (
                                <div className="flex-shrink-0" title="优选货代">
                                  <Star className="h-4 w-4 fill-amber-400 text-amber-400 mt-0.5" />
                                </div>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {forwarder.nvocc_license && (
                                <div className="flex items-center gap-1 text-xs text-blue-600">
                                  <Award className="h-3 w-3" />
                                  NVOCC: {forwarder.nvocc_license}
                                </div>
                              )}
                              {forwarder.iata_code && (
                                <div className="flex items-center gap-1 text-xs text-green-600">
                                  <Award className="h-3 w-3" />
                                  IATA: {forwarder.iata_code}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1 text-sm">
                            <div>{forwarder.contact_person}</div>
                            {forwarder.phone && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Phone className="h-3 w-3" />
                                {forwarder.phone}
                              </div>
                            )}
                            {forwarder.email && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Mail className="h-3 w-3" />
                                {forwarder.email}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-2">
                            {forwarder.shipping_lines?.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                <span className="text-xs text-muted-foreground">船司:</span>
                                {forwarder.shipping_lines.slice(0, 2).map((line, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs">
                                    {line}
                                  </Badge>
                                ))}
                                {forwarder.shipping_lines.length > 2 && (
                                  <Badge variant="outline" className="text-xs">
                                    +{forwarder.shipping_lines.length - 2}
                                  </Badge>
                                )}
                              </div>
                            )}
                            {forwarder.airlines?.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                <span className="text-xs text-muted-foreground">航司:</span>
                                {forwarder.airlines.slice(0, 2).map((airline, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs">
                                    {airline}
                                  </Badge>
                                ))}
                                {forwarder.airlines.length > 2 && (
                                  <Badge variant="outline" className="text-xs">
                                    +{forwarder.airlines.length - 2}
                                  </Badge>
                                )}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                              <span className="font-medium">{forwarder.rating || 0}</span>
                              <span className="text-xs text-muted-foreground">
                                ({forwarder.review_count || 0})
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              准时率: {forwarder.on_time_rate || 0}%
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            {getStatusBadge(forwarder.status)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/service-providers/freight/${forwarder.id}`)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/service-providers/freight/${forwarder.id}/edit`)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(forwarder.id)}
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
