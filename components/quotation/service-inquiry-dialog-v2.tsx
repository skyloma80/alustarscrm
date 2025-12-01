"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ScrollArea } from "@/components/ui/scroll-area"
import { createClient } from "@/lib/supabase/client"
import { Mail, MessageCircle, Phone, Star, CheckCircle2, Send } from "lucide-react"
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
}

interface ServiceInquiryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  serviceType: 'freight' | 'customs' | 'insurance'
  serviceLabel: string
  costItems: CostItem[]
  portOfLoading?: string
  portOfDestination?: string
  totalWeight?: number
  totalVolume?: number
  currency?: string
}

export function ServiceInquiryDialogV2({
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
  const [selectedProviders, setSelectedProviders] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  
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
    if (open) {
      loadProviders()
      // 重置表单
      setOrigin(portOfLoading || "")
      setDestination(portOfDestination || "")
      setWeight(totalWeight?.toString() || "")
      setVolume(totalVolume?.toString() || "")
      setSelectedProviders([])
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

  // 切换服务商选择
  const toggleProvider = (providerId: string) => {
    setSelectedProviders(prev => {
      if (prev.includes(providerId)) {
        return prev.filter(id => id !== providerId)
      } else {
        return [...prev, providerId]
      }
    })
  }

  // 全选/取消全选
  const toggleSelectAll = () => {
    if (selectedProviders.length === providers.length) {
      setSelectedProviders([])
    } else {
      setSelectedProviders(providers.map(p => p.id))
    }
  }

  // 生成邮件内容
  const generateEmailContent = () => {
    const costItemsList = costItems.map(item => item.label).join('、')
    
    const subject = `询价: ${serviceLabel} - ${costItemsList}`
    
    const body = `您好！我司现有一批货物需要询价，详情如下：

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

  // 批量发送询价邮件
  const handleBatchSendInquiry = () => {
    if (selectedProviders.length === 0) {
      toast({
        title: "未选择服务商",
        description: "请至少选择一个服务商",
        variant: "destructive",
      })
      return
    }

    const selectedProvidersList = providers.filter(p => selectedProviders.includes(p.id))
    const providersWithEmail = selectedProvidersList.filter(p => p.email)
    
    if (providersWithEmail.length === 0) {
      toast({
        title: "无法发送",
        description: "所选服务商都没有邮箱信息",
        variant: "destructive",
      })
      return
    }

    const { subject, body } = generateEmailContent()
    
    // 生成所有邮箱地址（使用分号分隔）
    const emailAddresses = providersWithEmail.map(p => p.email).join(';')
    
    // 使用 mailto 打开邮件客户端（BCC方式）
    const mailtoLink = `mailto:?bcc=${encodeURIComponent(emailAddresses)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    window.location.href = mailtoLink

    toast({
      title: "邮件客户端已打开",
      description: `已为 ${providersWithEmail.length} 家服务商生成询价邮件（BCC方式）`,
    })

    onOpenChange(false)
  }

  // 复制到微信
  const handleCopyForWechat = () => {
    if (selectedProviders.length === 0) {
      toast({
        title: "未选择服务商",
        description: "请至少选择一个服务商",
        variant: "destructive",
      })
      return
    }

    const { body } = generateEmailContent()
    const selectedProvidersList = providers.filter(p => selectedProviders.includes(p.id))
    const providerNames = selectedProvidersList.map(p => p.company_name).join('、')
    
    const wechatContent = `【需要发送给】\n${providerNames}\n\n${body}`
    
    navigator.clipboard.writeText(wechatContent).then(() => {
      toast({
        title: "已复制到剪贴板",
        description: `询价内容已复制，可以发送给 ${selectedProviders.length} 家服务商`,
      })
    }).catch(() => {
      toast({
        title: "复制失败",
        description: "请手动复制询价内容",
        variant: "destructive",
      })
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl">{serviceLabel} - 批量询价</DialogTitle>
          <DialogDescription>
            选择服务商并填写询价信息，支持批量发送
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-6 flex-1 overflow-hidden">
          {/* 左侧：服务商列表 */}
          <div className="border rounded-lg p-4 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">选择服务商</h3>
                <Badge variant="secondary">
                  {selectedProviders.length} / {providers.length}
                </Badge>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleSelectAll}
              >
                {selectedProviders.length === providers.length ? '取消全选' : '全选'}
              </Button>
            </div>

            <ScrollArea className="flex-1">
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">
                  加载服务商...
                </div>
              ) : providers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  暂无{serviceLabel}服务商
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12"></TableHead>
                      <TableHead>公司名称</TableHead>
                      <TableHead>联系方式</TableHead>
                      <TableHead className="text-center">评分</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {providers.map(provider => (
                      <TableRow key={provider.id} className="hover:bg-muted/50">
                        <TableCell>
                          <Checkbox
                            checked={selectedProviders.includes(provider.id)}
                            onCheckedChange={() => toggleProvider(provider.id)}
                          />
                        </TableCell>
                        <TableCell onClick={() => toggleProvider(provider.id)} className="cursor-pointer">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{provider.company_name}</span>
                            {provider.is_preferred && (
                              <Badge variant="default" className="text-xs">优选</Badge>
                            )}
                          </div>
                          {provider.contact_person && (
                            <div className="text-xs text-muted-foreground mt-0.5">
                              {provider.contact_person}
                            </div>
                          )}
                        </TableCell>
                        <TableCell onClick={() => toggleProvider(provider.id)} className="cursor-pointer">
                          <div className="space-y-0.5 text-xs">
                            {provider.email && (
                              <div className="flex items-center gap-1">
                                <Mail className="h-3 w-3" />
                                {provider.email}
                              </div>
                            )}
                            {(provider.phone || provider.mobile) && (
                              <div className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {provider.phone || provider.mobile}
                              </div>
                            )}
                            {provider.wechat_id && (
                              <div className="flex items-center gap-1">
                                <MessageCircle className="h-3 w-3" />
                                {provider.wechat_id}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center cursor-pointer" onClick={() => toggleProvider(provider.id)}>
                          {provider.rating && (
                            <div className="flex items-center justify-center gap-1">
                              <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                              <span className="text-sm">{provider.rating.toFixed(1)}</span>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </ScrollArea>
          </div>

          {/* 右侧：询价信息 */}
          <div className="flex flex-col gap-4 overflow-auto">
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

            {/* 货物信息 */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-sm">起运港 Origin Port</Label>
                <Input
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="如：CNSHA (上海港)"
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-sm">目的港 Destination Port</Label>
                <Input
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="如：USLAX (洛杉矶港)"
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-sm">货物重量 Weight (kg)</Label>
                <Input
                  type="number"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="0"
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-sm">货物体积 Volume (m³)</Label>
                <Input
                  type="number"
                  value={volume}
                  onChange={(e) => setVolume(e.target.value)}
                  placeholder="0"
                  className="mt-1"
                />
              </div>
            </div>

            {/* 特殊要求 */}
            <div>
              <Label className="text-sm">特殊要求 Special Requirements</Label>
              <Textarea
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="请输入特殊要求或备注..."
                className="mt-1 min-h-[100px]"
              />
            </div>

            {/* 操作按钮 */}
            <div className="flex justify-end gap-2 pt-2 border-t">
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
                disabled={selectedProviders.length === 0}
              >
                <MessageCircle className="mr-2 h-4 w-4" />
                复制到微信
              </Button>
              <Button
                type="button"
                onClick={handleBatchSendInquiry}
                disabled={selectedProviders.length === 0}
              >
                <Send className="mr-2 h-4 w-4" />
                批量发送邮件 ({selectedProviders.length})
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
