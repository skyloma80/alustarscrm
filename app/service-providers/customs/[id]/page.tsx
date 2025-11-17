'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MainLayout } from '@/components/layout/main-layout'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Edit, Anchor, Star, MapPin, Phone, Mail, Globe, Calendar, TrendingUp, Award } from 'lucide-react'
import { useRouter, useParams } from 'next/navigation'

interface CustomsBroker {
  id: string
  broker_name: string
  broker_code: string
  short_name: string
  contact_person: string
  contact_title: string
  email: string
  phone: string
  mobile: string
  wechat_id: string
  address: string
  website: string
  customs_code: string
  license_number: string
  aeo_certification: string
  service_ports: string[]
  service_types: string[]
  licensed_products: string[]
  has_inspection_service: boolean
  has_fumigation_service: boolean
  has_eport: boolean
  has_customs_system: boolean
  rating: number
  review_count: number
  total_declarations: number
  clearance_time_avg: number
  typical_fee_range: string
  payment_terms: string
  status: string
  is_preferred: boolean
  tags: string[]
  notes: string
  created_at: string
}

export default function CustomsBrokerDetailPage() {
  const [broker, setBroker] = useState<CustomsBroker | null>(null)
  const [loading, setLoading] = useState(true)
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadBroker()
  }, [params.id])

  async function loadBroker() {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('customs_brokers')
        .select('*')
        .eq('id', params.id)
        .single()

      if (error) throw error
      setBroker(data)
    } catch (error) {
      console.error('Error loading broker:', error)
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

  if (!broker) {
    return (
      <MainLayout>
        <div className="container mx-auto py-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold">报关行不存在</h2>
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
                <Anchor className="h-8 w-8 text-primary" />
                <div>
                  <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{broker.broker_name}</h1>
                  <p className="text-sm text-muted-foreground mt-1">{broker.broker_code}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {getStatusBadge(broker.status)}
                {broker.is_preferred && (
                  <div className="flex items-center gap-1.5 text-sm text-amber-600 dark:text-amber-400">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="font-medium">优选报关行</span>
                  </div>
                )}
              </div>
            </div>
            <div className="shrink-0">
              <Button onClick={() => router.push(`/service-providers/customs/${broker.id}/edit`)}>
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
              <div className="text-2xl font-bold">{broker.rating || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">{broker.review_count || 0} 条评价</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />总报关数
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{broker.total_declarations || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">历史报关次数</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">平均通关时间</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{broker.clearance_time_avg || 0}h</div>
              <p className="text-xs text-muted-foreground mt-1">小时</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">费用范围</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold">{broker.typical_fee_range || '未设置'}</div>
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
                <div className="mt-1">{broker.short_name || '-'}</div>
              </div>
              {broker.customs_code && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Award className="h-4 w-4" />海关代码
                  </div>
                  <div className="mt-1">{broker.customs_code}</div>
                </div>
              )}
              {broker.license_number && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">报关证书号</div>
                  <div className="mt-1">{broker.license_number}</div>
                </div>
              )}
              {broker.aeo_certification && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Award className="h-4 w-4" />AEO认证
                  </div>
                  <div className="mt-1">
                    <Badge variant={broker.aeo_certification === 'ADVANCED' ? 'default' : 'secondary'}>
                      {broker.aeo_certification === 'ADVANCED' ? '高级认证' : '一般认证'}
                    </Badge>
                  </div>
                </div>
              )}
              {broker.address && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-4 w-4" />地址
                  </div>
                  <div className="mt-1">{broker.address}</div>
                </div>
              )}
              {broker.website && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Globe className="h-4 w-4" />网站
                  </div>
                  <div className="mt-1">
                    <a href={broker.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      {broker.website}
                    </a>
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-4 w-4" />创建时间
                </div>
                <div className="mt-1">{new Date(broker.created_at).toLocaleDateString('zh-CN')}</div>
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
                  {broker.contact_person || '-'}
                  {broker.contact_title && ` (${broker.contact_title})`}
                </div>
              </div>
              {broker.email && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Mail className="h-4 w-4" />邮箱
                  </div>
                  <div className="mt-1">
                    <a href={`mailto:${broker.email}`} className="text-primary hover:underline">{broker.email}</a>
                  </div>
                </div>
              )}
              {broker.phone && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />电话
                  </div>
                  <div className="mt-1">{broker.phone}</div>
                </div>
              )}
              {broker.mobile && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />手机
                  </div>
                  <div className="mt-1">{broker.mobile}</div>
                </div>
              )}
              {broker.wechat_id && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">微信</div>
                  <div className="mt-1">{broker.wechat_id}</div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>服务能力</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {broker.service_ports?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">服务港口</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {broker.service_ports.map((port, idx) => (
                      <Badge key={idx} variant="secondary">{port}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {broker.service_types?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">服务类型</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {broker.service_types.map((type, idx) => (
                      <Badge key={idx} variant="outline">{type}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {broker.licensed_products?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">许可产品</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {broker.licensed_products.map((product, idx) => (
                      <Badge key={idx} variant="outline">{product}</Badge>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm font-medium text-muted-foreground">附加服务</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {broker.has_inspection_service && <Badge variant="secondary">商检服务</Badge>}
                  {broker.has_fumigation_service && <Badge variant="secondary">熏蒸服务</Badge>}
                  {broker.has_eport && <Badge variant="default">电子口岸</Badge>}
                  {broker.has_customs_system && <Badge variant="default">报关系统对接</Badge>}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>其他信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {broker.tags?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">标签</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {broker.tags.map((tag, idx) => (
                      <Badge key={idx}>{tag}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {broker.payment_terms && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">付款条件</div>
                  <div className="mt-1">{broker.payment_terms}</div>
                </div>
              )}
              {broker.notes && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">备注</div>
                  <div className="mt-1 text-sm whitespace-pre-wrap">{broker.notes}</div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  )
}
