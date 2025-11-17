'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MainLayout } from '@/components/layout/main-layout'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Edit, ClipboardCheck, Star, MapPin, Phone, Mail, Globe, Calendar, TrendingUp, Award } from 'lucide-react'
import { useRouter, useParams } from 'next/navigation'

interface InspectionAgency {
  id: string
  agency_name: string
  agency_code: string
  short_name: string
  contact_person: string
  contact_title: string
  email: string
  phone: string
  mobile: string
  wechat_id: string
  address: string
  website: string
  certifications: string[]
  inspection_types: string[]
  industry_focus: string[]
  has_lab: boolean
  lab_locations: string[]
  rating: number
  review_count: number
  total_inspections: number
  pass_rate: number
  typical_cost_range: string
  payment_terms: string
  status: string
  is_preferred: boolean
  tags: string[]
  notes: string
  created_at: string
}

export default function InspectionAgencyDetailPage() {
  const [agency, setAgency] = useState<InspectionAgency | null>(null)
  const [loading, setLoading] = useState(true)
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadAgency()
  }, [params.id])

  async function loadAgency() {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('inspection_agencies')
        .select('*')
        .eq('id', params.id)
        .single()

      if (error) throw error
      setAgency(data)
    } catch (error) {
      console.error('Error loading agency:', error)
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

  if (!agency) {
    return (
      <MainLayout>
        <div className="container mx-auto py-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold">机构不存在</h2>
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
                <ClipboardCheck className="h-8 w-8 text-primary" />
                <div>
                  <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{agency.agency_name}</h1>
                  <p className="text-sm text-muted-foreground mt-1">{agency.agency_code}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {getStatusBadge(agency.status)}
                {agency.is_preferred && (
                  <div className="flex items-center gap-1.5 text-sm text-amber-600 dark:text-amber-400">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="font-medium">优选机构</span>
                  </div>
                )}
              </div>
            </div>
            <div className="shrink-0">
              <Button onClick={() => router.push(`/service-providers/inspection/${agency.id}/edit`)}>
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
              <div className="text-2xl font-bold">{agency.rating || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">{agency.review_count || 0} 条评价</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />总检验数
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{agency.total_inspections || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">历史检验次数</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">通过率</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{agency.pass_rate || 0}%</div>
              <p className="text-xs text-muted-foreground mt-1">检验通过比例</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">费用范围</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold">{agency.typical_cost_range || '未设置'}</div>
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
                <div className="mt-1">{agency.short_name || '-'}</div>
              </div>
              {agency.address && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-4 w-4" />地址
                  </div>
                  <div className="mt-1">{agency.address}</div>
                </div>
              )}
              {agency.website && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Globe className="h-4 w-4" />网站
                  </div>
                  <div className="mt-1">
                    <a href={agency.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      {agency.website}
                    </a>
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-4 w-4" />创建时间
                </div>
                <div className="mt-1">{new Date(agency.created_at).toLocaleDateString('zh-CN')}</div>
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
                  {agency.contact_person || '-'}
                  {agency.contact_title && ` (${agency.contact_title})`}
                </div>
              </div>
              {agency.email && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Mail className="h-4 w-4" />邮箱
                  </div>
                  <div className="mt-1">
                    <a href={`mailto:${agency.email}`} className="text-primary hover:underline">{agency.email}</a>
                  </div>
                </div>
              )}
              {agency.phone && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />电话
                  </div>
                  <div className="mt-1">{agency.phone}</div>
                </div>
              )}
              {agency.mobile && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />手机
                  </div>
                  <div className="mt-1">{agency.mobile}</div>
                </div>
              )}
              {agency.wechat_id && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">微信</div>
                  <div className="mt-1">{agency.wechat_id}</div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>服务能力</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {agency.certifications?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">认证资质</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {agency.certifications.map((cert, idx) => (
                      <Badge key={idx} variant="secondary">{cert}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {agency.inspection_types?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">检验类型</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {agency.inspection_types.map((type, idx) => (
                      <Badge key={idx} variant="outline">{type}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {agency.industry_focus?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">行业聚焦</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {agency.industry_focus.map((ind, idx) => (
                      <Badge key={idx} variant="outline">{ind}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {agency.has_lab && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Award className="h-4 w-4" />实验室
                  </div>
                  <div className="mt-1">
                    <Badge>有实验室</Badge>
                    {agency.lab_locations?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {agency.lab_locations.map((loc, idx) => (
                          <Badge key={idx} variant="outline">{loc}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>其他信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {agency.tags?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">标签</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {agency.tags.map((tag, idx) => (
                      <Badge key={idx}>{tag}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {agency.payment_terms && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">付款条件</div>
                  <div className="mt-1">{agency.payment_terms}</div>
                </div>
              )}
              {agency.notes && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">备注</div>
                  <div className="mt-1 text-sm whitespace-pre-wrap">{agency.notes}</div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  )
}
