"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Save, Mail, Globe, Bell, Palette } from "lucide-react"
import { MainLayout } from "@/components/layout/main-layout"

interface UserSettings {
  id?: string
  user_id?: string
  // SMTP Settings
  smtp_host?: string
  smtp_port?: number
  smtp_user?: string
  smtp_pass?: string
  smtp_from?: string
  smtp_secure?: boolean
  // RFQ Email Template
  rfq_email_company_name?: string
  rfq_email_subject?: string
  rfq_email_greeting?: string
  rfq_email_intro?: string
  rfq_email_closing?: string
  rfq_email_signature?: string
  rfq_email_footer?: string
  // Preferences
  language?: string
  timezone?: string
  currency?: string
  theme?: string
  email_notifications?: boolean
  push_notifications?: boolean
}

export default function UserSettingsPage() {
  const supabase = createClient()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [settings, setSettings] = useState<UserSettings>({
    smtp_port: 587,
    smtp_secure: false,
    language: 'zh',
    timezone: 'Asia/Shanghai',
    currency: 'CNY',
    theme: 'light',
    email_notifications: true,
    push_notifications: true,
  })

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        toast({
          title: "Error",
          description: "Please login first",
          variant: "destructive",
        })
        return
      }

      const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        throw error
      }

      if (data) {
        setSettings(data)
      }
    } catch (error: any) {
      console.error('Error loading settings:', error)
      toast({
        title: "Error",
        description: error.message || "Failed to load settings",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      const dataToSave = {
        ...settings,
        user_id: user.id,
        updated_at: new Date().toISOString(),
      }

      // Check if settings exist
      const { data: existing } = await supabase
        .from('user_settings')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (existing) {
        // Update
        const { error } = await supabase
          .from('user_settings')
          .update(dataToSave)
          .eq('user_id', user.id)

        if (error) throw error
      } else {
        // Insert
        const { error } = await supabase
          .from('user_settings')
          .insert([dataToSave])

        if (error) throw error
      }

      toast({
        title: "Success",
        description: "Settings saved successfully",
      })
    } catch (error: any) {
      console.error('Error saving settings:', error)
      toast({
        title: "Error",
        description: error.message || "Failed to save settings",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleChange = (field: keyof UserSettings, value: any) => {
    setSettings(prev => ({ ...prev, [field]: value }))
  }

  const fillDefaultTemplate = () => {
    setSettings(prev => ({
      ...prev,
      rfq_email_company_name: '贵公司',
      rfq_email_subject: '报价邀请函: {rfq_number}',
      rfq_email_greeting: '尊敬的供应商，您好！',
      rfq_email_intro: '我们诚邀您为以下项目提供报价：',
      rfq_email_closing: '请在截止日期前提供您的最优报价，如有疑问请随时联系我们。',
      rfq_email_signature: '此致敬礼！',
      rfq_email_footer: '期待您的及时回复！如有任何疑问，欢迎随时联系我们。'
    }))
    toast({
      title: "成功",
      description: "已填充默认中文模版",
    })
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">Loading...</div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">User Settings</h1>
        <p className="text-muted-foreground mt-2">Manage your personal preferences and configurations</p>
      </div>

      <Tabs defaultValue="smtp" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="smtp">
            <Mail className="h-4 w-4 mr-2" />
            SMTP
          </TabsTrigger>
          <TabsTrigger value="rfq">
            <Mail className="h-4 w-4 mr-2" />
            RFQ Email
          </TabsTrigger>
          <TabsTrigger value="preferences">
            <Globe className="h-4 w-4 mr-2" />
            Preferences
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="h-4 w-4 mr-2" />
            Notifications
          </TabsTrigger>
        </TabsList>

        {/* SMTP Settings */}
        <TabsContent value="smtp">
          <Card>
            <CardHeader>
              <CardTitle>SMTP Configuration</CardTitle>
              <CardDescription>Configure your email server settings for sending emails</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtp_host">SMTP Host</Label>
                  <Input
                    id="smtp_host"
                    placeholder="smtp.example.com"
                    value={settings.smtp_host || ''}
                    onChange={(e) => handleChange('smtp_host', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp_port">SMTP Port</Label>
                  <Input
                    id="smtp_port"
                    type="number"
                    placeholder="587"
                    value={settings.smtp_port || ''}
                    onChange={(e) => handleChange('smtp_port', parseInt(e.target.value))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="smtp_user">SMTP Username</Label>
                <Input
                  id="smtp_user"
                  placeholder="user@example.com"
                  value={settings.smtp_user || ''}
                  onChange={(e) => handleChange('smtp_user', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="smtp_pass">SMTP Password</Label>
                <Input
                  id="smtp_pass"
                  type="password"
                  placeholder="••••••••"
                  value={settings.smtp_pass || ''}
                  onChange={(e) => handleChange('smtp_pass', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="smtp_from">From Email Address</Label>
                <Input
                  id="smtp_from"
                  type="email"
                  placeholder="noreply@example.com"
                  value={settings.smtp_from || ''}
                  onChange={(e) => handleChange('smtp_from', e.target.value)}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="smtp_secure"
                  checked={settings.smtp_secure || false}
                  onCheckedChange={(checked) => handleChange('smtp_secure', checked)}
                />
                <Label htmlFor="smtp_secure">Use SSL/TLS</Label>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* RFQ Email Template */}
        <TabsContent value="rfq">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>RFQ Email Template</CardTitle>
                  <CardDescription>Customize your Request for Quotation email template</CardDescription>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={fillDefaultTemplate}
                  className="shrink-0"
                >
                  使用默认中文模版
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="rfq_email_company_name">公司名称</Label>
                <Input
                  id="rfq_email_company_name"
                  placeholder="贵公司"
                  value={settings.rfq_email_company_name || ''}
                  onChange={(e) => handleChange('rfq_email_company_name', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rfq_email_subject">邮件主题</Label>
                <Input
                  id="rfq_email_subject"
                  placeholder="报价邀请函: {rfq_number}"
                  value={settings.rfq_email_subject || ''}
                  onChange={(e) => handleChange('rfq_email_subject', e.target.value)}
                />
                <p className="text-sm text-muted-foreground">使用 {"{rfq_number}"} 作为 RFQ 编号占位符</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rfq_email_greeting">问候语</Label>
                <Input
                  id="rfq_email_greeting"
                  placeholder="尊敬的供应商，您好！"
                  value={settings.rfq_email_greeting || ''}
                  onChange={(e) => handleChange('rfq_email_greeting', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rfq_email_intro">开场白</Label>
                <Textarea
                  id="rfq_email_intro"
                  placeholder="我们诚邀您为以下项目提供报价："
                  rows={3}
                  value={settings.rfq_email_intro || ''}
                  onChange={(e) => handleChange('rfq_email_intro', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rfq_email_closing">结束语</Label>
                <Textarea
                  id="rfq_email_closing"
                  placeholder="请在截止日期前提供您的最优报价，如有疑问请随时联系我们。"
                  rows={2}
                  value={settings.rfq_email_closing || ''}
                  onChange={(e) => handleChange('rfq_email_closing', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rfq_email_signature">签名</Label>
                <Textarea
                  id="rfq_email_signature"
                  placeholder="此致敬礼！"
                  rows={3}
                  value={settings.rfq_email_signature || ''}
                  onChange={(e) => handleChange('rfq_email_signature', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rfq_email_footer">页脚信息</Label>
                <Textarea
                  id="rfq_email_footer"
                  placeholder="期待您的及时回复！如有任何疑问，欢迎随时联系我们。"
                  rows={2}
                  value={settings.rfq_email_footer || ''}
                  onChange={(e) => handleChange('rfq_email_footer', e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preferences */}
        <TabsContent value="preferences">
          <Card>
            <CardHeader>
              <CardTitle>Preferences</CardTitle>
              <CardDescription>Customize your application preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Select
                  value={settings.language || 'zh'}
                  onValueChange={(value) => handleChange('language', value)}
                >
                  <SelectTrigger id="language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="zh">中文 (Chinese)</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Select
                  value={settings.timezone || 'Asia/Shanghai'}
                  onValueChange={(value) => handleChange('timezone', value)}
                >
                  <SelectTrigger id="timezone">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Asia/Shanghai">Asia/Shanghai (UTC+8)</SelectItem>
                    <SelectItem value="Asia/Hong_Kong">Asia/Hong Kong (UTC+8)</SelectItem>
                    <SelectItem value="America/New_York">America/New York (UTC-5)</SelectItem>
                    <SelectItem value="America/Los_Angeles">America/Los Angeles (UTC-8)</SelectItem>
                    <SelectItem value="Europe/London">Europe/London (UTC+0)</SelectItem>
                    <SelectItem value="UTC">UTC</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <Select
                  value={settings.currency || 'CNY'}
                  onValueChange={(value) => handleChange('currency', value)}
                >
                  <SelectTrigger id="currency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CNY">CNY (¥)</SelectItem>
                    <SelectItem value="USD">USD ($)</SelectItem>
                    <SelectItem value="EUR">EUR (€)</SelectItem>
                    <SelectItem value="GBP">GBP (£)</SelectItem>
                    <SelectItem value="JPY">JPY (¥)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="theme">Theme</Label>
                <Select
                  value={settings.theme || 'light'}
                  onValueChange={(value) => handleChange('theme', value)}
                >
                  <SelectTrigger id="theme">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Notification Settings</CardTitle>
              <CardDescription>Manage how you receive notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="email_notifications">Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive notifications via email
                  </p>
                </div>
                <Switch
                  id="email_notifications"
                  checked={settings.email_notifications || false}
                  onCheckedChange={(checked) => handleChange('email_notifications', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="push_notifications">Push Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive push notifications in browser
                  </p>
                </div>
                <Switch
                  id="push_notifications"
                  checked={settings.push_notifications || false}
                  onCheckedChange={(checked) => handleChange('push_notifications', checked)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Save Button */}
      <div className="flex justify-end mt-6">
        <Button onClick={handleSave} disabled={saving} size="lg">
          <Save className="h-4 w-4 mr-2" />
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>
      </div>
    </MainLayout>
  )
}

