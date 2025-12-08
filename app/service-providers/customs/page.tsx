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
  Anchor,
  Star,
  MapPin,
  Phone,
  Mail,
  Award,
  FileCheck,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface CustomsBroker {
  id: string
  broker_name: string
  broker_code: string
  short_name: string
  contact_person: string
  email: string
  phone: string
  mobile: string
  address: string
  customs_code: string
  aeo_certification: string
  service_ports: string[]
  service_types: string[]
  licensed_products: string[]
  has_eport: boolean
  has_customs_system: boolean
  rating: number
  review_count: number
  total_declarations: number
  clearance_time_avg: number
  status: string
  is_preferred: boolean
  tags: string[]
  created_at: string
}

export default function CustomsBrokersPage() {
  const [brokers, setBrokers] = useState<CustomsBroker[]>([])
  const [filteredBrokers, setFilteredBrokers] = useState<CustomsBroker[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    loadBrokers()
    
    const channel = supabase
      .channel('customs_brokers_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'customs_brokers' },
        () => {
          console.log('Data changed, reloading...')
          loadBrokers()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  useEffect(() => {
    filterBrokers()
  }, [brokers, searchTerm, statusFilter])

  async function loadBrokers() {
    try {
      setLoading(true)
      let query = supabase
        .from('customs_brokers')
        .select('*')
        .order('rating', { ascending: false })

      const { data, error } = await query

      if (error) throw error
      
      setBrokers(data || [])
    } catch (error) {
      console.error('Error loading brokers:', error)
    } finally {
      setLoading(false)
    }
  }

  function filterBrokers() {
    let filtered = [...brokers]

    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(b => b.status === statusFilter)
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(b => 
        b.broker_name?.toLowerCase().includes(term) ||
        b.broker_code?.toLowerCase().includes(term) ||
        b.customs_code?.toLowerCase().includes(term) ||
        b.contact_person?.toLowerCase().includes(term) ||
        b.email?.toLowerCase().includes(term)
      )
    }

    setFilteredBrokers(filtered)
  }

  async function handleDelete(id: string) {
    if (!confirm('确定要删除这个报关行吗？')) return

    try {
      const { error } = await supabase
        .from('customs_brokers')
        .delete()
        .eq('id', id)

      if (error) throw error
      loadBrokers()
    } catch (error) {
      console.error('Error deleting broker:', error)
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
              <Anchor className="h-8 w-8 text-primary" />
              报关行管理
            </h1>
            <p className="text-muted-foreground mt-1">
              管理报关、商检等服务的报关公司
            </p>
          </div>
          <Link href="/service-providers/customs/new">
            <Button size="lg">
              <Plus className="mr-2 h-4 w-4" />
              新增报关行
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">总报关行数</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{brokers.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">活跃报关行</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {brokers.filter(b => b.status === 'ACTIVE').length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">优选报关行</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {brokers.filter(b => b.is_preferred).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">平均通关时间</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {brokers.length > 0 
                  ? (brokers.reduce((sum, b) => sum + (b.clearance_time_avg || 0), 0) / brokers.length).toFixed(1)
                  : '0.0'
                }h
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>报关行列表</CardTitle>
            <CardDescription>
              共 {filteredBrokers.length} 个报关行
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Search & Filters */}
            <div className="pb-6 mb-6 border-b">
              <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="搜索报关行名称、代码、海关代码、联系人..."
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
            ) : filteredBrokers.length === 0 ? (
              <div className="text-center py-12">
                <FileCheck className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                <p className="text-lg font-medium">没有找到符合条件的报关行</p>
                <p className="text-sm text-muted-foreground mt-1">尝试调整搜索条件或筛选器</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>报关行信息</TableHead>
                      <TableHead>联系方式</TableHead>
                      <TableHead>服务港口</TableHead>
                      <TableHead>评价</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredBrokers.map((broker) => (
                      <TableRow key={broker.id}>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-start gap-2">
                              <div className="flex-1">
                                <div className="font-medium">{broker.broker_name}</div>
                                <div className="text-sm text-muted-foreground mt-0.5">
                                  {broker.broker_code}
                                </div>
                              </div>
                              {broker.is_preferred && (
                                <div className="flex-shrink-0" title="优选报关行">
                                  <Star className="h-4 w-4 fill-amber-400 text-amber-400 mt-0.5" />
                                </div>
                              )}
                            </div>
                            {broker.customs_code && (
                              <div className="flex items-center gap-1 text-xs text-blue-600">
                                <Award className="h-3 w-3" />
                                海关代码: {broker.customs_code}
                              </div>
                            )}
                            {broker.has_eport && (
                              <div className="flex items-center gap-1 text-xs text-green-600">
                                <Award className="h-3 w-3" />
                                电子口岸
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1 text-sm">
                            <div>{broker.contact_person}</div>
                            {broker.phone && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Phone className="h-3 w-3" />
                                {broker.phone}
                              </div>
                            )}
                            {broker.email && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Mail className="h-3 w-3" />
                                {broker.email}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {broker.service_ports?.slice(0, 3).map((port, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {port}
                              </Badge>
                            ))}
                            {broker.service_ports?.length > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{broker.service_ports.length - 3}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                              <span className="font-medium">{broker.rating || 0}</span>
                              <span className="text-xs text-muted-foreground">
                                ({broker.review_count || 0})
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              通关: {broker.clearance_time_avg || 0}h
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            {getStatusBadge(broker.status)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/service-providers/customs/${broker.id}`)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/service-providers/customs/${broker.id}/edit`)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(broker.id)}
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
