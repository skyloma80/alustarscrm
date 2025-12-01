"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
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
  // Inquiry Email Template
  inquiry_email_company_name?: string
  inquiry_email_greeting?: string
  inquiry_email_closing?: string
  inquiry_email_signature?: string
  inquiry_email_footer?: string
  // Quotation Email Template
  quotation_email_subject?: string
  quotation_email_greeting?: string
  quotation_email_intro?: string
  quotation_email_payment_terms?: string
  quotation_email_validity?: string
  quotation_email_closing?: string
  quotation_email_signature?: string
  quotation_email_footer?: string
  // Order Confirmation Email Template
  order_email_subject?: string
  order_email_greeting?: string
  order_email_confirmation?: string
  order_email_delivery_note?: string
  order_email_notes?: string
  order_email_signature?: string
  // Shipment Email Template
  shipment_email_subject?: string
  shipment_email_greeting?: string
  shipment_email_tracking_info?: string
  shipment_email_signature?: string
  // Payment Reminder Email Template
  payment_email_subject?: string
  payment_email_greeting?: string
  payment_email_reminder?: string
  payment_email_bank_info?: string
  payment_email_signature?: string
  // Preferences
  language?: string
  timezone?: string
  currency?: string
  created_at?: string
  updated_at?: string
  theme?: string
  email_notifications?: boolean
  push_notifications?: boolean
}

