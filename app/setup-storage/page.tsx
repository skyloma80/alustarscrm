'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react'

export default function SetupStoragePage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)

  const runAutoSetup = async () => {
    setLoading(true)
    setResult(null)

    try {
      const response = await fetch('/api/storage/auto-setup', {
        method: 'POST'
      })
      const data = await response.json()
      setResult(data)

      if (data.success) {
        // 等待 2 秒后跳转到网盘页面
        setTimeout(() => {
          window.location.href = '/files'
        }, 2000)
      }
    } catch (error: any) {
      setResult({ 
        success: false, 
        error: error.message 
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto py-12 max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Storage 自动设置</CardTitle>
          <CardDescription>
            自动创建 uploads bucket 并初始化客户目录结构
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          
          {!result && (
            <div className="text-center">
              <Button 
                onClick={runAutoSetup} 
                disabled={loading}
                size="lg"
                className="w-full max-w-md"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    正在设置...
                  </>
                ) : (
                  '🚀 开始自动设置'
                )}
              </Button>
            </div>
          )}

          {result && (
            <div className="space-y-4">
              {/* 总体状态 */}
              <div className={`p-4 rounded-lg border-2 ${
                result.success 
                  ? 'bg-green-50 border-green-500' 
                  : 'bg-red-50 border-red-500'
              }`}>
                <div className="flex items-center gap-2">
                  {result.success ? (
                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                  ) : (
                    <XCircle className="h-6 w-6 text-red-600" />
                  )}
                  <span className="font-semibold text-lg">
                    {result.message || (result.success ? '设置成功' : '设置失败')}
                  </span>
                </div>
              </div>

              {/* 详细步骤 */}
              {result.results && (
                <div className="space-y-3">
                  {/* 步骤 1 */}
                  <StepCard
                    title="步骤 1: 创建 uploads bucket"
                    result={result.results.step1_create_bucket}
                  />

                  {/* 步骤 2 */}
                  <StepCard
                    title="步骤 2: 检查客户数据"
                    result={result.results.step2_check_customers}
                  />

                  {/* 步骤 3 */}
                  <StepCard
                    title="步骤 3: 初始化目录"
                    result={result.results.step3_init_directories}
                  />

                  {/* 步骤 4 */}
                  <StepCard
                    title="步骤 4: 验证设置"
                    result={result.results.step4_verify}
                  />
                </div>
              )}

              {/* 错误信息 */}
              {result.error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-800 font-mono text-sm">{result.error}</p>
                </div>
              )}

              {/* 操作按钮 */}
              <div className="flex gap-2">
                <Button 
                  onClick={runAutoSetup}
                  variant="outline"
                  className="flex-1"
                >
                  重新设置
                </Button>
                <Button 
                  onClick={() => window.location.href = '/files'}
                  className="flex-1"
                >
                  前往网盘
                </Button>
              </div>
            </div>
          )}

        </CardContent>
      </Card>
    </div>
  )
}

function StepCard({ title, result }: { title: string; result: any }) {
  return (
    <div className="p-3 border rounded-lg bg-white">
      <div className="flex items-start gap-2">
        {result?.success ? (
          <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
        ) : (
          <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
        )}
        <div className="flex-1">
          <p className="font-medium">{title}</p>
          {result?.message && (
            <p className="text-sm text-gray-600 mt-1">{result.message}</p>
          )}
          {result?.count !== undefined && (
            <p className="text-sm text-gray-600 mt-1">数量: {result.count}</p>
          )}
          {result?.customers && (
            <p className="text-sm text-gray-600 mt-1">
              初始化: {result.customers.total || 0} 个客户
            </p>
          )}
          {result?.filesCount !== undefined && (
            <p className="text-sm text-gray-600 mt-1">
              文件/文件夹: {result.filesCount} 个
            </p>
          )}
          {result?.error && (
            <p className="text-sm text-red-600 mt-1">{result.error}</p>
          )}
        </div>
      </div>
    </div>
  )
}
