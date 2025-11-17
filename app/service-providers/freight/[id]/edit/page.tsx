'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MainLayout } from '@/components/layout/main-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { ArrowLeft, Save } from 'lucide-react'
import { useRouter, useParams } from 'next/navigation'

export default function EditFreightForwarderPage() {
  const [formData, setFormData] = useState({
    company_name: '',
    company_code: '',
    short_name: '',
    contact_person: '',
    contact_title: '',
    email: '',
    phone: '',
    mobile: '',
    wechat_id: '',
    address: '',
    website: '',
    nvocc_license: '',
    iata_code: '',
    registration_capital: '',
    shipping_lines: [] as string[],
    airlines: [] as string[],
    service_routes: [] as string[],
    has_sea_freight: false,
    has_air_freight: false,
    has_express: false,
    has_customs_clearance: false,
    has_warehouse: false,
    has_insurance: false,
    typical_fee_range: '',
    payment_terms: '',
    status: 'ACTIVE',
    is_preferred: false,
    tags: '',
    notes: '',
  })
  
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const params = useParams()
  const supabase = createClient()
  const router = useRouter()

  const shippingLineOptions = [
    { value: 'MAERSK', label: '马士基' },
    { value: 'MSC', label: '地中海航运' },
    { value: 'CMA_CGM', label: '达飞' },
    { value: 'COSCO', label: '中远海运' },
    { value: 'EVERGREEN', label: '长荣海运' },
    { value: 'HAPAG_LLOYD', label: '赫伯罗特' },
  ]

  const airlineOptions = [
    { value: 'CA', label: '中国国际航空' },
    { value: 'CZ', label: '中国南方航空' },
    { value: 'MU', label: '中国东方航空' },
    { value: 'EK', label: '阿联酋航空' },
    { value: 'LH', label: '汉莎航空' },
    { value: 'SQ', label: '新加坡航空' },
  ]

  const serviceRouteOptions = [
    { value: 'ASIA_EUROPE', label: '亚欧航线' },
    { value: 'ASIA_AMERICA', label: '亚美航线' },
    { value: 'ASIA_AFRICA', label: '亚非航线' },
    { value: 'EUROPE_AMERICA', label: '欧美航线' },
    { value: 'INTRA_ASIA', label: '亚洲区域' },
  ]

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

      setFormData({
        company_name: data.company_name || '',
        company_code: data.company_code || '',
        short_name: data.short_name || '',
        contact_person: data.contact_person || '',
        contact_title: data.contact_title || '',
        email: data.email || '',
        phone: data.phone || '',
        mobile: data.mobile || '',
        wechat_id: data.wechat_id || '',
        address: data.address || '',
        website: data.website || '',
        nvocc_license: data.nvocc_license || '',
        iata_code: data.iata_code || '',
        registration_capital: data.registration_capital?.toString() || '',
        shipping_lines: data.shipping_lines || [],
        airlines: data.airlines || [],
        service_routes: data.service_routes || [],
        has_sea_freight: data.has_sea_freight || false,
        has_air_freight: data.has_air_freight || false,
        has_express: data.has_express || false,
        has_customs_clearance: data.has_customs_clearance || false,
        has_warehouse: data.has_warehouse || false,
        has_insurance: data.has_insurance || false,
        typical_fee_range: data.typical_fee_range || '',
        payment_terms: data.payment_terms || '',
        status: data.status || 'ACTIVE',
        is_preferred: data.is_preferred || false,
        tags: data.tags ? data.tags.join(', ') : '',
        notes: data.notes || '',
      })
    } catch (error) {
      console.error('Error loading forwarder:', error)
      alert('加载失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    if (!formData.company_name) {
      alert('请填写货代公司名称')
      return
    }

    try {
      setSaving(true)

      const dataToUpdate = {
        ...formData,
        registration_capital: formData.registration_capital ? parseFloat(formData.registration_capital) : null,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : [],
      }

      const { error } = await supabase
        .from('freight_forwarders')
        .update(dataToUpdate)
        .eq('id', params.id)

      if (error) throw error

      alert('更新成功！')
      router.push(`/service-providers/freight/${params.id}`)
    } catch (error) {
      console.error('Error updating forwarder:', error)
      alert('更新失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  function toggleArrayItem(field: keyof typeof formData, value: string) {
    const currentArray = formData[field] as string[]
    const newArray = currentArray.includes(value)
      ? currentArray.filter(item => item !== value)
      : [...currentArray, value]
    
    setFormData({ ...formData, [field]: newArray })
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

  return (
    <MainLayout>
      <div className="container mx-auto py-6 max-w-4xl">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => router.back()} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回
          </Button>
          <h1 className="text-3xl font-bold">编辑国际货代</h1>
          <p className="text-muted-foreground mt-1">修改 {formData.company_name} 的信息</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
              <CardDescription>国际货代的基本信息</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="company_name">公司名称 *</Label>
                  <Input
                    id="company_name"
                    value={formData.company_name}
                    onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company_code">公司代码</Label>
                  <Input
                    id="company_code"
                    value={formData.company_code}
                    onChange={(e) => setFormData({ ...formData, company_code: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="short_name">简称</Label>
                  <Input
                    id="short_name"
                    value={formData.short_name}
                    onChange={(e) => setFormData({ ...formData, short_name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="website">网站</Label>
                  <Input
                    id="website"
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">地址</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>联系方式</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contact_person">联系人</Label>
                  <Input id="contact_person" value={formData.contact_person} onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact_title">职位</Label>
                  <Input id="contact_title" value={formData.contact_title} onChange={(e) => setFormData({ ...formData, contact_title: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">邮箱</Label>
                  <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">电话</Label>
                  <Input id="phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mobile">手机</Label>
                  <Input id="mobile" value={formData.mobile} onChange={(e) => setFormData({ ...formData, mobile: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wechat_id">微信号</Label>
                  <Input id="wechat_id" value={formData.wechat_id} onChange={(e) => setFormData({ ...formData, wechat_id: e.target.value })} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>资质与服务能力</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nvocc_license">NVOCC许可证号</Label>
                  <Input id="nvocc_license" value={formData.nvocc_license} onChange={(e) => setFormData({ ...formData, nvocc_license: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="iata_code">IATA代码</Label>
                  <Input id="iata_code" value={formData.iata_code} onChange={(e) => setFormData({ ...formData, iata_code: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="registration_capital">注册资本</Label>
                  <Input id="registration_capital" type="number" value={formData.registration_capital} onChange={(e) => setFormData({ ...formData, registration_capital: e.target.value })} />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>合作船公司</Label>
                <div className="grid grid-cols-2 gap-2">
                  {shippingLineOptions.map((line) => (
                    <div key={line.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`line-${line.value}`}
                        checked={formData.shipping_lines.includes(line.value)}
                        onCheckedChange={() => toggleArrayItem('shipping_lines', line.value)}
                      />
                      <label htmlFor={`line-${line.value}`} className="text-sm font-medium">{line.label}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>合作航空公司</Label>
                <div className="grid grid-cols-2 gap-2">
                  {airlineOptions.map((airline) => (
                    <div key={airline.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`airline-${airline.value}`}
                        checked={formData.airlines.includes(airline.value)}
                        onCheckedChange={() => toggleArrayItem('airlines', airline.value)}
                      />
                      <label htmlFor={`airline-${airline.value}`} className="text-sm font-medium">{airline.label}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>服务航线</Label>
                <div className="grid grid-cols-2 gap-2">
                  {serviceRouteOptions.map((route) => (
                    <div key={route.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`route-${route.value}`}
                        checked={formData.service_routes.includes(route.value)}
                        onCheckedChange={() => toggleArrayItem('service_routes', route.value)}
                      />
                      <label htmlFor={`route-${route.value}`} className="text-sm font-medium">{route.label}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>运输服务</Label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="has_sea_freight"
                      checked={formData.has_sea_freight}
                      onCheckedChange={(checked) => setFormData({ ...formData, has_sea_freight: checked as boolean })}
                    />
                    <label htmlFor="has_sea_freight" className="text-sm font-medium">海运服务</label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="has_air_freight"
                      checked={formData.has_air_freight}
                      onCheckedChange={(checked) => setFormData({ ...formData, has_air_freight: checked as boolean })}
                    />
                    <label htmlFor="has_air_freight" className="text-sm font-medium">空运服务</label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="has_express"
                      checked={formData.has_express}
                      onCheckedChange={(checked) => setFormData({ ...formData, has_express: checked as boolean })}
                    />
                    <label htmlFor="has_express" className="text-sm font-medium">快递服务</label>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>附加服务</Label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="has_customs_clearance"
                      checked={formData.has_customs_clearance}
                      onCheckedChange={(checked) => setFormData({ ...formData, has_customs_clearance: checked as boolean })}
                    />
                    <label htmlFor="has_customs_clearance" className="text-sm font-medium">报关服务</label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="has_warehouse"
                      checked={formData.has_warehouse}
                      onCheckedChange={(checked) => setFormData({ ...formData, has_warehouse: checked as boolean })}
                    />
                    <label htmlFor="has_warehouse" className="text-sm font-medium">仓储服务</label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="has_insurance"
                      checked={formData.has_insurance}
                      onCheckedChange={(checked) => setFormData({ ...formData, has_insurance: checked as boolean })}
                    />
                    <label htmlFor="has_insurance" className="text-sm font-medium">保险服务</label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>其他信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="typical_fee_range">典型费用范围</Label>
                  <Input id="typical_fee_range" value={formData.typical_fee_range} onChange={(e) => setFormData({ ...formData, typical_fee_range: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="payment_terms">付款条件</Label>
                  <Input id="payment_terms" value={formData.payment_terms} onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">状态</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">活跃</SelectItem>
                      <SelectItem value="INACTIVE">未激活</SelectItem>
                      <SelectItem value="SUSPENDED">暂停</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox id="is_preferred" checked={formData.is_preferred} onCheckedChange={(checked) => setFormData({ ...formData, is_preferred: checked as boolean })} />
                <label htmlFor="is_preferred" className="text-sm font-medium">优选国际货代</label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags">标签 (用逗号分隔)</Label>
                <Input id="tags" value={formData.tags} onChange={(e) => setFormData({ ...formData, tags: e.target.value })} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">备注</Label>
                <Textarea id="notes" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} rows={4} />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline" onClick={() => router.back()}>取消</Button>
            <Button type="submit" disabled={saving}>
              <Save className="mr-2 h-4 w-4" />
              {saving ? '保存中...' : '保存'}
            </Button>
          </div>
        </form>
      </div>
    </MainLayout>
  )
}
