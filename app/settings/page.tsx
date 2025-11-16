"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Save, Building2 } from "lucide-react"
import { MainLayout } from "@/components/layout/main-layout"

interface CompanySettings {
  company_name?: string
  company_name_cn?: string
  company_address?: string
  company_address_cn?: string
  company_city?: string
  company_city_cn?: string
  company_state?: string
  company_postal_code?: string
  company_country?: string
  company_country_cn?: string
  company_phone?: string
  company_contact?: string
}

const COMPANY_SETTINGS_KEYS = [
  'company_name',
  'company_name_cn',
  'company_address',
  'company_address_cn',
  'company_city',
  'company_city_cn',
  'company_state',
  'company_postal_code',
  'company_country',
  'company_country_cn',
  'company_phone',
  'company_contact',
] as const

export default function SettingsPage() {
  const supabase = createClient()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [settings, setSettings] = useState<CompanySettings>({})

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('key, value')
        .in('key', COMPANY_SETTINGS_KEYS)

      if (error) throw error

      const settingsMap: CompanySettings = {}
      if (data) {
        data.forEach((item) => {
          const key = item.key as keyof CompanySettings
          settingsMap[key] = item.value
        })
      }

      setSettings(settingsMap)
    } catch (error: any) {
      console.error('Error loading company settings:', error)
      toast({
        title: "错误",
        description: error.message || "加载公司信息失败",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      // 准备要保存的设置数据
      const settingsToSave = COMPANY_SETTINGS_KEYS.map((key) => ({
        key,
        value: settings[key] || '',
        category: 'Company',
        description: getSettingDescription(key),
        updated_at: new Date().toISOString(),
      }))

      // 使用 upsert 更新或插入
      const { error } = await supabase
        .from('system_settings')
        .upsert(settingsToSave, {
          onConflict: 'key',
        })

      if (error) throw error

      toast({
        title: "成功",
        description: "公司信息已保存",
      })
    } catch (error: any) {
      console.error('Error saving company settings:', error)
      toast({
        title: "错误",
        description: error.message || "保存公司信息失败",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleChange = (field: keyof CompanySettings, value: string) => {
    setSettings(prev => ({ ...prev, [field]: value }))
  }

  const getSettingDescription = (key: string): string => {
    const descriptions: Record<string, string> = {
      company_name: '公司英文名称',
      company_name_cn: '公司中文名称',
      company_address: '公司英文地址',
      company_address_cn: '公司中文地址',
      company_city: '公司所在城市（英文）',
      company_city_cn: '公司所在城市（中文）',
      company_state: '公司所在省份/州',
      company_postal_code: '公司邮政编码',
      company_country: '公司所在国家（英文）',
      company_country_cn: '公司所在国家（中文）',
      company_phone: '公司电话',
      company_contact: '公司联系人/部门',
    }
    return descriptions[key] || ''
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">加载中...</div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <Building2 className="h-8 w-8" />
            公司信息配置
          </h1>
          <p className="text-muted-foreground mt-2">
            管理系统公司信息，这些信息将用于采购订单、报价单等文档中
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>基本信息</CardTitle>
            <CardDescription>配置公司的基本信息和联系方式</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 公司名称 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="company_name">公司名称（英文）</Label>
                <Input
                  id="company_name"
                  placeholder="Company Name (EN)"
                  value={settings.company_name || ''}
                  onChange={(e) => handleChange('company_name', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company_name_cn">公司名称（中文）</Label>
                <Input
                  id="company_name_cn"
                  placeholder="公司名称（中文）"
                  value={settings.company_name_cn || ''}
                  onChange={(e) => handleChange('company_name_cn', e.target.value)}
                />
              </div>
            </div>

            {/* 公司地址 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="company_address">公司地址（英文）</Label>
                <Input
                  id="company_address"
                  placeholder="Company Address (EN)"
                  value={settings.company_address || ''}
                  onChange={(e) => handleChange('company_address', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company_address_cn">公司地址（中文）</Label>
                <Input
                  id="company_address_cn"
                  placeholder="公司地址（中文）"
                  value={settings.company_address_cn || ''}
                  onChange={(e) => handleChange('company_address_cn', e.target.value)}
                />
              </div>
            </div>

            {/* 城市 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="company_city">城市（英文）</Label>
                <Input
                  id="company_city"
                  placeholder="City (EN)"
                  value={settings.company_city || ''}
                  onChange={(e) => handleChange('company_city', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company_city_cn">城市（中文）</Label>
                <Input
                  id="company_city_cn"
                  placeholder="城市（中文）"
                  value={settings.company_city_cn || ''}
                  onChange={(e) => handleChange('company_city_cn', e.target.value)}
                />
              </div>
            </div>

            {/* 省份/州和邮编 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="company_state">省份/州</Label>
                <Input
                  id="company_state"
                  placeholder="State/Province"
                  value={settings.company_state || ''}
                  onChange={(e) => handleChange('company_state', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company_postal_code">邮政编码</Label>
                <Input
                  id="company_postal_code"
                  placeholder="Postal Code"
                  value={settings.company_postal_code || ''}
                  onChange={(e) => handleChange('company_postal_code', e.target.value)}
                />
              </div>
            </div>

            {/* 国家 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="company_country">国家（英文）</Label>
                <Input
                  id="company_country"
                  placeholder="Country (EN)"
                  value={settings.company_country || ''}
                  onChange={(e) => handleChange('company_country', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company_country_cn">国家（中文）</Label>
                <Input
                  id="company_country_cn"
                  placeholder="国家（中文）"
                  value={settings.company_country_cn || ''}
                  onChange={(e) => handleChange('company_country_cn', e.target.value)}
                />
              </div>
            </div>

            {/* 联系信息 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="company_phone">公司电话</Label>
                <Input
                  id="company_phone"
                  placeholder="+86-21-12345678"
                  value={settings.company_phone || ''}
                  onChange={(e) => handleChange('company_phone', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company_contact">联系人/部门</Label>
                <Input
                  id="company_contact"
                  placeholder="采购部"
                  value={settings.company_contact || ''}
                  onChange={(e) => handleChange('company_contact', e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end mt-6">
          <Button onClick={handleSave} disabled={saving} size="lg">
            <Save className="h-4 w-4 mr-2" />
            {saving ? '保存中...' : '保存设置'}
          </Button>
        </div>
      </div>
    </MainLayout>
  )
}
