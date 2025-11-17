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

export default function EditInsuranceCompanyPage() {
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
    license_number: '',
    registration_capital: '',
    insurance_types: [] as string[],
    coverage_types: [] as string[],
    coverage_areas: [] as string[],
    max_coverage_amount: '',
    min_premium: '',
    typical_premium_rate: '',
    claim_settlement_period: '',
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

  const insuranceTypeOptions = [
    { value: 'CARGO_INSURANCE', label: '货物保险' },
    { value: 'CREDIT_INSURANCE', label: '信用保险' },
    { value: 'LIABILITY_INSURANCE', label: '责任保险' },
  ]

  const coverageTypeOptions = [
    { value: 'ALL_RISKS', label: '一切险' },
    { value: 'WPA', label: '水渍险' },
    { value: 'FPA', label: '平安险' },
    { value: 'WAR_RISK', label: '战争险' },
    { value: 'SRCC', label: '罢工险' },
  ]

  const coverageAreaOptions = [
    { value: 'WORLDWIDE', label: '全球' },
    { value: 'ASIA', label: '亚洲' },
    { value: 'EUROPE', label: '欧洲' },
    { value: 'AMERICAS', label: '美洲' },
  ]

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
        license_number: data.license_number || '',
        registration_capital: data.registration_capital?.toString() || '',
        insurance_types: data.insurance_types || [],
        coverage_types: data.coverage_types || [],
        coverage_areas: data.coverage_areas || [],
        max_coverage_amount: data.max_coverage_amount?.toString() || '',
        min_premium: data.min_premium?.toString() || '',
        typical_premium_rate: data.typical_premium_rate || '',
        claim_settlement_period: data.claim_settlement_period?.toString() || '',
        payment_terms: data.payment_terms || '',
        status: data.status || 'ACTIVE',
        is_preferred: data.is_preferred || false,
        tags: data.tags ? data.tags.join(', ') : '',
        notes: data.notes || '',
      })
    } catch (error) {
      console.error('Error loading company:', error)
      alert('加载失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    if (!formData.company_name) {
      alert('请填写公司名称')
      return
    }

    try {
      setSaving(true)

      const dataToUpdate = {
        ...formData,
        registration_capital: formData.registration_capital ? parseFloat(formData.registration_capital) : null,
        max_coverage_amount: formData.max_coverage_amount ? parseFloat(formData.max_coverage_amount) : null,
        min_premium: formData.min_premium ? parseFloat(formData.min_premium) : null,
        claim_settlement_period: formData.claim_settlement_period ? parseInt(formData.claim_settlement_period) : null,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : [],
      }

      const { error } = await supabase
        .from('insurance_companies')
        .update(dataToUpdate)
        .eq('id', params.id)

      if (error) throw error

      alert('更新成功！')
      router.push(`/service-providers/insurance/${params.id}`)
    } catch (error) {
      console.error('Error updating company:', error)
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
          <h1 className="text-3xl font-bold">编辑保险公司</h1>
          <p className="text-muted-foreground mt-1">修改 {formData.company_name} 的信息</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
              <CardDescription>保险公司的基本信息</CardDescription>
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
              <CardTitle>资质与保险产品</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="license_number">保险许可证号</Label>
                  <Input id="license_number" value={formData.license_number} onChange={(e) => setFormData({ ...formData, license_number: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="registration_capital">注册资本 (元)</Label>
                  <Input id="registration_capital" type="number" value={formData.registration_capital} onChange={(e) => setFormData({ ...formData, registration_capital: e.target.value })} />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>保险类型</Label>
                <div className="grid grid-cols-2 gap-2">
                  {insuranceTypeOptions.map((type) => (
                    <div key={type.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`insurance-${type.value}`}
                        checked={formData.insurance_types.includes(type.value)}
                        onCheckedChange={() => toggleArrayItem('insurance_types', type.value)}
                      />
                      <label htmlFor={`insurance-${type.value}`} className="text-sm font-medium">{type.label}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>承保类型</Label>
                <div className="grid grid-cols-2 gap-2">
                  {coverageTypeOptions.map((type) => (
                    <div key={type.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`coverage-${type.value}`}
                        checked={formData.coverage_types.includes(type.value)}
                        onCheckedChange={() => toggleArrayItem('coverage_types', type.value)}
                      />
                      <label htmlFor={`coverage-${type.value}`} className="text-sm font-medium">{type.label}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>承保区域</Label>
                <div className="grid grid-cols-2 gap-2">
                  {coverageAreaOptions.map((area) => (
                    <div key={area.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`area-${area.value}`}
                        checked={formData.coverage_areas.includes(area.value)}
                        onCheckedChange={() => toggleArrayItem('coverage_areas', area.value)}
                      />
                      <label htmlFor={`area-${area.value}`} className="text-sm font-medium">{area.label}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="max_coverage_amount">最大承保金额 (元)</Label>
                  <Input id="max_coverage_amount" type="number" value={formData.max_coverage_amount} onChange={(e) => setFormData({ ...formData, max_coverage_amount: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="min_premium">最低保费 (元)</Label>
                  <Input id="min_premium" type="number" value={formData.min_premium} onChange={(e) => setFormData({ ...formData, min_premium: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="typical_premium_rate">典型费率范围</Label>
                  <Input id="typical_premium_rate" value={formData.typical_premium_rate} onChange={(e) => setFormData({ ...formData, typical_premium_rate: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="claim_settlement_period">理赔周期 (天)</Label>
                  <Input id="claim_settlement_period" type="number" value={formData.claim_settlement_period} onChange={(e) => setFormData({ ...formData, claim_settlement_period: e.target.value })} />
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
                <label htmlFor="is_preferred" className="text-sm font-medium">优选公司</label>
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
