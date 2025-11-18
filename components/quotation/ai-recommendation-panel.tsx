"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Sparkles, Plus, TrendingUp, AlertTriangle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface ProductRecommendation {
  product_id: string
  product_name: string
  sku: string
  confidence: number
  reason: string
  suggested_price: number
  historical_data: {
    times_quoted: number
    acceptance_rate: number
    last_price: number
  }
}

interface AIRecommendationPanelProps {
  projectId: string
  customerId: string
  currentItems: string[] // 已添加的产品ID
  onAddProduct: (product: ProductRecommendation) => void
}

export function AIRecommendationPanel({
  projectId,
  customerId,
  currentItems,
  onAddProduct
}: AIRecommendationPanelProps) {
  const [recommendations, setRecommendations] = useState<ProductRecommendation[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  // 加载AI推荐
  useEffect(() => {
    if (projectId && customerId) {
      loadRecommendations()
    }
  }, [projectId, customerId, currentItems])

  const loadRecommendations = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/quotations/recommend-products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          project_id: projectId,
          customer_id: customerId,
          current_items: currentItems,
        })
      })

      if (!response.ok) {
        throw new Error('获取推荐失败')
      }

      const data = await response.json()
      setRecommendations(data.recommendations || [])
    } catch (err: any) {
      console.error('加载推荐失败:', err)
      setError(err.message)
      toast({
        title: "加载失败",
        description: err.message,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAddProduct = (product: ProductRecommendation) => {
    onAddProduct(product)
    toast({
      title: "产品已添加",
      description: `${product.product_name} 已添加到报价单`,
    })
    
    // 从推荐列表中移除
    setRecommendations(prev => 
      prev.filter(p => p.product_id !== product.product_id)
    )
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return "text-green-600 bg-green-50"
    if (confidence >= 0.6) return "text-yellow-600 bg-yellow-50"
    return "text-gray-600 bg-gray-50"
  }

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 0.8) return "高"
    if (confidence >= 0.6) return "中"
    return "低"
  }

  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="h-5 w-5 text-yellow-500" />
          AI 产品推荐
        </CardTitle>
        <CardDescription>
          基于项目历史和客户偏好的智能推荐
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading && (
          <div className="flex flex-col items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-2"></div>
            <p className="text-sm text-muted-foreground">AI分析中...</p>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 p-4 bg-destructive/10 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-destructive">加载失败</p>
              <p className="text-sm text-destructive/80">{error}</p>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={loadRecommendations}
                className="mt-2"
              >
                重试
              </Button>
            </div>
          </div>
        )}

        {!loading && !error && recommendations.length === 0 && (
          <div className="text-center py-8">
            <Sparkles className="h-12 w-12 text-muted-foreground mx-auto mb-2 opacity-50" />
            <p className="text-sm text-muted-foreground">
              暂无推荐产品
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              请先选择项目和客户
            </p>
          </div>
        )}

        {!loading && !error && recommendations.length > 0 && (
          <div className="space-y-3">
            {recommendations.map((rec) => (
              <div 
                key={rec.product_id} 
                className="border rounded-lg p-3 hover:bg-accent/5 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    {/* 产品名称和SKU */}
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-sm truncate">
                        {rec.product_name}
                      </h4>
                      <Badge 
                        variant="secondary" 
                        className={`text-xs ${getConfidenceColor(rec.confidence)}`}
                      >
                        置信度: {getConfidenceLabel(rec.confidence)}
                      </Badge>
                    </div>
                    
                    <p className="text-xs text-muted-foreground mb-1">
                      SKU: {rec.sku}
                    </p>

                    {/* 推荐理由 */}
                    <p className="text-xs text-foreground/80 mb-2 line-clamp-2">
                      {rec.reason}
                    </p>

                    {/* 历史数据 */}
                    <div className="flex flex-wrap gap-3 text-xs">
                      <div className="flex items-center gap-1">
                        <span className="text-muted-foreground">建议价:</span>
                        <span className="font-medium text-primary">
                          ${rec.suggested_price.toFixed(2)}
                        </span>
                      </div>
                      
                      {rec.historical_data.times_quoted > 0 && (
                        <>
                          <div className="flex items-center gap-1">
                            <span className="text-muted-foreground">报价次数:</span>
                            <span className="font-medium">
                              {rec.historical_data.times_quoted}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-1">
                            <TrendingUp className="h-3 w-3 text-green-600" />
                            <span className="text-muted-foreground">接受率:</span>
                            <span className="font-medium text-green-600">
                              {rec.historical_data.acceptance_rate.toFixed(0)}%
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* 添加按钮 */}
                  <Button
                    size="sm"
                    onClick={() => handleAddProduct(rec)}
                    className="flex-shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}

            {/* 推荐说明 */}
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
              <p className="text-xs text-blue-800 dark:text-blue-200">
                💡 <strong>提示:</strong> AI根据项目类型、客户历史和产品关联性为您推荐。
                点击"+"按钮可快速添加到报价单。
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
