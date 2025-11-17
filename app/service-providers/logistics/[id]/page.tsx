'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MainLayout } from '@/components/layout/main-layout'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { 
  ArrowLeft, 
  Edit, 
  Truck,
  Star,
  MapPin,
  Phone,
  Mail,
  Globe,
  Calendar,
  TrendingUp,
} from 'lucide-react'
import { useRouter, useParams } from 'next/navigation'

interface LogisticsProvider {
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
  service_types: string[]
  service_areas: string[]
  transport_modes: string[]
  has_own_fleet: boolean
  vehicle_types: string[]
  has_warehouse: boolean
  warehouse_area: number
  warehouse_locations: string[]
  rating: number
  review_count: number
  total_orders: number
  on_time_rate: number
  payment_terms: string
  status: string
  is_preferred: boolean
  tags: string[]
  notes: string
  created_at: string
  updated_at: string
}

export default function LogisticsProviderDetailPage() {
  const [provider, setProvider] = useState<LogisticsProvider | null>(null)
  const [loading, setLoading] = useState(true)
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadProvider()
  }, [params.id])

  async function loadProvider() {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('logistics_providers')
        .select('*')
        .eq('id', params.id)
        .single()

      if (error) throw error
      setProvider(data)
    } catch (error) {
      console.error('Error loading provider:', error)
      alert('加载失败，请重试')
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

    return (
      <Badge variant={variants[status] || 'secondary'}>
        {labels[status] || status}
      </Badge>
    )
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

  if (!provider) {
    return (
      <MainLayout>
        <div className="container mx-auto py-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold">服务商不存在</h2>
            <Button className="mt-4" onClick={() => router.back()}>
              返回列表
            </Button>
          </div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="container mx-auto py-6 space-y-6">
        {/* 页面标题 */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回列表
          </Button>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <Truck className="h-8 w-8 text-primary" />
                <div>
                  <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
                    {provider.company_name}
                  </h1>
                  <p className="text-sm text-muted-foreground mt-1">
                    {provider.company_code}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {getStatusBadge(provider.status)}
                {provider.is_preferred && (
                  <div className="flex items-center gap-1.5 text-sm text-amber-600 dark:text-amber-400">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="font-medium">优选服务商</span>
                  </div>
                )}
              </div>
            </div>
            <div className="shrink-0">
              <Button onClick={() => router.push(`/service-providers/logistics/${provider.id}/edit`)}>
                <Edit className="mr-2 h-4 w-4" />
                编辑
              </Button>
            </div>
          </div>
        </div>

        {/* 统计卡片 */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Star className="h-4 w-4" />
                评分
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{provider.rating || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {provider.review_count || 0} 条评价
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                总订单
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{provider.total_orders || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                历史订单数
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">准点率</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{provider.on_time_rate || 0}%</div>
              <p className="text-xs text-muted-foreground mt-1">
                按时交付比例
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">付款条件</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold">{provider.payment_terms || '未设置'}</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* 基本信息 */}
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm font-medium text-muted-foreground">简称</div>
                <div className="mt-1">{provider.short_name || '-'}</div>
              </div>
              {provider.address && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    地址
                  </div>
                  <div className="mt-1">{provider.address}</div>
                </div>
              )}
              {provider.website && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Globe className="h-4 w-4" />
                    网站
                  </div>
                  <div className="mt-1">
                    <a href={provider.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      {provider.website}
                    </a>
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  创建时间
                </div>
                <div className="mt-1">
                  {new Date(provider.created_at).toLocaleDateString('zh-CN')}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 联系方式 */}
          <Card>
            <CardHeader>
              <CardTitle>联系方式</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm font-medium text-muted-foreground">联系人</div>
                <div className="mt-1">
                  {provider.contact_person || '-'}
                  {provider.contact_title && ` (${provider.contact_title})`}
                </div>
              </div>
              {provider.email && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Mail className="h-4 w-4" />
                    邮箱
                  </div>
                  <div className="mt-1">
                    <a href={`mailto:${provider.email}`} className="text-primary hover:underline">
                      {provider.email}
                    </a>
                  </div>
                </div>
              )}
              {provider.phone && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    电话
                  </div>
                  <div className="mt-1">{provider.phone}</div>
                </div>
              )}
              {provider.mobile && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    手机
                  </div>
                  <div className="mt-1">{provider.mobile}</div>
                </div>
              )}
              {provider.wechat_id && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">微信</div>
                  <div className="mt-1">{provider.wechat_id}</div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 服务能力 */}
          <Card>
            <CardHeader>
              <CardTitle>服务能力</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm font-medium text-muted-foreground">服务类型</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {provider.service_types?.map((type, idx) => (
                    <Badge key={idx} variant="secondary">{type}</Badge>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-sm font-medium text-muted-foreground">运输方式</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {provider.transport_modes?.map((mode, idx) => (
                    <Badge key={idx} variant="outline">{mode}</Badge>
                  ))}
                </div>
              </div>
              {provider.has_own_fleet && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">车队</div>
                  <div className="mt-1">
                    <Badge>自有车队</Badge>
                  </div>
                  {provider.vehicle_types?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {provider.vehicle_types.map((vehicle, idx) => (
                        <Badge key={idx} variant="outline">{vehicle}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {provider.has_warehouse && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">仓储</div>
                  <div className="mt-1">
                    <Badge>有仓库</Badge>
                    {provider.warehouse_area && (
                      <span className="ml-2 text-sm">
                        {provider.warehouse_area} 平方米
                      </span>
                    )}
                  </div>
                  {provider.warehouse_locations?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {provider.warehouse_locations.map((location, idx) => (
                        <Badge key={idx} variant="outline">{location}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 标签和备注 */}
          <Card>
            <CardHeader>
              <CardTitle>其他信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {provider.tags?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">标签</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {provider.tags.map((tag, idx) => (
                      <Badge key={idx}>{tag}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {provider.service_areas?.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">服务区域</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {provider.service_areas.map((area, idx) => (
                      <Badge key={idx} variant="outline">{area}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {provider.notes && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">备注</div>
                  <div className="mt-1 text-sm whitespace-pre-wrap">{provider.notes}</div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  )
}
