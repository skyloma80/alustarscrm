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
  ClipboardCheck,
  Star,
  MapPin,
  Phone,
  Mail,
  Award,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface InspectionAgency {
  id: string
  agency_name: string
  agency_code: string
  short_name: string
  contact_person: string
  email: string
  phone: string
  mobile: string
  address: string
  certifications: string[]
  inspection_types: string[]
  industry_focus: string[]
  has_lab: boolean
  lab_locations: string[]
  rating: number
  review_count: number
  total_inspections: number
  pass_rate: number
  status: string
  is_preferred: boolean
  tags: string[]
  created_at: string
}

export default function InspectionAgenciesPage() {
  const [agencies, setAgencies] = useState<InspectionAgency[]>([])
  const [filteredAgencies, setFilteredAgencies] = useState<InspectionAgency[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    loadAgencies()
    
    const channel = supabase
      .channel('inspection_agencies_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inspection_agencies' },
        () => {
          console.log('Data changed, reloading...')
          loadAgencies()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  useEffect(() => {
    filterAgencies()
  }, [agencies, searchTerm, statusFilter])

  async function loadAgencies() {
    try {
      setLoading(true)
      let query = supabase
        .from('inspection_agencies')
        .select('*')
        .order('rating', { ascending: false })

      const { data, error } = await query

      if (error) throw error
      
      setAgencies(data || [])
    } catch (error) {
      console.error('Error loading agencies:', error)
    } finally {
      setLoading(false)
    }
  }

  function filterAgencies() {
    let filtered = [...agencies]

    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(a => a.status === statusFilter)
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(a => 
        a.agency_name?.toLowerCase().includes(term) ||
        a.agency_code?.toLowerCase().includes(term) ||
        a.contact_person?.toLowerCase().includes(term) ||
        a.email?.toLowerCase().includes(term)
      )
    }

    setFilteredAgencies(filtered)
  }

  async function handleDelete(id: string) {
    if (!confirm('确定要删除这个质检机构吗？')) return

    try {
      const { error } = await supabase
        .from('inspection_agencies')
        .delete()
        .eq('id', id)

      if (error) throw error
      loadAgencies()
    } catch (error) {
      console.error('Error deleting agency:', error)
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
              <ClipboardCheck className="h-8 w-8 text-primary" />
              质检机构管理
            </h1>
            <p className="text-muted-foreground mt-1">
              管理产品质检、工厂审核等第三方检验机构
            </p>
          </div>
          <Link href="/service-providers/inspection/new">
            <Button size="lg">
              <Plus className="mr-2 h-4 w-4" />
              新增机构
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">总机构数</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{agencies.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">活跃机构</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {agencies.filter(a => a.status === 'ACTIVE').length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">优选机构</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {agencies.filter(a => a.is_preferred).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">平均通过率</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {agencies.length > 0 
                  ? (agencies.reduce((sum, a) => sum + (a.pass_rate || 0), 0) / agencies.length).toFixed(1)
                  : '0.0'
                }%
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>机构列表</CardTitle>
            <CardDescription>
              共 {filteredAgencies.length} 个质检机构
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Search & Filters */}
            <div className="pb-6 mb-6 border-b">
              <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="搜索机构名称、代码、联系人、邮箱..."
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
            ) : filteredAgencies.length === 0 ? (
              <div className="text-center py-12">
                <ClipboardCheck className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                <p className="text-lg font-medium">没有找到符合条件的质检机构</p>
                <p className="text-sm text-muted-foreground mt-1">尝试调整搜索条件或筛选器</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>机构信息</TableHead>
                      <TableHead>联系方式</TableHead>
                      <TableHead>资质认证</TableHead>
                      <TableHead>评价</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAgencies.map((agency) => (
                      <TableRow key={agency.id}>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-start gap-2">
                              <div className="flex-1">
                                <div className="font-medium">{agency.agency_name}</div>
                                <div className="text-sm text-muted-foreground mt-0.5">
                                  {agency.agency_code}
                                </div>
                              </div>
                              {agency.is_preferred && (
                                <div className="flex-shrink-0" title="优选机构">
                                  <Star className="h-4 w-4 fill-amber-400 text-amber-400 mt-0.5" />
                                </div>
                              )}
                            </div>
                            {agency.address && (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin className="h-3 w-3" />
                                {agency.address}
                              </div>
                            )}
                            {agency.has_lab && (
                              <div className="flex items-center gap-1 text-xs text-blue-600">
                                <Award className="h-3 w-3" />
                                有实验室
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1 text-sm">
                            <div>{agency.contact_person}</div>
                            {agency.phone && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Phone className="h-3 w-3" />
                                {agency.phone}
                              </div>
                            )}
                            {agency.email && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Mail className="h-3 w-3" />
                                {agency.email}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {agency.certifications?.slice(0, 3).map((cert, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {cert}
                              </Badge>
                            ))}
                            {agency.certifications?.length > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{agency.certifications.length - 3}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                              <span className="font-medium">{agency.rating || 0}</span>
                              <span className="text-xs text-muted-foreground">
                                ({agency.review_count || 0})
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              通过率: {agency.pass_rate || 0}%
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            {getStatusBadge(agency.status)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/service-providers/inspection/${agency.id}`)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/service-providers/inspection/${agency.id}/edit`)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(agency.id)}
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
