'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MainLayout } from '@/components/layout/main-layout'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Edit, Shield, Star, MapPin, Phone, Mail, Globe, Calendar, TrendingUp } from 'lucide-react'
import { useRouter, useParams } from 'next/navigation'

interface InsuranceCompany {
  id: string
  company_name: string
  company_code: string
  short_name: string
  contact_person: string
  contact_title: string
  email: string
  phone: string
  mobile: string
  wechat_id: string
  address: string
  website: string
  license_number: string
  registration_capital: number
  insurance_types: string[]
  coverage_types: string[]
  coverage_areas: string[]
  max_coverage_amount: number
  min_premium: number
  typical_premium_rate: string
  claim_settlement_period: number
  claim_settlement_rate: number
  rating: number
  review_count: number
  total_policies: number
  payment_terms: string
  status: string
  is_preferred: boolean
  tags: string[]
  notes: string
  created_at: string
}

export default function InsuranceCompanyDetailPage() {
  const [company, setCompany] = useState<InsuranceCompany | null>(null)
  const [loading, setLoading] = useState(true)
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadCompany()
  }, [params.id])

  async function loadCompany() {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('insurance_companies')
        .select('*')
        .eq('id', params.id)
        .single()

      if (error) throw error
      setCompany(data)
    } catch (error) {
      console.error('Error loading company:', error)
    } finally {
      setLoading(false)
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
    return <Badge variant={variants[status] || 'secondary'}>{labels[status] || status}</Badge>
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </MainLayout>
    )
  }

  if (!company) {
    return (
      <MainLayout>
        <div className="container mx-auto py-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold">公司不存在</h2>
            <Button className="mt-4" onClick={() => router.back()}>返回列表</Button>
          </div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="container mx-auto py-6 space-y-6">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => router.back()} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />返回列表
          </Button>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <Shield className="h-8 w-8 text-primary" />
                <div>
                  <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{company.company_name}</h1>
                  <p className="text-sm text-muted-foreground mt-1">{company.company_code}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {getStatusBadge(company.status)}
                {company.is_preferred && (
                  <div className="flex items-center gap-1.5 text-sm text-amber-600 dark:text-amber-400">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="font-medium">优选公司</span>
                  </div>
                )}
              </div>
            </div>
            <div className="shrink-0">
              <Button onClick={() => router.push(`/service-providers/insurance/${company.id}/edit`)}>
                <Edit className="mr-2 h-4 w-4" />编辑
              </Button>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Star className="h-4 w-4" />评分
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{company.rating || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">{company.review_count || 0} 条评价</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />总保单数
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{company.total_policies || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">历史保单数</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">理赔率</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{company.claim_settlement_rate || 0}%</div>
              <p className="text-xs text-muted-foreground mt-1">理赔成功比例</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">理赔周期</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{company.claim_settlement_period || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">天</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm font-medium text-muted-foreground">简称</div>
                <div className="mt-1">{company.short_name || '-'}</div>
              </div>
              {company.license_number && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">许可证号</div>
                  <div className="mt-1">{company.license_number}</div>
                </div>
              )}
              {company.registration_capital && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">注册资本</div>
                  <div className="mt-1">{company.registration_capital.toLocaleString()} 元</div>
                </div>
              )}
              {company.address && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-4 w-4" />地址
                  </div>
                  <div className="mt-1">{company.address}</div>
                </div>
              )}
              {company.website && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Globe className="h-4 w-4" />网站
                  </div>
                  <div className="mt-1">
                    <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      {company.website}
                    </a>
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-4 w-4" />创建时间
                </div>
                <div className="mt-1">{new Date(company.created_at).toLocaleDateString('zh-CN')}</div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>联系方式</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm font-medium text-muted-foreground">联系人</div>
                <div className="mt-1">
                  {company.contact_person || '-'}
                  {company.contact_title && ` (${company.contact_title})`}
                </div>
              </div>
              {company.email && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Mail className="h-4 w-4" />邮箱
                  </div>
                  <div className="mt-1">
                    <a href={`mailto:${company.email}`} className="text-primary hover:underline">{company.email}</a>
                  </div>
                </div>
              )}
              {company.phone && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />电话
                  </div>
                  <div className="mt-1">{company.phone}</div>
                </div>
              )}
              {company.mobile && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />手机
                  </div>
                  <div className="mt-1">{company.mobile}</div>
                </div>
              )}
              {company.wechat_id && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">微信</div>
                  <div className="mt-1">{company.wechat_id}</div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>保险产品</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {company.insurance_types?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">保险类型</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {company.insurance_types.map((type, idx) => (
                      <Badge key={idx} variant="secondary">{type}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {company.coverage_types?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">承保类型</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {company.coverage_types.map((type, idx) => (
                      <Badge key={idx} variant="outline">{type}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {company.coverage_areas?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">承保区域</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {company.coverage_areas.map((area, idx) => (
                      <Badge key={idx} variant="outline">{area}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {company.max_coverage_amount && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">最大承保金额</div>
                  <div className="mt-1">{company.max_coverage_amount.toLocaleString()} 元</div>
                </div>
              )}
              {company.typical_premium_rate && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">典型费率</div>
                  <div className="mt-1">{company.typical_premium_rate}</div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>其他信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {company.tags?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">标签</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {company.tags.map((tag, idx) => (
                      <Badge key={idx}>{tag}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {company.payment_terms && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">付款条件</div>
                  <div className="mt-1">{company.payment_terms}</div>
                </div>
              )}
              {company.notes && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">备注</div>
                  <div className="mt-1 text-sm whitespace-pre-wrap">{company.notes}</div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  )
}
