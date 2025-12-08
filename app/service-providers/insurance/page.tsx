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
  Shield,
  Star,
  MapPin,
  Phone,
  Mail,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface InsuranceCompany {
  id: string
  company_name: string
  company_code: string
  short_name: string
  contact_person: string
  email: string
  phone: string
  mobile: string
  address: string
  insurance_types: string[]
  coverage_types: string[]
  coverage_areas: string[]
  max_coverage_amount: number
  rating: number
  review_count: number
  total_policies: number
  claim_settlement_rate: number
  status: string
  is_preferred: boolean
  tags: string[]
  created_at: string
}

export default function InsuranceCompaniesPage() {
  const [companies, setCompanies] = useState<InsuranceCompany[]>([])
  const [filteredCompanies, setFilteredCompanies] = useState<InsuranceCompany[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    loadCompanies()
    
    const channel = supabase
      .channel('insurance_companies_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'insurance_companies' },
        () => {
          console.log('Data changed, reloading...')
          loadCompanies()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  useEffect(() => {
    filterCompanies()
  }, [companies, searchTerm, statusFilter])

  async function loadCompanies() {
    try {
      setLoading(true)
      let query = supabase
        .from('insurance_companies')
        .select('*')
        .order('rating', { ascending: false })

      const { data, error } = await query

      if (error) throw error
      
      setCompanies(data || [])
    } catch (error) {
      console.error('Error loading companies:', error)
    } finally {
      setLoading(false)
    }
  }

  function filterCompanies() {
    let filtered = [...companies]

    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(c => c.status === statusFilter)
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(c => 
        c.company_name?.toLowerCase().includes(term) ||
        c.company_code?.toLowerCase().includes(term) ||
        c.contact_person?.toLowerCase().includes(term) ||
        c.email?.toLowerCase().includes(term)
      )
    }

    setFilteredCompanies(filtered)
  }

  async function handleDelete(id: string) {
    if (!confirm('确定要删除这个保险公司吗？')) return

    try {
      const { error } = await supabase
        .from('insurance_companies')
        .delete()
        .eq('id', id)

      if (error) throw error
      loadCompanies()
    } catch (error) {
      console.error('Error deleting company:', error)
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
              <Shield className="h-8 w-8 text-primary" />
              保险公司管理
            </h1>
            <p className="text-muted-foreground mt-1">
              管理货物保险、信用保险等服务的保险公司
            </p>
          </div>
          <Link href="/service-providers/insurance/new">
            <Button size="lg">
              <Plus className="mr-2 h-4 w-4" />
              新增公司
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">总公司数</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{companies.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">活跃公司</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {companies.filter(c => c.status === 'ACTIVE').length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">优选公司</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {companies.filter(c => c.is_preferred).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">平均理赔率</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {companies.length > 0 
                  ? (companies.reduce((sum, c) => sum + (c.claim_settlement_rate || 0), 0) / companies.length).toFixed(1)
                  : '0.0'
                }%
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>公司列表</CardTitle>
            <CardDescription>
              共 {filteredCompanies.length} 个保险公司
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Search & Filters */}
            <div className="pb-6 mb-6 border-b">
              <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="搜索公司名称、代码、联系人、邮箱..."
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
            ) : filteredCompanies.length === 0 ? (
              <div className="text-center py-12">
                <Shield className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                <p className="text-lg font-medium">没有找到符合条件的保险公司</p>
                <p className="text-sm text-muted-foreground mt-1">尝试调整搜索条件或筛选器</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>公司信息</TableHead>
                      <TableHead>联系方式</TableHead>
                      <TableHead>保险类型</TableHead>
                      <TableHead>评价</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCompanies.map((company) => (
                      <TableRow key={company.id}>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-start gap-2">
                              <div className="flex-1">
                                <div className="font-medium">{company.company_name}</div>
                                <div className="text-sm text-muted-foreground mt-0.5">
                                  {company.company_code}
                                </div>
                              </div>
                              {company.is_preferred && (
                                <div className="flex-shrink-0" title="优选公司">
                                  <Star className="h-4 w-4 fill-amber-400 text-amber-400 mt-0.5" />
                                </div>
                              )}
                            </div>
                            {company.address && (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin className="h-3 w-3" />
                                {company.address}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1 text-sm">
                            <div>{company.contact_person}</div>
                            {company.phone && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Phone className="h-3 w-3" />
                                {company.phone}
                              </div>
                            )}
                            {company.email && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Mail className="h-3 w-3" />
                                {company.email}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {company.insurance_types?.slice(0, 3).map((type, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {type}
                              </Badge>
                            ))}
                            {company.insurance_types?.length > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{company.insurance_types.length - 3}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                              <span className="font-medium">{company.rating || 0}</span>
                              <span className="text-xs text-muted-foreground">
                                ({company.review_count || 0})
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              理赔率: {company.claim_settlement_rate || 0}%
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            {getStatusBadge(company.status)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/service-providers/insurance/${company.id}`)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/service-providers/insurance/${company.id}/edit`)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(company.id)}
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
