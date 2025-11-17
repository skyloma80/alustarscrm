'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MainLayout } from '@/components/layout/main-layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { ArrowLeft, Save } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function NewLogisticsProviderPage() {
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
    service_types: [] as string[],
    service_areas: [] as string[],
    transport_modes: [] as string[],
    has_own_fleet: false,
    vehicle_types: [] as string[],
    has_warehouse: false,
    warehouse_area: '',
    payment_terms: '',
    status: 'ACTIVE',
    is_preferred: false,
    tags: '',
    notes: '',
  })
  
  const [saving, setSaving] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  const serviceTypes = [
    { value: 'DOMESTIC_TRUCK', label: '国内卡车运输' },
    { value: 'WAREHOUSE', label: '仓储服务' },
    { value: 'LOADING', label: '装卸服务' },
    { value: 'PORT_SERVICE', label: '港口服务' },
  ]

  const transportModes = [
    { value: 'TRUCK', label: '卡车' },
    { value: 'VAN', label: '厢式车' },
    { value: 'CONTAINER_TRUCK', label: '集装箱卡车' },
  ]

  const vehicleTypes = [
    { value: '4.2M', label: '4.2米' },
    { value: '6.8M', label: '6.8米' },
    { value: '9.6M', label: '9.6米' },
    { value: '13M', label: '13米' },
    { value: '17.5M', label: '17.5米' },
  ]

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    if (!formData.company_name) {
      alert('请填写公司名称')
      return
    }

    try {
      setSaving(true)

      // 准备数据
      const dataToInsert = {
        ...formData,
        warehouse_area: formData.warehouse_area ? parseFloat(formData.warehouse_area) : null,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : [],
      }

      const { data, error } = await supabase
        .from('logistics_providers')
        .insert([dataToInsert])
        .select()

      if (error) throw error

      alert('创建成功！')
      router.push('/service-providers/logistics')
    } catch (error) {
      console.error('Error creating provider:', error)
      alert('创建失败，请重试')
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

  return (
    <MainLayout>
      <div className="container mx-auto py-6 max-w-4xl">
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
          <h1 className="text-3xl font-bold">新增物流服务商</h1>
          <p className="text-muted-foreground mt-1">
            填写以下信息创建新的物流服务商
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 基本信息 */}
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
              <CardDescription>物流公司的基本信息</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="company_name">公司名称 *</Label>
                  <Input
                    id="company_name"
                    value={formData.company_name}
                    onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                    placeholder="例如: 上海顺达物流有限公司"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company_code">公司代码</Label>
                  <Input
                    id="company_code"
                    value={formData.company_code}
                    onChange={(e) => setFormData({ ...formData, company_code: e.target.value })}
                    placeholder="例如: SD-LOGISTICS-001"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="short_name">简称</Label>
                  <Input
                    id="short_name"
                    value={formData.short_name}
                    onChange={(e) => setFormData({ ...formData, short_name: e.target.value })}
                    placeholder="例如: 顺达物流"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="website">网站</Label>
                  <Input
                    id="website"
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    placeholder="https://example.com"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">地址</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="公司地址"
                />
              </div>
            </CardContent>
          </Card>

          {/* 联系方式 */}
          <Card>
            <CardHeader>
              <CardTitle>联系方式</CardTitle>
              <CardDescription>主要联系人信息</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contact_person">联系人</Label>
                  <Input
                    id="contact_person"
                    value={formData.contact_person}
                    onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                    placeholder="张经理"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact_title">职位</Label>
                  <Input
                    id="contact_title"
                    value={formData.contact_title}
                    onChange={(e) => setFormData({ ...formData, contact_title: e.target.value })}
                    placeholder="业务经理"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">邮箱</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="contact@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">电话</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="021-12345678"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mobile">手机</Label>
                  <Input
                    id="mobile"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    placeholder="13812345678"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wechat_id">微信号</Label>
                  <Input
                    id="wechat_id"
                    value={formData.wechat_id}
                    onChange={(e) => setFormData({ ...formData, wechat_id: e.target.value })}
                    placeholder="wechat_id"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 服务能力 */}
          <Card>
            <CardHeader>
              <CardTitle>服务能力</CardTitle>
              <CardDescription>提供的服务类型和范围</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>服务类型</Label>
                <div className="grid grid-cols-2 gap-2">
                  {serviceTypes.map((type) => (
                    <div key={type.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`service-${type.value}`}
                        checked={formData.service_types.includes(type.value)}
                        onCheckedChange={() => toggleArrayItem('service_types', type.value)}
                      />
                      <label
                        htmlFor={`service-${type.value}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        {type.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>运输方式</Label>
                <div className="grid grid-cols-3 gap-2">
                  {transportModes.map((mode) => (
                    <div key={mode.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`mode-${mode.value}`}
                        checked={formData.transport_modes.includes(mode.value)}
                        onCheckedChange={() => toggleArrayItem('transport_modes', mode.value)}
                      />
                      <label
                        htmlFor={`mode-${mode.value}`}
                        className="text-sm font-medium leading-none"
                      >
                        {mode.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="has_own_fleet"
                    checked={formData.has_own_fleet}
                    onCheckedChange={(checked) => 
                      setFormData({ ...formData, has_own_fleet: checked as boolean })
                    }
                  />
                  <label htmlFor="has_own_fleet" className="text-sm font-medium">
                    自有车队
                  </label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="has_warehouse"
                    checked={formData.has_warehouse}
                    onCheckedChange={(checked) => 
                      setFormData({ ...formData, has_warehouse: checked as boolean })
                    }
                  />
                  <label htmlFor="has_warehouse" className="text-sm font-medium">
                    有仓库
                  </label>
                </div>
              </div>

              {formData.has_own_fleet && (
                <div className="space-y-2">
                  <Label>车辆类型</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {vehicleTypes.map((vehicle) => (
                      <div key={vehicle.value} className="flex items-center space-x-2">
                        <Checkbox
                          id={`vehicle-${vehicle.value}`}
                          checked={formData.vehicle_types.includes(vehicle.value)}
                          onCheckedChange={() => toggleArrayItem('vehicle_types', vehicle.value)}
                        />
                        <label htmlFor={`vehicle-${vehicle.value}`} className="text-sm">
                          {vehicle.label}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {formData.has_warehouse && (
                <div className="space-y-2">
                  <Label htmlFor="warehouse_area">仓库面积 (平方米)</Label>
                  <Input
                    id="warehouse_area"
                    type="number"
                    value={formData.warehouse_area}
                    onChange={(e) => setFormData({ ...formData, warehouse_area: e.target.value })}
                    placeholder="5000"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* 其他信息 */}
          <Card>
            <CardHeader>
              <CardTitle>其他信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="payment_terms">付款条件</Label>
                  <Input
                    id="payment_terms"
                    value={formData.payment_terms}
                    onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                    placeholder="月结30天"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">状态</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">活跃</SelectItem>
                      <SelectItem value="INACTIVE">未激活</SelectItem>
                      <SelectItem value="SUSPENDED">暂停</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_preferred"
                  checked={formData.is_preferred}
                  onCheckedChange={(checked) => 
                    setFormData({ ...formData, is_preferred: checked as boolean })
                  }
                />
                <label htmlFor="is_preferred" className="text-sm font-medium">
                  优选服务商
                </label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags">标签 (用逗号分隔)</Label>
                <Input
                  id="tags"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  placeholder="推荐, 自有车队, 仓储"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">备注</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="其他备注信息..."
                  rows={4}
                />
              </div>
            </CardContent>
          </Card>

          {/* 提交按钮 */}
          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              取消
            </Button>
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
