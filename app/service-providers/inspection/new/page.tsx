'use client'

import { useState } from 'react'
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
import { useRouter } from 'next/navigation'

export default function NewInspectionAgencyPage() {
  const [formData, setFormData] = useState({
    agency_name: '',
    agency_code: '',
    short_name: '',
    contact_person: '',
    contact_title: '',
    email: '',
    phone: '',
    mobile: '',
    wechat_id: '',
    address: '',
    website: '',
    certifications: [] as string[],
    license_number: '',
    inspection_types: [] as string[],
    industry_focus: [] as string[],
    has_lab: false,
    lab_locations: '',
    typical_cost_range: '',
    payment_terms: '',
    status: 'ACTIVE',
    is_preferred: false,
    tags: '',
    notes: '',
  })
  
  const [saving, setSaving] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  const certificationOptions = [
    { value: 'ISO17020', label: 'ISO 17020' },
    { value: 'CNAS', label: 'CNAS' },
    { value: 'UKAS', label: 'UKAS' },
    { value: 'ILAC', label: 'ILAC' },
  ]

  const inspectionTypeOptions = [
    { value: 'PRE_PRODUCTION', label: '产前检验' },
    { value: 'DURING_PRODUCTION', label: '中期检验' },
    { value: 'PRE_SHIPMENT', label: '装运前检验' },
    { value: 'LOADING_SUPERVISION', label: '装柜监督' },
    { value: 'FACTORY_AUDIT', label: '工厂审核' },
  ]

  const industryOptions = [
    { value: 'ELECTRONICS', label: '电子产品' },
    { value: 'TEXTILE', label: '纺织品' },
    { value: 'MACHINERY', label: '机械设备' },
    { value: 'FOOD', label: '食品' },
    { value: 'TOYS', label: '玩具' },
    { value: 'FURNITURE', label: '家具' },
  ]

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    if (!formData.agency_name) {
      alert('请填写机构名称')
      return
    }

    try {
      setSaving(true)

      const dataToInsert = {
        ...formData,
        lab_locations: formData.lab_locations ? formData.lab_locations.split(',').map(l => l.trim()) : [],
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : [],
      }

      const { data, error } = await supabase
        .from('inspection_agencies')
        .insert([dataToInsert])
        .select()

      if (error) throw error

      alert('创建成功！')
      router.push('/service-providers/inspection')
    } catch (error) {
      console.error('Error creating agency:', error)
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
        <div className="mb-6">
          <Button variant="ghost" onClick={() => router.back()} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回列表
          </Button>
          <h1 className="text-3xl font-bold">新增质检机构</h1>
          <p className="text-muted-foreground mt-1">填写以下信息创建新的质检机构</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
              <CardDescription>质检机构的基本信息</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="agency_name">机构名称 *</Label>
                  <Input
                    id="agency_name"
                    value={formData.agency_name}
                    onChange={(e) => setFormData({ ...formData, agency_name: e.target.value })}
                    placeholder="例如: SGS通标标准技术服务有限公司"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="agency_code">机构代码</Label>
                  <Input
                    id="agency_code"
                    value={formData.agency_code}
                    onChange={(e) => setFormData({ ...formData, agency_code: e.target.value })}
                    placeholder="例如: SGS-001"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="short_name">简称</Label>
                  <Input
                    id="short_name"
                    value={formData.short_name}
                    onChange={(e) => setFormData({ ...formData, short_name: e.target.value })}
                    placeholder="例如: SGS"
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
                  placeholder="机构地址"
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
              <div className="space-y-2">
                <Label htmlFor="license_number">营业执照号</Label>
                <Input id="license_number" value={formData.license_number} onChange={(e) => setFormData({ ...formData, license_number: e.target.value })} />
              </div>
              
              <div className="space-y-2">
                <Label>认证资质</Label>
                <div className="grid grid-cols-2 gap-2">
                  {certificationOptions.map((cert) => (
                    <div key={cert.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`cert-${cert.value}`}
                        checked={formData.certifications.includes(cert.value)}
                        onCheckedChange={() => toggleArrayItem('certifications', cert.value)}
                      />
                      <label htmlFor={`cert-${cert.value}`} className="text-sm font-medium">{cert.label}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>检验类型</Label>
                <div className="grid grid-cols-2 gap-2">
                  {inspectionTypeOptions.map((type) => (
                    <div key={type.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`type-${type.value}`}
                        checked={formData.inspection_types.includes(type.value)}
                        onCheckedChange={() => toggleArrayItem('inspection_types', type.value)}
                      />
                      <label htmlFor={`type-${type.value}`} className="text-sm font-medium">{type.label}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>行业聚焦</Label>
                <div className="grid grid-cols-2 gap-2">
                  {industryOptions.map((ind) => (
                    <div key={ind.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`industry-${ind.value}`}
                        checked={formData.industry_focus.includes(ind.value)}
                        onCheckedChange={() => toggleArrayItem('industry_focus', ind.value)}
                      />
                      <label htmlFor={`industry-${ind.value}`} className="text-sm font-medium">{ind.label}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="has_lab"
                  checked={formData.has_lab}
                  onCheckedChange={(checked) => setFormData({ ...formData, has_lab: checked as boolean })}
                />
                <label htmlFor="has_lab" className="text-sm font-medium">有实验室</label>
              </div>

              {formData.has_lab && (
                <div className="space-y-2">
                  <Label htmlFor="lab_locations">实验室位置 (用逗号分隔)</Label>
                  <Input
                    id="lab_locations"
                    value={formData.lab_locations}
                    onChange={(e) => setFormData({ ...formData, lab_locations: e.target.value })}
                    placeholder="上海, 深圳, 广州"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>其他信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="typical_cost_range">典型费用范围</Label>
                  <Input id="typical_cost_range" value={formData.typical_cost_range} onChange={(e) => setFormData({ ...formData, typical_cost_range: e.target.value })} placeholder="$500-$2000" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="payment_terms">付款条件</Label>
                  <Input id="payment_terms" value={formData.payment_terms} onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })} placeholder="检验后付款" />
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
                <label htmlFor="is_preferred" className="text-sm font-medium">优选机构</label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags">标签 (用逗号分隔)</Label>
                <Input id="tags" value={formData.tags} onChange={(e) => setFormData({ ...formData, tags: e.target.value })} placeholder="推荐, CNAS认证" />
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
