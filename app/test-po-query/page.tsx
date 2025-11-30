"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function TestPOQueryPage() {
  const [poId, setPoId] = useState("")
  const [clientResult, setClientResult] = useState<any>(null)
  const [apiResult, setApiResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const supabase = createClient()

  const testClientQuery = async () => {
    setLoading(true)
    try {
      // 模拟列表页查询
      const { data, error } = await supabase
        .from('purchase_orders')
        .select('*')
        .limit(5)

      console.log("📋 客户端查询结果:", { data, error })
      setClientResult({ data, error: error?.message })
    } catch (err: any) {
      setClientResult({ error: err.message })
    } finally {
      setLoading(false)
    }
  }

  const testDetailQuery = async () => {
    if (!poId) {
      alert("请输入采购订单 ID")
      return
    }

    setLoading(true)
    try {
      // 1. 客户端查询（模拟列表点击）
      const { data: clientData, error: clientError } = await supabase
        .from('purchase_orders')
        .select('*')
        .eq('id', poId)
        .maybeSingle()

      console.log("🔍 客户端查询单个记录:", { clientData, clientError })

      // 2. API 查询（模拟详情页）
      const apiRes = await fetch(`/api/purchase-orders/${poId}`)
      const apiData = await apiRes.json()

      console.log("🌐 API 查询结果:", { 
        status: apiRes.status, 
        data: apiData 
      })

      setClientResult({ 
        title: "客户端查询", 
        data: clientData, 
        error: clientError?.message 
      })
      setApiResult({ 
        title: "API查询",
        status: apiRes.status,
        data: apiData 
      })
    } catch (err: any) {
      console.error("❌ 测试失败:", err)
      setApiResult({ error: err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">🔬 采购订单查询诊断</h1>

      <div className="space-y-6">
        {/* 测试1: 列表查询 */}
        <Card>
          <CardHeader>
            <CardTitle>测试 1: 列表查询（获取所有采购订单）</CardTitle>
          </CardHeader>
          <CardContent>
            <Button onClick={testClientQuery} disabled={loading}>
              执行列表查询
            </Button>
            {clientResult && (
              <pre className="mt-4 p-4 bg-muted rounded text-xs overflow-auto max-h-96">
                {JSON.stringify(clientResult, null, 2)}
              </pre>
            )}
          </CardContent>
        </Card>

        {/* 测试2: 详情查询 */}
        <Card>
          <CardHeader>
            <CardTitle>测试 2: 详情查询（对比客户端 vs API）</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="输入采购订单 ID"
                value={poId}
                onChange={(e) => setPoId(e.target.value)}
              />
              <Button onClick={testDetailQuery} disabled={loading || !poId}>
                测试查询
              </Button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {clientResult?.title && (
                <div>
                  <h3 className="font-semibold mb-2">{clientResult.title}</h3>
                  <pre className="p-4 bg-muted rounded text-xs overflow-auto max-h-96">
                    {JSON.stringify(clientResult, null, 2)}
                  </pre>
                </div>
              )}
              {apiResult?.title && (
                <div>
                  <h3 className="font-semibold mb-2">{apiResult.title}</h3>
                  <pre className="p-4 bg-muted rounded text-xs overflow-auto max-h-96">
                    {JSON.stringify(apiResult, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 使用说明 */}
        <Card>
          <CardHeader>
            <CardTitle>📖 使用说明</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><strong>步骤 1:</strong> 点击"执行列表查询"，查看数据库中是否有采购订单数据</p>
            <p><strong>步骤 2:</strong> 从列表查询结果中复制一个 ID</p>
            <p><strong>步骤 3:</strong> 将 ID 粘贴到输入框，点击"测试查询"</p>
            <p><strong>步骤 4:</strong> 对比客户端和 API 的查询结果，找出差异</p>
            <p className="text-muted-foreground mt-4">💡 打开浏览器控制台（F12）查看详细日志</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
