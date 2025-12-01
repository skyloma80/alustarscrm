"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { Star, Send, Truck, Ship, Plane } from "lucide-react"

interface FreightForwarder {
  id: string
  company_name: string
  short_name: string
  contact_person: string
  email: string
  phone: string
  transport_modes: string[]
  rating: number
  is_preferred: boolean
  service_routes: string[]
}

interface FreightQuoteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  costItemLabel: string  // 费用项名称，如"国际海运"
  costItemKey: string    // 费用项key，如"ocean_freight"
  onQuoteReceived?: (quote: { amount: number; provider: string }) => void
}

export function FreightQuoteDialog({
  open,
  onOpenChange,
  costItemLabel,
  costItemKey,
  onQuoteReceived
}: FreightQuoteDialogProps) {
  const [providers, setProviders] = useState<FreightForwarder[]>([])
  const [selectedProvider, setSelectedProvider] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  
  // 询价详情
  const [origin, setOrigin] = useState("")
  const [destination, setDestination] = useState("")
  const [weight, setWeight] = useState("")
  const [volume, setVolume] = useState("")
  const [requirements, setRequirements] = useState("")
  
  const supabase = createClient()
  const { toast } = useToast()

  // 加载物流服务商
  useEffect(() => {
    if (open) {
      loadProviders()
    }
  }, [open])

  const loadProviders = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('freight_forwarders')
        .select('id, company_name, short_name, contact_person, email, phone, transport_modes, rating, is_preferred, service_routes')
        .eq('status', 'ACTIVE')
        .order('is_preferred', { ascending: false })
        .order('rating', { ascending: false })

      if (error) throw error
      setProviders(data || [])
    } catch (error) {
      console.error('Failed to load freight forwarders:', error)
      toast({
        title: "加载失败",
        description: "无法加载物流服务商列表",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSendQuote = async () => {
    if (!selectedProvider) {
      toast({
        title: "请选择服务商",
        description: "请先选择一个物流服务商",
        variant: "destructive",
      })
      return
    }

    const provider = providers.find(p => p.id === selectedProvider)
    if (!provider) return

    setSending(true)
    try {
      // 这里可以调用API发送询价邮件
      // 或者直接跳转到邮件客户端
      const subject = `询价: ${costItemLabel}`
      const body = `
您好，

我们需要以下服务的报价：

服务项目：${costItemLabel}
起运地：${origin || '待定'}
目的地：${destination || '待定'}
货物重量：${weight || '待定'} kg
货物体积：${volume || '待定'} m³

具体要求：
${requirements || '无'}

请提供详细报价，谢谢！
      `.trim()

      // 打开邮件客户端
      window.location.href = `mailto:${provider.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

      toast({
        title: "询价已发送",
        description: `已打开邮件客户端，发送询价至 ${provider.company_name}`,
      })

      // 关闭对话框
      setTimeout(() => {
        onOpenChange(false)
      }, 1000)

    } catch (error) {
      console.error('Failed to send quote:', error)
      toast({
        title: "发送失败",
        description: "无法发送询价请求",
        variant: "destructive",
      })
    } finally {
      setSending(false)
    }
  }

  const getTransportIcon = (mode: string) => {
    switch (mode.toLowerCase()) {
      case 'sea':
      case 'ocean':
        return <Ship className="h-3 w-3" />
      case 'air':
        return <Plane className="h-3 w-3" />
      case 'truck':
      case 'road':
        return <Truck className="h-3 w-3" />
      default:
        return null
    }
  }

  const selectedProviderData = providers.find(p => p.id === selectedProvider)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>物流询价 - {costItemLabel}</DialogTitle>
          <DialogDescription>
            选择物流服务商并发送询价请求
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* 服务商列表 */}
          <div>
            <Label className="text-sm font-medium mb-2">选择服务商 *</Label>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">
                加载服务商列表...
              </div>
            ) : providers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                暂无可用的物流服务商
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto border rounded-md p-3">
                {providers.map((provider) => (
                  <div
                    key={provider.id}
                    className={`p-3 border rounded-md cursor-pointer transition-colors ${
                      selectedProvider === provider.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50 hover:bg-muted/50'
                    }`}
                    onClick={() => setSelectedProvider(provider.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{provider.company_name}</span>
                          {provider.is_preferred && (
                            <Badge variant="secondary" className="text-xs">优选</Badge>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {provider.contact_person && `联系人: ${provider.contact_person}`}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          {provider.transport_modes?.slice(0, 3).map((mode, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              <span className="mr-1">{getTransportIcon(mode)}</span>
                              {mode}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      {provider.rating && (
                        <div className="flex items-center gap-1 text-xs">
                          <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                          <span>{provider.rating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedProviderData && (
            <>
              <Separator />

              {/* 询价详情 */}
              <div className="space-y-4">
                <h4 className="font-medium">询价详情</h4>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="origin">起运地</Label>
                    <Input
                      id="origin"
                      placeholder="例如: 上海港"
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="destination">目的地</Label>
                    <Input
                      id="destination"
                      placeholder="例如: 洛杉矶港"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="weight">货物重量 (kg)</Label>
                    <Input
                      id="weight"
                      type="number"
                      placeholder="0"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="volume">货物体积 (m³)</Label>
                    <Input
                      id="volume"
                      type="number"
                      placeholder="0"
                      value={volume}
                      onChange={(e) => setVolume(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="requirements">特殊要求</Label>
                  <Textarea
                    id="requirements"
                    placeholder="其他需求说明..."
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    className="min-h-[80px]"
                  />
                </div>
              </div>

              {/* 联系信息 */}
              <div className="bg-muted/30 p-3 rounded-md text-sm">
                <div className="font-medium mb-2">联系方式:</div>
                <div className="space-y-1 text-muted-foreground">
                  {selectedProviderData.email && (
                    <div>邮箱: {selectedProviderData.email}</div>
                  )}
                  {selectedProviderData.phone && (
                    <div>电话: {selectedProviderData.phone}</div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            onClick={handleSendQuote}
            disabled={!selectedProvider || sending}
          >
            <Send className="mr-2 h-4 w-4" />
            {sending ? "发送中..." : "发送询价"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
