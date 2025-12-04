"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ArrowLeft, Save, Calendar as CalendarIcon } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"
import { cn } from "@/lib/utils"

const statusOptions = [
  { value: "draft", label: "草稿" },
  { value: "confirmed", label: "已确认" },
  { value: "in_production", label: "生产中" },
  { value: "ready_to_ship", label: "待发货" },
  { value: "shipped", label: "已发货" },
  { value: "delivered", label: "已交付" },
  { value: "completed", label: "已完成" },
  { value: "cancelled", label: "已取消" },
]

export default function OrderEditPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [order, setOrder] = useState<any>(null)

  // Form fields
  const [status, setStatus] = useState("draft")
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState<Date>()
  const [actualDeliveryDate, setActualDeliveryDate] = useState<Date>()
  const [paidAmount, setPaidAmount] = useState("")
  const [notes, setNotes] = useState("")
  
  // Trade terms
  const [incoterm, setIncoterm] = useState("")
  const [portOfLoading, setPortOfLoading] = useState("")
  const [portOfDestination, setPortOfDestination] = useState("")
  const [shippingMethod, setShippingMethod] = useState("")
  const [paymentTerm, setPaymentTerm] = useState("")

  useEffect(() => {
    if (params?.id) {
      loadOrder()
    }
  }, [params?.id])

  const loadOrder = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/orders/${params?.id}`)
      const data = await response.json()

      if (data.success && data.order) {
        const orderData = data.order
        setOrder(orderData)
        
        // Set form values
        setStatus(orderData.status || "draft")
        if (orderData.expected_delivery_date) {
          setExpectedDeliveryDate(new Date(orderData.expected_delivery_date))
        }
        if (orderData.actual_delivery_date) {
          setActualDeliveryDate(new Date(orderData.actual_delivery_date))
        }
        setPaidAmount(orderData.paid_amount?.toString() || "0")
        setNotes(orderData.notes || "")
        
        setIncoterm(orderData.incoterm || "")
        setPortOfLoading(orderData.port_of_loading || "")
        setPortOfDestination(orderData.port_of_destination || "")
        setShippingMethod(orderData.shipping_method || "")
        setPaymentTerm(orderData.payment_term || "")
      } else {
        toast({
          title: "加载失败",
          description: data.error || "无法加载订单信息",
          variant: "destructive",
        })
        router.back()
      }
    } catch (error: any) {
      console.error("Error loading order:", error)
      toast({
        title: "加载失败",
        description: error.message,
        variant: "destructive",
      })
      router.back()
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      setSaving(true)

      const updateData: any = {
        status,
        expected_delivery_date: expectedDeliveryDate?.toISOString(),
        actual_delivery_date: actualDeliveryDate?.toISOString(),
        paid_amount: parseFloat(paidAmount) || 0,
        notes,
        incoterm,
        port_of_loading: portOfLoading,
        port_of_destination: portOfDestination,
        shipping_method: shippingMethod,
        payment_term: paymentTerm,
      }

      const response = await fetch(`/api/orders/${params?.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: "保存成功",
          description: "订单信息已更新",
        })
        router.push(`/orders/${params?.id}`)
      } else {
        toast({
          title: "保存失败",
          description: data.error || "无法保存订单",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error saving order:", error)
      toast({
        title: "保存失败",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">加载中...</p>
          </div>
        </div>
      </MainLayout>
    )
  }

  if (!order) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <p className="text-lg text-muted-foreground">订单不存在</p>
            <Button onClick={() => router.back()} className="mt-4">
              返回
            </Button>
          </div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="container mx-auto py-6 space-y-6 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">编辑订单</h1>
              <p className="text-muted-foreground mt-1">{order.order_number}</p>
            </div>
          </div>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "保存中..." : "保存"}
          </Button>
        </div>

        {/* Order Info (Read-only) */}
        <Card>
          <CardHeader>
            <CardTitle>订单信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground">订单号</Label>
                <p className="font-medium">{order.order_number}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">客户</Label>
                <p className="font-medium">{order.customer_name}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">订单金额</Label>
                <p className="font-medium">
                  {order.currency} {order.total_amount?.toFixed(2) || "0.00"}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">订单日期</Label>
                <p className="font-medium">
                  {order.order_date ? format(new Date(order.order_date), "yyyy-MM-dd") : "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Status & Dates */}
        <Card>
          <CardHeader>
            <CardTitle>状态与日期</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>订单状态</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>预计交货日期</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !expectedDeliveryDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {expectedDeliveryDate ? (
                        format(expectedDeliveryDate, "yyyy-MM-dd")
                      ) : (
                        <span>选择日期</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={expectedDeliveryDate}
                      onSelect={setExpectedDeliveryDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {(status === 'delivered' || status === 'completed') && (
                <div className="space-y-2">
                  <Label>实际交货日期</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !actualDeliveryDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {actualDeliveryDate ? (
                          format(actualDeliveryDate, "yyyy-MM-dd")
                        ) : (
                          <span>选择日期</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={actualDeliveryDate}
                        onSelect={setActualDeliveryDate}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              )}

              <div className="space-y-2">
                <Label>已付金额 ({order.currency})</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder="0.00"
                />
                <p className="text-xs text-muted-foreground">
                  订单总额: {order.total_amount?.toFixed(2)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Trade Terms */}
        <Card>
          <CardHeader>
            <CardTitle>贸易条款</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Incoterm</Label>
                <Input
                  value={incoterm}
                  onChange={(e) => setIncoterm(e.target.value)}
                  placeholder="FOB, CIF, EXW..."
                />
              </div>

              <div className="space-y-2">
                <Label>付款条款</Label>
                <Input
                  value={paymentTerm}
                  onChange={(e) => setPaymentTerm(e.target.value)}
                  placeholder="T/T, L/C..."
                />
              </div>

              <div className="space-y-2">
                <Label>装货港</Label>
                <Input
                  value={portOfLoading}
                  onChange={(e) => setPortOfLoading(e.target.value)}
                  placeholder="Shanghai, Ningbo..."
                />
              </div>

              <div className="space-y-2">
                <Label>目的港</Label>
                <Input
                  value={portOfDestination}
                  onChange={(e) => setPortOfDestination(e.target.value)}
                  placeholder="Hamburg, Rotterdam..."
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label>运输方式</Label>
                <Input
                  value={shippingMethod}
                  onChange={(e) => setShippingMethod(e.target.value)}
                  placeholder="海运, 空运, 快递..."
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notes */}
        <Card>
          <CardHeader>
            <CardTitle>备注</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="添加订单备注..."
              rows={4}
            />
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-4">
          <Button variant="outline" onClick={() => router.back()}>
            取消
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "保存中..." : "保存"}
          </Button>
        </div>
      </div>
    </MainLayout>
  )
}
