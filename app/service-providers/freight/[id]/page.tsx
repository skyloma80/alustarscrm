'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MainLayout } from '@/components/layout/main-layout'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Edit, Plane, Star, MapPin, Phone, Mail, Globe, Calendar, TrendingUp, Award } from 'lucide-react'
import { useRouter, useParams } from 'next/navigation'

interface FreightForwarder {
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
  nvocc_license: string
  iata_code: string
  registration_capital: number
  shipping_lines: string[]
  airlines: string[]
  service_routes: string[]
  has_sea_freight: boolean
  has_air_freight: boolean
  has_express: boolean
  has_customs_clearance: boolean
  has_warehouse: boolean
  has_insurance: boolean
  rating: number
  review_count: number
  total_shipments: number
  on_time_rate: number
  typical_fee_range: string
  payment_terms: string
  status: string
  is_preferred: boolean
  tags: string[]
  notes: string
  created_at: string
}

export default function FreightForwarderDetailPage() {
  const [forwarder, setForwarder] = useState<FreightForwarder | null>(null)
  const [loading, setLoading] = useState(true)
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadForwarder()
  }, [params.id])

  async function loadForwarder() {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('freight_forwarders')
        .select('*')
        .eq('id', params.id)
        .single()

      if (error) throw error
      setForwarder(data)
    } catch (error) {
      console.error('Error loading forwarder:', error)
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

  if (!forwarder) {
    return (
      <MainLayout>
        <div className="container mx-auto py-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold">国际货代不存在</h2>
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
                <Plane className="h-8 w-8 text-primary" />
                <div>
                  <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{forwarder.company_name}</h1>
                  <p className="text-sm text-muted-foreground mt-1">{forwarder.company_code}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {getStatusBadge(forwarder.status)}
                {forwarder.is_preferred && (
                  <div className="flex items-center gap-1.5 text-sm text-amber-600 dark:text-amber-400">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="font-medium">优选货代</span>
                  </div>
                )}
              </div>
            </div>
            <div className="shrink-0">
              <Button onClick={() => router.push(`/service-providers/freight/${forwarder.id}/edit`)}>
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
              <div className="text-2xl font-bold">{forwarder.rating || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">{forwarder.review_count || 0} 条评价</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />总运输量
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{forwarder.total_shipments || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">总运输次数</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">准时率</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{forwarder.on_time_rate || 0}%</div>
              <p className="text-xs text-muted-foreground mt-1">按时交付率</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">费用范围</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold">{forwarder.typical_fee_range || '未设置'}</div>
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
                <div className="mt-1">{forwarder.short_name || '-'}</div>
              </div>
              {forwarder.nvocc_license && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Award className="h-4 w-4" />NVOCC许可证号
                  </div>
                  <div className="mt-1">{forwarder.nvocc_license}</div>
                </div>
              )}
              {forwarder.iata_code && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Award className="h-4 w-4" />IATA代码
                  </div>
                  <div className="mt-1">{forwarder.iata_code}</div>
                </div>
              )}
              {forwarder.registration_capital && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">注册资本</div>
                  <div className="mt-1">${forwarder.registration_capital.toLocaleString()}</div>
                </div>
              )}
              {forwarder.address && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-4 w-4" />地址
                  </div>
                  <div className="mt-1">{forwarder.address}</div>
                </div>
              )}
              {forwarder.website && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Globe className="h-4 w-4" />网站
                  </div>
                  <div className="mt-1">
                    <a href={forwarder.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      {forwarder.website}
                    </a>
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-4 w-4" />创建时间
                </div>
                <div className="mt-1">{new Date(forwarder.created_at).toLocaleDateString('zh-CN')}</div>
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
                  {forwarder.contact_person || '-'}
                  {forwarder.contact_title && ` (${forwarder.contact_title})`}
                </div>
              </div>
              {forwarder.email && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Mail className="h-4 w-4" />邮箱
                  </div>
                  <div className="mt-1">
                    <a href={`mailto:${forwarder.email}`} className="text-primary hover:underline">{forwarder.email}</a>
                  </div>
                </div>
              )}
              {forwarder.phone && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />电话
                  </div>
                  <div className="mt-1">{forwarder.phone}</div>
                </div>
              )}
              {forwarder.mobile && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />手机
                  </div>
                  <div className="mt-1">{forwarder.mobile}</div>
                </div>
              )}
              {forwarder.wechat_id && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">微信</div>
                  <div className="mt-1">{forwarder.wechat_id}</div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>服务能力</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {forwarder.shipping_lines?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">合作船公司</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {forwarder.shipping_lines.map((line, idx) => (
                      <Badge key={idx} variant="secondary">{line}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {forwarder.airlines?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">合作航空公司</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {forwarder.airlines.map((airline, idx) => (
                      <Badge key={idx} variant="secondary">{airline}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {forwarder.service_routes?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">服务航线</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {forwarder.service_routes.map((route, idx) => (
                      <Badge key={idx} variant="outline">{route}</Badge>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm font-medium text-muted-foreground">运输服务</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {forwarder.has_sea_freight && <Badge variant="secondary">海运</Badge>}
                  {forwarder.has_air_freight && <Badge variant="secondary">空运</Badge>}
                  {forwarder.has_express && <Badge variant="secondary">快递</Badge>}
                </div>
              </div>
              <div>
                <div className="text-sm font-medium text-muted-foreground">附加服务</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {forwarder.has_customs_clearance && <Badge variant="default">报关服务</Badge>}
                  {forwarder.has_warehouse && <Badge variant="default">仓储服务</Badge>}
                  {forwarder.has_insurance && <Badge variant="default">保险服务</Badge>}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>其他信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {forwarder.tags?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">标签</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {forwarder.tags.map((tag, idx) => (
                      <Badge key={idx}>{tag}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {forwarder.payment_terms && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">付款条件</div>
                  <div className="mt-1">{forwarder.payment_terms}</div>
                </div>
              )}
              {forwarder.notes && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">备注</div>
                  <div className="mt-1 text-sm whitespace-pre-wrap">{forwarder.notes}</div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  )
}