export default function UserSettingsPage() {
  const supabase = createClient()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<string>("smtp")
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
      description: "已填充默认RFQ模版",
    })
  }

  const fillDefaultInquiryTemplate = () => {
    setSettings(prev => ({
      ...prev,
      inquiry_email_company_name: '贵公司',
      inquiry_email_greeting: '您好！我司现有一批货物需要询价，详情如下：',
      inquiry_email_closing: '请您根据以上信息提供详细报价。',
      inquiry_email_signature: '期待您的回复，谢谢！\n\n此致\n敬礼',
      inquiry_email_footer: '如有任何疑问，欢迎随时联系我们。'
    }))
    toast({
      title: "成功",
      description: "已填充默认询价模版",
    })
  }

  const fillDefaultQuotationTemplate = () => {
    setSettings(prev => ({
      ...prev,
      quotation_email_subject: 'Quotation {quotation_number} - {company_name}',
      quotation_email_greeting: 'Dear {customer_name},',
      quotation_email_intro: 'Thank you for your inquiry. We are pleased to provide you with the following quotation based on your requirements:',
      quotation_email_payment_terms: 'Payment Terms: 30% deposit, 70% balance before shipment',
      quotation_email_validity: 'This quotation is valid for 30 days',
      quotation_email_closing: 'Should you have any questions or require further clarification, please do not hesitate to contact us. We look forward to working with you!',
      quotation_email_signature: 'Best regards',
      quotation_email_footer: '{company_name} | Tel: XXX | Email: XXX'
    }))
    toast({
      title: "成功",
      description: "已填充默认报价邮件模版（英文版）",
    })
  }

  const fillDefaultOrderTemplate = () => {
    setSettings(prev => ({
      ...prev,
      order_email_subject: '订单确认 {order_number}',
      order_email_greeting: '尊敬的{customer_name}，您好！',
      order_email_confirmation: '感谢您的订购！我们已收到您的订单，详情如下：',
      order_email_delivery_note: '预计交货时间：{delivery_date}',
      order_email_notes: '如有任何变更或疑问，请及时与我们联系。',
      order_email_signature: '谢谢您的信任与支持！\n\n此致\n敬礼'
    }))
    toast({
      title: "成功",
      description: "已填充默认订单确认模版",
    })
  }

  const fillDefaultShipmentTemplate = () => {
    setSettings(prev => ({
      ...prev,
      shipment_email_subject: 'Shipment Notification - Order {order_number}',
      shipment_email_greeting: 'Dear {customer_name},',
      shipment_email_tracking_info: 'Your order has been shipped!\n\nTracking Number: {tracking_number}\nCarrier: {carrier}\nEstimated Delivery: {estimated_delivery}\n\nYou can track your shipment at: {tracking_url}',
      shipment_email_signature: 'Thank you for your business!\n\nBest regards'
    }))
    toast({
      title: "成功",
      description: "已填充默认发货通知模版（英文版）",
    })
  }

  const fillDefaultPaymentTemplate = () => {
    setSettings(prev => ({
      ...prev,
      payment_email_subject: '付款提醒 - 发票 {invoice_number}',
      payment_email_greeting: '尊敬的{customer_name}，您好！',
      payment_email_reminder: '根据我们的记录，以下发票即将/已到期，请您安排付款：\n\n发票号：{invoice_number}\n金额：{amount} {currency}\n到期日：{due_date}',
      payment_email_bank_info: '银行账户信息：\n户名：XXX\n账号：XXX\n开户行：XXX',
      payment_email_signature: '如已付款，请忽略此邮件。谢谢！\n\n此致\n敬礼'
    }))
    toast({
      title: "成功",
      description: "已填充默认付款提醒模版",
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
      <div className="p-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">用户设置</h1>
          <p className="mt-1 text-muted-foreground">管理您的个人偏好和配置</p>
        </div>

        {/* Layout with Sidebar and Content */}
        <div className="flex flex-col gap-8 md:flex-row">
          {/* Sidebar Navigation */}
          <aside className="w-full md:w-1/4 lg:w-1/5">
            <nav className="flex flex-col space-y-1">
              <Button
                variant={activeTab === "smtp" ? "secondary" : "ghost"}
                className={`justify-start gap-3 ${
                  activeTab === "smtp"
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted"
                }`}
                onClick={() => setActiveTab("smtp")}
              >
                <Mail className="h-4 w-4" />
                SMTP配置
              </Button>
              
              <div className="pt-2 pb-1 px-3 text-xs font-semibold text-muted-foreground">
                邮件模板
              </div>
              
              <Button
                variant={activeTab === "quotation" ? "secondary" : "ghost"}
                className={`justify-start gap-3 ${
                  activeTab === "quotation"
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted"
                }`}
                onClick={() => setActiveTab("quotation")}
              >
                <Mail className="h-4 w-4" />
                报价邮件
              </Button>
              
              <Button
                variant={activeTab === "order" ? "secondary" : "ghost"}
                className={`justify-start gap-3 ${
                  activeTab === "order"
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted"
                }`}
                onClick={() => setActiveTab("order")}
              >
                <Mail className="h-4 w-4" />
                订单邮件
              </Button>
              
              <Button
                variant={activeTab === "rfq" ? "secondary" : "ghost"}
                className={`justify-start gap-3 ${
                  activeTab === "rfq"
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted"
                }`}
                onClick={() => setActiveTab("rfq")}
              >
                <Mail className="h-4 w-4" />
                RFQ邮件
              </Button>
              
              <Button
                variant={activeTab === "inquiry" ? "secondary" : "ghost"}
                className={`justify-start gap-3 ${
                  activeTab === "inquiry"
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted"
                }`}
                onClick={() => setActiveTab("inquiry")}
              >
                <Mail className="h-4 w-4" />
                询价邮件
              </Button>
              
              <Button
                variant={activeTab === "shipment" ? "secondary" : "ghost"}
                className={`justify-start gap-3 ${
                  activeTab === "shipment"
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted"
                }`}
                onClick={() => setActiveTab("shipment")}
              >
                <Mail className="h-4 w-4" />
                发货邮件
              </Button>
              
              <Button
                variant={activeTab === "payment" ? "secondary" : "ghost"}
                className={`justify-start gap-3 ${
                  activeTab === "payment"
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted"
                }`}
                onClick={() => setActiveTab("payment")}
              >
                <Mail className="h-4 w-4" />
                付款邮件
              </Button>
              
              <div className="pt-2 pb-1 px-3 text-xs font-semibold text-muted-foreground">
                系统设置
              </div>
              
              <Button
                variant={activeTab === "preferences" ? "secondary" : "ghost"}
                className={`justify-start gap-3 ${
                  activeTab === "preferences"
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted"
                }`}
                onClick={() => setActiveTab("preferences")}
              >
                <Globe className="h-4 w-4" />
                偏好设置
              </Button>
              
              <Button
                variant={activeTab === "notifications" ? "secondary" : "ghost"}
                className={`justify-start gap-3 ${
                  activeTab === "notifications"
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted"
                }`}
                onClick={() => setActiveTab("notifications")}
              >
                <Bell className="h-4 w-4" />
                通知设置
              </Button>
            </nav>
          </aside>

          {/* Main Content Area */}
          <div className="w-full md:w-3/4 lg:w-4/5">

        {/* SMTP Settings */}
        {activeTab === "smtp" && (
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
        )}

        {/* RFQ Email Template */}
        {activeTab === "rfq" && (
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
        )}

        {/* Quotation Email Template */}
        {activeTab === "quotation" && (
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>报价邮件模板</CardTitle>
                  <CardDescription>自定义向客户发送的报价邮件模板</CardDescription>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={fillDefaultQuotationTemplate}
                  className="shrink-0"
                >
                  使用默认模板
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="quotation_email_subject">Email Subject</Label>
                <Input
                  id="quotation_email_subject"
                  placeholder="Quotation {quotation_number} - {company_name}"
                  value={settings.quotation_email_subject || ''}
                  onChange={(e) => handleChange('quotation_email_subject', e.target.value)}
                />
                <p className="text-sm text-muted-foreground">Available placeholders: {"{quotation_number}"}, {"{company_name}"}, {"{customer_name}"}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="quotation_email_greeting">Greeting</Label>
                <Input
                  id="quotation_email_greeting"
                  placeholder="Dear {customer_name},"
                  value={settings.quotation_email_greeting || ''}
                  onChange={(e) => handleChange('quotation_email_greeting', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quotation_email_intro">Introduction</Label>
                <Textarea
                  id="quotation_email_intro"
                  placeholder="Thank you for your inquiry. We are pleased to provide you with the following quotation based on your requirements:"
                  rows={2}
                  value={settings.quotation_email_intro || ''}
                  onChange={(e) => handleChange('quotation_email_intro', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quotation_email_payment_terms">Payment Terms</Label>
                <Textarea
                  id="quotation_email_payment_terms"
                  placeholder="Payment Terms: 30% deposit, 70% balance before shipment"
                  rows={2}
                  value={settings.quotation_email_payment_terms || ''}
                  onChange={(e) => handleChange('quotation_email_payment_terms', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quotation_email_validity">Validity Period</Label>
                <Input
                  id="quotation_email_validity"
                  placeholder="This quotation is valid for 30 days"
                  value={settings.quotation_email_validity || ''}
                  onChange={(e) => handleChange('quotation_email_validity', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quotation_email_closing">Closing Statement</Label>
                <Textarea
                  id="quotation_email_closing"
                  placeholder="Should you have any questions or require further clarification, please do not hesitate to contact us. We look forward to working with you!"
                  rows={2}
                  value={settings.quotation_email_closing || ''}
                  onChange={(e) => handleChange('quotation_email_closing', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quotation_email_signature">Signature</Label>
                <Textarea
                  id="quotation_email_signature"
                  placeholder="Best regards"
                  rows={3}
                  value={settings.quotation_email_signature || ''}
                  onChange={(e) => handleChange('quotation_email_signature', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quotation_email_footer">Footer Information</Label>
                <Input
                  id="quotation_email_footer"
                  placeholder="{company_name} | Tel: XXX | Email: XXX"
                  value={settings.quotation_email_footer || ''}
                  onChange={(e) => handleChange('quotation_email_footer', e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Order Email Template */}
        {activeTab === "order" && (
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>订单确认邮件模板</CardTitle>
                  <CardDescription>自定义订单创建时发送的确认邮件模板</CardDescription>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={fillDefaultOrderTemplate}
                  className="shrink-0"
                >
                  使用默认模板
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="order_email_subject">邮件主题</Label>
                <Input
                  id="order_email_subject"
                  placeholder="订单确认 {order_number}"
                  value={settings.order_email_subject || ''}
                  onChange={(e) => handleChange('order_email_subject', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="order_email_greeting">问候语</Label>
                <Input
                  id="order_email_greeting"
                  placeholder="尊敬的{customer_name}，您好！"
                  value={settings.order_email_greeting || ''}
                  onChange={(e) => handleChange('order_email_greeting', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="order_email_confirmation">确认信息</Label>
                <Textarea
                  id="order_email_confirmation"
                  placeholder="感谢您的订购！我们已收到您的订单，详情如下："
                  rows={2}
                  value={settings.order_email_confirmation || ''}
                  onChange={(e) => handleChange('order_email_confirmation', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="order_email_delivery_note">交期说明</Label>
                <Input
                  id="order_email_delivery_note"
                  placeholder="预计交货时间：{delivery_date}"
                  value={settings.order_email_delivery_note || ''}
                  onChange={(e) => handleChange('order_email_delivery_note', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="order_email_notes">注意事项</Label>
                <Textarea
                  id="order_email_notes"
                  placeholder="如有任何变更或疑问，请及时与我们联系。"
                  rows={2}
                  value={settings.order_email_notes || ''}
                  onChange={(e) => handleChange('order_email_notes', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="order_email_signature">签名</Label>
                <Textarea
                  id="order_email_signature"
                  placeholder="谢谢您的信任与支持！&#10;&#10;此致&#10;敬礼"
                  rows={4}
                  value={settings.order_email_signature || ''}
                  onChange={(e) => handleChange('order_email_signature', e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Shipment Email Template */}
        {activeTab === "shipment" && (
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>发货通知邮件模板 (Shipment Notification)</CardTitle>
                  <CardDescription>自定义货物发出时发送的通知邮件模板</CardDescription>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={fillDefaultShipmentTemplate}
                  className="shrink-0"
                >
                  使用默认模板
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="shipment_email_subject">Email Subject</Label>
                <Input
                  id="shipment_email_subject"
                  placeholder="Shipment Notification - Order {order_number}"
                  value={settings.shipment_email_subject || ''}
                  onChange={(e) => handleChange('shipment_email_subject', e.target.value)}
                />
                <p className="text-sm text-muted-foreground">Available placeholders: {"{order_number}"}, {"{customer_name}"}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="shipment_email_greeting">Greeting</Label>
                <Input
                  id="shipment_email_greeting"
                  placeholder="Dear {customer_name},"
                  value={settings.shipment_email_greeting || ''}
                  onChange={(e) => handleChange('shipment_email_greeting', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="shipment_email_tracking_info">Tracking Information</Label>
                <Textarea
                  id="shipment_email_tracking_info"
                  placeholder="Your order has been shipped!&#10;&#10;Tracking Number: {tracking_number}&#10;Carrier: {carrier}&#10;Estimated Delivery: {estimated_delivery}&#10;&#10;You can track your shipment at: {tracking_url}"
                  rows={6}
                  value={settings.shipment_email_tracking_info || ''}
                  onChange={(e) => handleChange('shipment_email_tracking_info', e.target.value)}
                />
                <p className="text-sm text-muted-foreground">Available placeholders: {"{tracking_number}"}, {"{carrier}"}, {"{estimated_delivery}"}, {"{tracking_url}"}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="shipment_email_signature">Signature</Label>
                <Textarea
                  id="shipment_email_signature"
                  placeholder="Thank you for your business!&#10;&#10;Best regards"
                  rows={4}
                  value={settings.shipment_email_signature || ''}
                  onChange={(e) => handleChange('shipment_email_signature', e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Payment Reminder Email Template */}
        {activeTab === "payment" && (
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>付款提醒邮件模板</CardTitle>
                  <CardDescription>自定义应收账款到期提醒邮件模板</CardDescription>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={fillDefaultPaymentTemplate}
                  className="shrink-0"
                >
                  使用默认模板
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="payment_email_subject">邮件主题</Label>
                <Input
                  id="payment_email_subject"
                  placeholder="付款提醒 - 发票 {invoice_number}"
                  value={settings.payment_email_subject || ''}
                  onChange={(e) => handleChange('payment_email_subject', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="payment_email_greeting">问候语</Label>
                <Input
                  id="payment_email_greeting"
                  placeholder="尊敬的{customer_name}，您好！"
                  value={settings.payment_email_greeting || ''}
                  onChange={(e) => handleChange('payment_email_greeting', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="payment_email_reminder">提醒内容</Label>
                <Textarea
                  id="payment_email_reminder"
                  placeholder="根据我们的记录，以下发票即将/已到期，请您安排付款：&#10;&#10;发票号：{invoice_number}&#10;金额：{amount} {currency}&#10;到期日：{due_date}"
                  rows={5}
                  value={settings.payment_email_reminder || ''}
                  onChange={(e) => handleChange('payment_email_reminder', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="payment_email_bank_info">银行账户信息</Label>
                <Textarea
                  id="payment_email_bank_info"
                  placeholder="银行账户信息：&#10;户名：XXX&#10;账号：XXX&#10;开户行：XXX"
                  rows={4}
                  value={settings.payment_email_bank_info || ''}
                  onChange={(e) => handleChange('payment_email_bank_info', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="payment_email_signature">签名</Label>
                <Textarea
                  id="payment_email_signature"
                  placeholder="如已付款，请忽略此邮件。谢谢！&#10;&#10;此致&#10;敬礼"
                  rows={4}
                  value={settings.payment_email_signature || ''}
                  onChange={(e) => handleChange('payment_email_signature', e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Inquiry Email Template */}
        {activeTab === "inquiry" && (
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>询价邮件模板</CardTitle>
                  <CardDescription>自定义物流/报关/保险询价邮件模板</CardDescription>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={fillDefaultInquiryTemplate}
                  className="shrink-0"
                >
                  使用默认模板
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="inquiry_email_company_name">公司名称</Label>
                <Input
                  id="inquiry_email_company_name"
                  placeholder="贵公司"
                  value={settings.inquiry_email_company_name || ''}
                  onChange={(e) => handleChange('inquiry_email_company_name', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="inquiry_email_greeting">问候语</Label>
                <Textarea
                  id="inquiry_email_greeting"
                  placeholder="您好！我司现有一批货物需要询价，详情如下："
                  rows={2}
                  value={settings.inquiry_email_greeting || ''}
                  onChange={(e) => handleChange('inquiry_email_greeting', e.target.value)}
                />
                <p className="text-sm text-muted-foreground">邮件开头的问候语</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="inquiry_email_closing">结束语</Label>
                <Textarea
                  id="inquiry_email_closing"
                  placeholder="请您根据以上信息提供详细报价。"
                  rows={2}
                  value={settings.inquiry_email_closing || ''}
                  onChange={(e) => handleChange('inquiry_email_closing', e.target.value)}
                />
                <p className="text-sm text-muted-foreground">货物信息后的结束语</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="inquiry_email_signature">签名</Label>
                <Textarea
                  id="inquiry_email_signature"
                  placeholder="期待您的回复，谢谢！&#10;&#10;此致&#10;敬礼"
                  rows={4}
                  value={settings.inquiry_email_signature || ''}
                  onChange={(e) => handleChange('inquiry_email_signature', e.target.value)}
                />
                <p className="text-sm text-muted-foreground">发件人签名</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="inquiry_email_footer">页脚信息</Label>
                <Textarea
                  id="inquiry_email_footer"
                  placeholder="如有任何疑问，欢迎随时联系我们。"
                  rows={2}
                  value={settings.inquiry_email_footer || ''}
                  onChange={(e) => handleChange('inquiry_email_footer', e.target.value)}
                />
                <p className="text-sm text-muted-foreground">邮件底部的额外信息</p>
              </div>

              <div className="bg-muted/50 p-4 rounded-md">
                <h4 className="font-medium mb-2">邮件预览格式：</h4>
                <pre className="text-sm text-muted-foreground whitespace-pre-wrap">
{settings.inquiry_email_greeting || '[问候语]'}

【服务类型】
物流服务：海运费、报关费

【货物信息】
起运港：CNSHA (上海港)
目的港：USLAX (洛杉矶港)
货物重量：400 kg
货物体积：300 m³

【报价币种】
USD

【特殊要求】
[用户填写的特殊要求]

{settings.inquiry_email_closing || '[结束语]'}

{settings.inquiry_email_signature || '[签名]'}

{settings.inquiry_email_footer || '[页脚信息]'}
                </pre>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Preferences */}
        {activeTab === "preferences" && (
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
        )}

        {/* Notifications */}
        {activeTab === "notifications" && (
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
        )}

      {/* Save Button */}
      <div className="flex justify-end mt-6">
        <Button onClick={handleSave} disabled={saving} size="lg">
          <Save className="h-4 w-4 mr-2" />
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>
          </div>
        </div>
      </div>
    </MainLayout>
  )
}

