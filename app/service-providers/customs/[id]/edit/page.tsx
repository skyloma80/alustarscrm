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

export default function EditCustomsBrokerPage() {
  const [formData, setFormData] = useState({
    broker_name: '',
    broker_code: '',
    short_name: '',
    contact_person: '',
    contact_title: '',
    email: '',
    phone: '',
    mobile: '',
    wechat_id: '',
    address: '',
    website: '',
    customs_code: '',
    license_number: '',
    aeo_certification: '',
    service_ports: [] as string[],
    service_types: [] as string[],
    licensed_products: [] as string[],
    has_inspection_service: false,
    has_fumigation_service: false,
    has_eport: false,
    has_customs_system: false,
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

  const servicePortOptions = [
    { value: 'Shanghai', label: '上海港' },
    { value: 'Ningbo', label: '宁波港' },
    { value: 'Shenzhen', label: '深圳港' },
    { value: 'Guangzhou', label: '广州港' },
    { value: 'Qingdao', label: '青岛港' },
    { value: 'Tianjin', label: '天津港' },
  ]

  const serviceTypeOptions = [
    { value: 'EXPORT', label: '出口报关' },
    { value: 'IMPORT', label: '进口报关' },
    { value: 'TRANSIT', label: '转口报关' },
    { value: 'BONDED', label: '保税报关' },
  ]

  const licensedProductOptions = [
    { value: 'GENERAL', label: '一般货物' },
    { value: 'DANGEROUS', label: '危险品' },
    { value: 'FOOD', label: '食品' },
    { value: 'MEDICAL', label: '医疗器械' },
    { value: 'COSMETICS', label: '化妆品' },
  ]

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

      setFormData({
        broker_name: data.broker_name || '',
        broker_code: data.broker_code || '',
        short_name: data.short_name || '',
        contact_person: data.contact_person || '',
        contact_title: data.contact_title || '',
        email: data.email || '',
        phone: data.phone || '',
        mobile: data.mobile || '',
        wechat_id: data.wechat_id || '',
        address: data.address || '',
        website: data.website || '',
        customs_code: data.customs_code || '',
        license_number: data.license_number || '',
        aeo_certification: data.aeo_certification || '',
        service_ports: data.service_ports || [],
        service_types: data.service_types || [],
        licensed_products: data.licensed_products || [],
        has_inspection_service: data.has_inspection_service || false,
        has_fumigation_service: data.has_fumigation_service || false,
        has_eport: data.has_eport || false,
        has_customs_system: data.has_customs_system || false,
        typical_fee_range: data.typical_fee_range || '',
        payment_terms: data.payment_terms || '',
        status: data.status || 'ACTIVE',
        is_preferred: data.is_preferred || false,
        tags: data.tags ? data.tags.join(', ') : '',
        notes: data.notes || '',
      })
    } catch (error) {
      console.error('Error loading broker:', error)
      alert('加载失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    if (!formData.broker_name) {
      alert('请填写报关行名称')
      return
    }

    try {
      setSaving(true)

      const dataToUpdate = {
        ...formData,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : [],
      }

      const { error } = await supabase
        .from('customs_brokers')
        .update(dataToUpdate)
        .eq('id', params.id)

      if (error) throw error

      alert('更新成功！')
      router.push(`/service-providers/customs/${params.id}`)
    } catch (error) {
      console.error('Error updating broker:', error)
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
          <h1 className="text-3xl font-bold">编辑报关行</h1>
          <p className="text-muted-foreground mt-1">修改 {formData.broker_name} 的信息</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
              <CardDescription>报关行的基本信息</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="broker_name">报关行名称 *</Label>
                  <Input
                    id="broker_name"
                    value={formData.broker_name}
                    onChange={(e) => setFormData({ ...formData, broker_name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="broker_code">报关行代码</Label>
                  <Input
                    id="broker_code"
                    value={formData.broker_code}
                    onChange={(e) => setFormData({ ...formData, broker_code: e.target.value })}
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
                  <Label htmlFor="customs_code">海关代码</Label>
                  <Input id="customs_code" value={formData.customs_code} onChange={(e) => setFormData({ ...formData, customs_code: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="license_number">报关证书号</Label>
                  <Input id="license_number" value={formData.license_number} onChange={(e) => setFormData({ ...formData, license_number: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="aeo_certification">AEO认证</Label>
                  <Select value={formData.aeo_certification} onValueChange={(value) => setFormData({ ...formData, aeo_certification: value })}>
                    <SelectTrigger><SelectValue placeholder="选择AEO认证等级" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">无</SelectItem>
                      <SelectItem value="ADVANCED">高级认证</SelectItem>
                      <SelectItem value="GENERAL">一般认证</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>服务港口</Label>
                <div className="grid grid-cols-2 gap-2">
                  {servicePortOptions.map((port) => (
                    <div key={port.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`port-${port.value}`}
                        checked={formData.service_ports.includes(port.value)}
                        onCheckedChange={() => toggleArrayItem('service_ports', port.value)}
                      />
                      <label htmlFor={`port-${port.value}`} className="text-sm font-medium">{port.label}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>服务类型</Label>
                <div className="grid grid-cols-2 gap-2">
                  {serviceTypeOptions.map((type) => (
                    <div key={type.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`type-${type.value}`}
                        checked={formData.service_types.includes(type.value)}
                        onCheckedChange={() => toggleArrayItem('service_types', type.value)}
                      />
                      <label htmlFor={`type-${type.value}`} className="text-sm font-medium">{type.label}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>许可产品</Label>
                <div className="grid grid-cols-2 gap-2">
                  {licensedProductOptions.map((product) => (
                    <div key={product.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`product-${product.value}`}
                        checked={formData.licensed_products.includes(product.value)}
                        onCheckedChange={() => toggleArrayItem('licensed_products', product.value)}
                      />
                      <label htmlFor={`product-${product.value}`} className="text-sm font-medium">{product.label}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>附加服务</Label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="has_inspection_service"
                      checked={formData.has_inspection_service}
                      onCheckedChange={(checked) => setFormData({ ...formData, has_inspection_service: checked as boolean })}
                    />
                    <label htmlFor="has_inspection_service" className="text-sm font-medium">提供商检服务</label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="has_fumigation_service"
                      checked={formData.has_fumigation_service}
                      onCheckedChange={(checked) => setFormData({ ...formData, has_fumigation_service: checked as boolean })}
                    />
                    <label htmlFor="has_fumigation_service" className="text-sm font-medium">提供熏蒸服务</label>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>系统对接</Label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="has_eport"
                      checked={formData.has_eport}
                      onCheckedChange={(checked) => setFormData({ ...formData, has_eport: checked as boolean })}
                    />
                    <label htmlFor="has_eport" className="text-sm font-medium">电子口岸</label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="has_customs_system"
                      checked={formData.has_customs_system}
                      onCheckedChange={(checked) => setFormData({ ...formData, has_customs_system: checked as boolean })}
                    />
                    <label htmlFor="has_customs_system" className="text-sm font-medium">报关系统对接</label>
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
                <label htmlFor="is_preferred" className="text-sm font-medium">优选报关行</label>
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
