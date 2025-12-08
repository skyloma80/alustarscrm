"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Save, Building2, Bot, Settings as SettingsIcon, CreditCard, User, Truck, Database, Users as UsersIcon } from "lucide-react"
import { MainLayout } from "@/components/layout/main-layout"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { GlobalRFQAgent } from "@/components/settings/global-rfq-agent"
import { BasicConfigTab } from "@/components/settings/basic-config-tab"
import { ServiceProvidersTab } from "@/components/settings/service-providers-tab"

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

interface AIServiceConfig {
  provider?: string
  api_key?: string
  api_base_url?: string
  default_model?: string
  default_temperature?: number
  default_max_tokens?: number
  rfq_analysis_prompt?: string  // 全局 RFQ 分析提示词
}

interface AppBasicInfo {
  app_name?: string
  app_version?: string
  default_currency?: string
  default_language?: string
  session_timeout?: number
}

interface BankInfo {
  beneficiary_name?: string
  account_number?: string
  bank_name?: string
  bank_address?: string
  swift_code?: string
  intermediary_bank_name?: string
  intermediary_swift_code?: string
}

export default function SettingsPage() {
  const supabase = createClient()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('company')
  
  // 各配置项的状态
  const [companyInfo, setCompanyInfo] = useState<CompanySettings>({})
  const [aiServiceConfig, setAIServiceConfig] = useState<AIServiceConfig>({})
  const [appBasicInfo, setAppBasicInfo] = useState<AppBasicInfo>({})
  const [bankInfo, setBankInfo] = useState<BankInfo>({})

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      // 从 app_config 表读取所有配置
      const { data, error } = await supabase
        .from('app_config')
        .select('config_key, config_value')
        .in('config_key', ['company_info', 'ai_service_config', 'app_basic_info', 'bank_info'])

      if (error) throw error

      // 分配到各个状态
      data?.forEach((config: any) => {
        switch (config.config_key) {
          case 'company_info':
            setCompanyInfo(config.config_value || {})
            break
          case 'ai_service_config':
            setAIServiceConfig(config.config_value || {})
            break
          case 'app_basic_info':
            setAppBasicInfo(config.config_value || {})
            break
          case 'bank_info':
            setBankInfo(config.config_value || {})
            break
        }
      })
    } catch (error: any) {
      console.error('Error loading settings:', error)
      toast({
        title: "错误",
        description: error.message || "加载配置失败",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (configKey: string) => {
    setSaving(true)
    try {
      let configData: any = {}
      let configName = ''
      let configDescription = ''
      let configType = 'system'
      let configGroup = ''

      switch (configKey) {
        case 'company_info':
          configData = companyInfo
          configName = '公司信息'
          configDescription = '公司基本信息配置'
          configGroup = 'company'
          break
        case 'ai_service_config':
          configData = aiServiceConfig
          configName = 'AI 服务配置'
          configDescription = 'AI 服务提供商和模型配置'
          configType = 'ai'
          configGroup = 'service'
          break
        case 'app_basic_info':
          configData = appBasicInfo
          configName = '应用基础信息'
          configDescription = '应用名称、版本等基础信息'
          configGroup = 'basic'
          break
        case 'bank_info':
          configData = bankInfo
          configName = '银行信息'
          configDescription = '公司收款银行账户信息'
          configGroup = 'finance'
          break
      }

      const { error } = await supabase
        .from('app_config')
        .upsert({
          config_key: configKey,
          config_name: configName,
          config_description: configDescription,
          config_value: configData,
          config_type: configType,
          config_group: configGroup,
          is_active: true,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'config_key',
        })

      if (error) throw error

      toast({
        title: "成功",
        description: `${configName}已保存`,
      })
    } catch (error: any) {
      console.error('Error saving settings:', error)
      toast({
        title: "错误",
        description: error.message || "保存配置失败",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleCompanyChange = (field: keyof CompanySettings, value: string) => {
    setCompanyInfo(prev => ({ ...prev, [field]: value }))
  }

  const handleAIChange = (field: keyof AIServiceConfig, value: string | number) => {
    setAIServiceConfig(prev => ({ ...prev, [field]: value }))
  }

  const handleAppBasicChange = (field: keyof AppBasicInfo, value: string | number) => {
    setAppBasicInfo(prev => ({ ...prev, [field]: value }))
  }

  const handleBankChange = (field: keyof BankInfo, value: string) => {
    setBankInfo(prev => ({ ...prev, [field]: value }))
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
      <div className="container mx-auto p-6 max-w-6xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <SettingsIcon className="h-8 w-8" />
            系统配置中心
          </h1>
          <p className="text-muted-foreground mt-2">
            管理系统全局配置，包括公司信息、AI 服务、应用基础设置等
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-7">
            <TabsTrigger value="company" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              公司信息
            </TabsTrigger>
            <TabsTrigger value="bank" className="flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              银行信息
            </TabsTrigger>
            <TabsTrigger value="ai" className="flex items-center gap-2">
              <Bot className="h-4 w-4" />
              AI服务
            </TabsTrigger>
            <TabsTrigger value="agents" className="flex items-center gap-2">
              <Bot className="h-4 w-4" />
              AI Agents
            </TabsTrigger>
            <TabsTrigger value="app" className="flex items-center gap-2">
              <SettingsIcon className="h-4 w-4" />
              应用设置
            </TabsTrigger>
            <TabsTrigger value="config" className="flex items-center gap-2">
              <Database className="h-4 w-4" />
              基础配置
            </TabsTrigger>
            <TabsTrigger value="providers" className="flex items-center gap-2">
              <UsersIcon className="h-4 w-4" />
              服务商
            </TabsTrigger>
          </TabsList>

          {/* 公司信息 Tab */}
          <TabsContent value="company">
            <Card>
              <CardHeader>
                <CardTitle>公司基本信息</CardTitle>
                <CardDescription>配置公司的基本信息和联系方式，用于采购订单、报价单等文档中</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* 公司名称 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="company_name">公司名称（英文）</Label>
                    <Input
                      id="company_name"
                      placeholder="Company Name (EN)"
                      value={companyInfo.company_name || ''}
                      onChange={(e) => handleCompanyChange('company_name', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company_name_cn">公司名称（中文）</Label>
                    <Input
                      id="company_name_cn"
                      placeholder="公司名称（中文）"
                      value={companyInfo.company_name_cn || ''}
                      onChange={(e) => handleCompanyChange('company_name_cn', e.target.value)}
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
                      value={companyInfo.company_address || ''}
                      onChange={(e) => handleCompanyChange('company_address', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company_address_cn">公司地址（中文）</Label>
                    <Input
                      id="company_address_cn"
                      placeholder="公司地址（中文）"
                      value={companyInfo.company_address_cn || ''}
                      onChange={(e) => handleCompanyChange('company_address_cn', e.target.value)}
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
                      value={companyInfo.company_city || ''}
                      onChange={(e) => handleCompanyChange('company_city', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company_city_cn">城市（中文）</Label>
                    <Input
                      id="company_city_cn"
                      placeholder="城市（中文）"
                      value={companyInfo.company_city_cn || ''}
                      onChange={(e) => handleCompanyChange('company_city_cn', e.target.value)}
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
                      value={companyInfo.company_state || ''}
                      onChange={(e) => handleCompanyChange('company_state', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company_postal_code">邮政编码</Label>
                    <Input
                      id="company_postal_code"
                      placeholder="Postal Code"
                      value={companyInfo.company_postal_code || ''}
                      onChange={(e) => handleCompanyChange('company_postal_code', e.target.value)}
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
                      value={companyInfo.company_country || ''}
                      onChange={(e) => handleCompanyChange('company_country', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company_country_cn">国家（中文）</Label>
                    <Input
                      id="company_country_cn"
                      placeholder="国家（中文）"
                      value={companyInfo.company_country_cn || ''}
                      onChange={(e) => handleCompanyChange('company_country_cn', e.target.value)}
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
                      value={companyInfo.company_phone || ''}
                      onChange={(e) => handleCompanyChange('company_phone', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company_contact">联系人/部门</Label>
                    <Input
                      id="company_contact"
                      placeholder="采购部"
                      value={companyInfo.company_contact || ''}
                      onChange={(e) => handleCompanyChange('company_contact', e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
            <div className="flex justify-end mt-6">
              <Button onClick={() => handleSave('company_info')} disabled={saving} size="lg">
                <Save className="h-4 w-4 mr-2" />
                {saving ? '保存中...' : '保存公司信息'}
              </Button>
            </div>
          </TabsContent>

          {/* 银行信息 Tab */}
          <TabsContent value="bank">
            <Card>
              <CardHeader>
                <CardTitle>公司银行账户信息</CardTitle>
                <CardDescription>配置公司用于收款的银行账户信息，将显示在发票等单据中</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="beneficiary_name">受益人名称</Label>
                  <Input
                    id="beneficiary_name"
                    placeholder="CHONGQING WEDO CO.,LTD"
                    value={bankInfo.beneficiary_name || ''}
                    onChange={(e) => handleBankChange('beneficiary_name', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="account_number">银行账号</Label>
                  <Input
                    id="account_number"
                    placeholder="113070692357"
                    value={bankInfo.account_number || ''}
                    onChange={(e) => handleBankChange('account_number', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bank_name">开户银行名称</Label>
                  <Input
                    id="bank_name"
                    placeholder="BANK OF CHINA JIANGBEI SUB-BRANCH CHONGQING"
                    value={bankInfo.bank_name || ''}
                    onChange={(e) => handleBankChange('bank_name', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bank_address">开户银行地址</Label>
                  <Input
                    id="bank_address"
                    placeholder="18 JIANXIN NORTH ROAD, JIANGBEI DISTRICT 400020 CHONGQING CHINA"
                    value={bankInfo.bank_address || ''}
                    onChange={(e) => handleBankChange('bank_address', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="swift_code">SWIFT CODE</Label>
                  <Input
                    id="swift_code"
                    placeholder="BKCHCNBJ59A"
                    value={bankInfo.swift_code || ''}
                    onChange={(e) => handleBankChange('swift_code', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="intermediary_bank_name">中转银行名称 (可选)</Label>
                  <Input
                    id="intermediary_bank_name"
                    placeholder="BANK OF CHINA NEW YORK NY"
                    value={bankInfo.intermediary_bank_name || ''}
                    onChange={(e) => handleBankChange('intermediary_bank_name', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="intermediary_swift_code">中转银行 SWIFT CODE (可选)</Label>
                  <Input
                    id="intermediary_swift_code"
                    placeholder="BKCHUS33"
                    value={bankInfo.intermediary_swift_code || ''}
                    onChange={(e) => handleBankChange('intermediary_swift_code', e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>
            <div className="flex justify-end mt-6">
              <Button onClick={() => handleSave('bank_info')} disabled={saving} size="lg">
                <Save className="h-4 w-4 mr-2" />
                {saving ? '保存中...' : '保存银行信息'}
              </Button>
            </div>
          </TabsContent>

          {/* AI 服务配置 Tab */}
          <TabsContent value="ai">
            <Card>
              <CardHeader>
                <CardTitle>AI 服务配置</CardTitle>
                <CardDescription>配置 AI 解析服务的连接信息和参数</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="ai_api_key">API密钥</Label>
                    <Input
                      id="ai_api_key"
                      type="password"
                      placeholder="sk-xxxxxxxxxxxxxxxx"
                      value={aiServiceConfig.api_key || ''}
                      onChange={(e) => handleAIChange('api_key', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ai_api_base_url">服务地址</Label>
                    <Input
                      id="ai_api_base_url"
                      placeholder="https://api.deepseek.com/v1"
                      value={aiServiceConfig.api_base_url || ''}
                      onChange={(e) => handleAIChange('api_base_url', e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="ai_default_model">模型名称</Label>
                    <Input
                      id="ai_default_model"
                      placeholder="deepseek-reasoner"
                      value={aiServiceConfig.default_model || ''}
                      onChange={(e) => handleAIChange('default_model', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ai_temperature">温度</Label>
                    <Input
                      id="ai_temperature"
                      type="number"
                      step="0.1"
                      min="0"
                      max="2"
                      placeholder="0.2"
                      value={aiServiceConfig.default_temperature || ''}
                      onChange={(e) => handleAIChange('default_temperature', parseFloat(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ai_max_tokens">最大Token</Label>
                    <Input
                      id="ai_max_tokens"
                      type="number"
                      placeholder="64000"
                      value={aiServiceConfig.default_max_tokens || ''}
                      onChange={(e) => handleAIChange('default_max_tokens', parseInt(e.target.value))}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
            <div className="flex justify-end mt-6">
              <Button onClick={() => handleSave('ai_service_config')} disabled={saving} size="lg">
                <Save className="h-4 w-4 mr-2" />
                {saving ? '保存中...' : '保存AI配置'}
              </Button>
            </div>
          </TabsContent>

          {/* AI Agents 配置 Tab */}
          <TabsContent value="agents">
            <GlobalRFQAgent 
              onSave={() => {
                loadSettings();
                toast({
                  title: "保存成功",
                  description: "全局 Agent 配置已更新",
                });
              }}
            />
          </TabsContent>

          {/* 应用基础设置 Tab */}
          <TabsContent value="app">
            <Card>
              <CardHeader>
                <CardTitle>应用基础设置</CardTitle>
                <CardDescription>配置应用名称、版本、默认语言等基础信息</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="app_name">应用名称</Label>
                    <Input
                      id="app_name"
                      placeholder="AluStars"
                      value={appBasicInfo.app_name || ''}
                      onChange={(e) => handleAppBasicChange('app_name', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="app_version">应用版本</Label>
                    <Input
                      id="app_version"
                      placeholder="2.0.0"
                      value={appBasicInfo.app_version || ''}
                      onChange={(e) => handleAppBasicChange('app_version', e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="default_currency">默认货币</Label>
                    <Input
                      id="default_currency"
                      placeholder="USD"
                      value={appBasicInfo.default_currency || ''}
                      onChange={(e) => handleAppBasicChange('default_currency', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="default_language">默认语言</Label>
                    <Input
                      id="default_language"
                      placeholder="zh-CN"
                      value={appBasicInfo.default_language || ''}
                      onChange={(e) => handleAppBasicChange('default_language', e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="session_timeout">会话超时（秒）</Label>
                  <Input
                    id="session_timeout"
                    type="number"
                    placeholder="3600"
                    value={appBasicInfo.session_timeout || ''}
                    onChange={(e) => handleAppBasicChange('session_timeout', parseInt(e.target.value))}
                  />
                  <p className="text-sm text-muted-foreground">用户会话超时时间，默认 3600 秒（1小时）</p>
                </div>
              </CardContent>
            </Card>
            <div className="flex justify-end mt-6">
              <Button onClick={() => handleSave('app_basic_info')} disabled={saving} size="lg">
                <Save className="h-4 w-4 mr-2" />
                {saving ? '保存中...' : '保存应用设置'}
              </Button>
            </div>
          </TabsContent>

          {/* 基础配置 Tab */}
          <TabsContent value="config">
            <BasicConfigTab />
          </TabsContent>

          {/* 服务商管理 Tab */}
          <TabsContent value="providers">
            <ServiceProvidersTab />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  )
}
