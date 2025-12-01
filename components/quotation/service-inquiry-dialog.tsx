"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ScrollArea } from "@/components/ui/scroll-area"
import { createClient } from "@/lib/supabase/client"
import { Mail, MessageCircle, Phone, Star, Check, CheckCircle2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface CostItem {
  key: string
  label: string
}

interface ServiceProvider {
  id: string
  company_name: string
  contact_person?: string
  email?: string
  phone?: string
  mobile?: string
  wechat_id?: string
  rating?: number
  is_preferred?: boolean
  transport_modes?: string[]
}

interface ServiceInquiryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  serviceType: 'freight' | 'customs' | 'insurance'
  serviceLabel: string
  costItems: CostItem[]
  // 报价单信息
  portOfLoading?: string
  portOfDestination?: string
  totalWeight?: number
  totalVolume?: number
  currency?: string
}

export function ServiceInquiryDialog({
  open,
  onOpenChange,
  serviceType,
  serviceLabel,
  costItems,
  portOfLoading,
  portOfDestination,
  totalWeight,
  totalVolume,
  currency = 'USD'
}: ServiceInquiryDialogProps) {
  const [providers, setProviders] = useState<ServiceProvider[]>([])
  const [selectedProviders, setSelectedProviders] = useState<string[]>([])  // 改为数组支持多选
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  
  // 询价表单
  const [origin, setOrigin] = useState(portOfLoading || "")
  const [destination, setDestination] = useState(portOfDestination || "")
  const [weight, setWeight] = useState(totalWeight?.toString() || "")
  const [volume, setVolume] = useState(totalVolume?.toString() || "")
  const [requirements, setRequirements] = useState("")
  
  const supabase = createClient()
  const { toast } = useToast()

  // 根据服务类型获取对应的表名
  const getTableName = () => {
    switch (serviceType) {
      case 'freight': return 'freight_forwarders'
      case 'customs': return 'customs_brokers'
      case 'insurance': return 'insurance_companies'
    }
  }

  // 加载服务商列表
  useEffect(() => {
    console.log('对话框状态:', { open, serviceType, serviceLabel })
    if (open) {
      console.log('开始加载服务商...')
      loadProviders()
      // 更新表单的初始值
      setOrigin(portOfLoading || "")
      setDestination(portOfDestination || "")
      setWeight(totalWeight?.toString() || "")
      setVolume(totalVolume?.toString() || "")
    }
  }, [open, portOfLoading, portOfDestination, totalWeight, totalVolume])

  const loadProviders = async () => {
    setLoading(true)
    try {
      const tableName = getTableName()
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .eq('status', 'ACTIVE')
        .order('is_preferred', { ascending: false })
        .order('rating', { ascending: false })

      if (error) throw error

      // 统一字段名
      const normalizedData = data?.map((item: any) => ({
        id: item.id,
        company_name: item.company_name || item.broker_name || item.company_name,
        contact_person: item.contact_person,
        email: item.email,
        phone: item.phone,
        mobile: item.mobile,
        wechat_id: item.wechat_id,
        rating: item.rating,
        is_preferred: item.is_preferred,
        transport_modes: item.transport_modes
      })) || []

      setProviders(normalizedData)
    } catch (error) {
      console.error('Failed to load providers:', error)
      toast({
        title: "加载失败",
        description: "无法加载服务商列表",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // 生成邮件内容
  const generateEmailContent = () => {
    const provider = providers.find(p => p.id === selectedProvider)
    if (!provider) return { subject: '', body: '' }

    const costItemsList = costItems.map(item => item.label).join('、')
    
    const subject = `询价: ${serviceLabel} - ${costItemsList}`
    
    const body = `尊敬的 ${provider.company_name}，

您好！我司现有一批货物需要询价，详情如下：

【服务类型】
${serviceLabel}：${costItemsList}

【货物信息】
起运港：${origin || '待确认'}
目的港：${destination || '待确认'}
货物重量：${weight ? weight + ' kg' : '待确认'}
货物体积：${volume ? volume + ' m³' : '待确认'}

【报价币种】
${currency}

【特殊要求】
${requirements || '无特殊要求'}

请您根据以上信息提供详细报价，包括：
${costItems.map((item, index) => `${index + 1}. ${item.label}`).join('\n')}

期待您的回复，谢谢！

此致
敬礼`

    return { subject, body }
  }

  // 发送询价邮件
  const handleSendInquiry = () => {
    const provider = providers.find(p => p.id === selectedProvider)
    if (!provider || !provider.email) {
      toast({
        title: "无法发送",
        description: "该服务商没有邮箱信息",
        variant: "destructive",
      })
      return
    }

    const { subject, body } = generateEmailContent()
    
    // 使用 mailto 打开邮件客户端
    const mailtoLink = `mailto:${provider.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    window.location.href = mailtoLink

    toast({
      title: "邮件客户端已打开",
      description: `询价邮件已生成，请在邮件客户端中发送给 ${provider.company_name}`,
    })

    // 关闭对话框
    onOpenChange(false)
  }

  // 复制到微信
  const handleCopyForWechat = () => {
    const { body } = generateEmailContent()
    
    navigator.clipboard.writeText(body).then(() => {
      toast({
        title: "已复制到剪贴板",
        description: "询价内容已复制，可以粘贴到微信发送",
      })
    }).catch(() => {
      toast({
        title: "复制失败",
        description: "请手动复制询价内容",
        variant: "destructive",
      })
    })
  }

  const selectedProviderData = providers.find(p => p.id === selectedProvider)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{serviceLabel} - 询价</DialogTitle>
          <DialogDescription>
            选择服务商并填写询价信息
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* 询价项目 */}
          <div>
            <Label className="text-sm font-medium">询价项目</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {costItems.map(item => (
                <Badge key={item.key} variant="secondary">
                  {item.label}
                </Badge>
              ))}
            </div>
          </div>

          {/* 选择服务商 */}
          <div>
            <Label className="text-sm font-medium">选择服务商 *</Label>
            <Select value={selectedProvider} onValueChange={setSelectedProvider}>
              <SelectTrigger className="mt-2">
                <SelectValue placeholder="请选择服务商" />
              </SelectTrigger>
              <SelectContent>
                {loading ? (
                  <SelectItem value="loading" disabled>加载中...</SelectItem>
                ) : providers.length === 0 ? (
                  <SelectItem value="empty" disabled>暂无服务商</SelectItem>
                ) : (
                  providers.map(provider => (
                    <SelectItem key={provider.id} value={provider.id}>
                      <div className="flex items-center gap-2">
                        {provider.company_name}
                        {provider.is_preferred && (
                          <Badge variant="default" className="text-xs">优选</Badge>
                        )}
                        {provider.rating && (
                          <span className="text-xs text-muted-foreground flex items-center">
                            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400 mr-0.5" />
                            {provider.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* 服务商联系信息 */}
          {selectedProviderData && (
            <Card className="p-3 bg-muted/30">
              <div className="space-y-1 text-sm">
                {selectedProviderData.contact_person && (
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">联系人：</span>
                    <span>{selectedProviderData.contact_person}</span>
                  </div>
                )}
                {selectedProviderData.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedProviderData.email}</span>
                  </div>
                )}
                {(selectedProviderData.phone || selectedProviderData.mobile) && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedProviderData.phone || selectedProviderData.mobile}</span>
                  </div>
                )}
                {selectedProviderData.wechat_id && (
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-muted-foreground" />
                    <span>微信：{selectedProviderData.wechat_id}</span>
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* 货物信息 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm">起运港</Label>
              <Input
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="如：上海港"
                className="mt-2"
              />
            </div>
            <div>
              <Label className="text-sm">目的港</Label>
              <Input
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="如：洛杉矶港"
                className="mt-2"
              />
            </div>
            <div>
              <Label className="text-sm">货物重量 (kg)</Label>
              <Input
                type="number"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="0"
                className="mt-2"
              />
            </div>
            <div>
              <Label className="text-sm">货物体积 (m³)</Label>
              <Input
                type="number"
                value={volume}
                onChange={(e) => setVolume(e.target.value)}
                placeholder="0"
                className="mt-2"
              />
            </div>
          </div>

          {/* 特殊要求 */}
          <div>
            <Label className="text-sm">特殊要求</Label>
            <Textarea
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder="请输入特殊要求或备注..."
              className="mt-2 min-h-[80px]"
            />
          </div>

          {/* 操作按钮 */}
          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              取消
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleCopyForWechat}
              disabled={!selectedProvider}
            >
              <MessageCircle className="mr-2 h-4 w-4" />
              复制到微信
            </Button>
            <Button
              type="button"
              onClick={handleSendInquiry}
              disabled={!selectedProvider || !selectedProviderData?.email}
            >
              <Mail className="mr-2 h-4 w-4" />
              发送邮件
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
