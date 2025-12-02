'use client'

import { useParams, useRouter } from 'next/navigation'
import { MainLayout } from '@/components/layout/main-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle, ArrowLeft, Construction } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

/**
 * RFQ 编辑页面
 * TODO: 实现完整的编辑功能
 * - 加载现有 RFQ 数据
 * - 预填充表单
 * - 创建 PUT API 更新 RFQ
 */
export default function EditRFQPage() {
  const params = useParams()
  const router = useRouter()

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => router.push(`/rfqs/${params?.id}`)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回详情页
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Construction className="h-8 w-8 text-amber-500" />
              <div>
                <CardTitle>RFQ 编辑功能</CardTitle>
                <CardDescription>功能正在开发中</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>功能开发中</AlertTitle>
              <AlertDescription>
                RFQ 编辑功能正在开发中，预计下个版本发布。
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <h3 className="font-semibold">当前可用的替代方案：</h3>
              <ul className="space-y-2 list-disc list-inside text-sm text-muted-foreground">
                <li>对于草稿状态的 RFQ，您可以删除后重新创建</li>
                <li>对于已发送的 RFQ，建议创建新版本而不是修改原有记录</li>
                <li>如果只需要补充文件，可以在详情页直接上传附件</li>
              </ul>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold">计划开发的编辑功能：</h3>
              <ul className="space-y-2 list-disc list-inside text-sm text-muted-foreground">
                <li>✅ 修改基本信息（描述、日期、交货条款等）</li>
                <li>✅ 添加/删除/修改产品明细</li>
                <li>✅ 添加/删除供应商</li>
                <li>✅ 上传/删除附件文档</li>
                <li>✅ 仅允许编辑草稿状态的 RFQ</li>
              </ul>
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => router.push(`/rfqs/${params?.id}`)}
              >
                返回详情页
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  const rfqId = params?.id
                  // 复制创建 URL，让用户可以基于现有 RFQ 创建新的
                  router.push(`/rfqs/new?copy_from=${rfqId}`)
                }}
              >
                基于此 RFQ 创建新版本
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
