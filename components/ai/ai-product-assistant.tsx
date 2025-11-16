"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Bot, FileText, Sparkles, Upload, Zap, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface AIProductAssistantProps {
  projectId: string;
  onAction?: (action: string, result?: any) => void;
}

export function AIProductAssistant({ projectId, onAction }: AIProductAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);

  const handleDocumentExtraction = async () => {
    setIsProcessing(true);
    try {
      toast.info('🤖 AI产品助手正在分析项目文档...');
      
      const response = await fetch(`/api/projects/${projectId}/extract-products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quality_threshold: 0.7,
          update_existing: false,
          auto_save: true
        })
      });

      if (response.ok) {
        const result = await response.json();
        setLastResult(result);
        
        const { summary } = result;
        toast.success(
          `✅ 产品提取完成！发现 ${summary.products_found || 0} 个产品，插入 ${summary.products_inserted || 0} 个`
        );
        
        onAction?.('document_extraction', result);
      } else {
        const error = await response.json();
        throw new Error(error.error || '提取失败');
      }
    } catch (error) {
      console.error('产品提取失败:', error);
      toast.error(`❌ 提取失败: ${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleProductAnalysis = async () => {
    setIsProcessing(true);
    try {
      toast.info('🧠 AI正在分析产品数据...');
      
      const response = await fetch('/api/ai/test/product-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          analysisType: 'product_analysis'
        })
      });

      if (response.ok) {
        const result = await response.json();
        setLastResult(result);
        toast.success('✅ 产品分析完成！');
        onAction?.('product_analysis', result);
      } else {
        throw new Error('分析请求失败');
      }
    } catch (error) {
      console.error('产品分析失败:', error);
      toast.error('❌ 分析失败');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSmartSuggestions = async () => {
    setIsProcessing(true);
    try {
      toast.info('💡 AI正在生成智能建议...');
      
      const response = await fetch('/api/ai/test/product-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          analysisType: 'smart_suggestions'
        })
      });

      if (response.ok) {
        const result = await response.json();
        setLastResult(result);
        toast.success('💡 智能建议已生成！');
        onAction?.('smart_suggestions', result);
      } else {
        throw new Error('建议生成请求失败');
      }
    } catch (error) {
      console.error('建议生成失败:', error);
      toast.error('❌ 建议生成失败');
    } finally {
      setIsProcessing(false);
    }
  };

  const aiFeatures = [
    {
      id: 'extract',
      title: '智能产品提取',
      description: '从项目文档中自动提取产品信息',
      icon: FileText,
      color: 'bg-blue-500',
      action: handleDocumentExtraction
    },
    {
      id: 'analyze',
      title: '产品数据分析',
      description: '分析现有产品数据，提供洞察报告',
      icon: Sparkles,
      color: 'bg-purple-500',
      action: handleProductAnalysis
    },
    {
      id: 'suggest',
      title: '智能优化建议',
      description: '基于数据分析提供优化建议',
      icon: Zap,
      color: 'bg-green-500',
      action: handleSmartSuggestions
    }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="flex items-center gap-2">
          <Bot className="h-4 w-4" />
          AI产品助手
          <Badge variant="secondary" className="text-xs">Beta</Badge>
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg">
              <Bot className="h-5 w-5 text-white" />
            </div>
            AI产品助手
          </DialogTitle>
          <DialogDescription>
            智能分析产品数据，提供自动化的产品管理功能
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* AI功能列表 */}
          <div className="grid gap-3">
            {aiFeatures.map((feature) => {
              const IconComponent = feature.icon;
              return (
                <Card key={feature.id} className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 ${feature.color} rounded-lg`}>
                          <IconComponent className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <h4 className="font-medium">{feature.title}</h4>
                          <p className="text-sm text-muted-foreground">{feature.description}</p>
                        </div>
                      </div>
                      <Button
                        onClick={feature.action}
                        disabled={isProcessing}
                        size="sm"
                      >
                        {isProcessing ? '处理中...' : '执行'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Separator />

          {/* 最近执行结果 */}
          {lastResult && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  最近执行结果
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <pre className="text-xs bg-muted p-3 rounded-md overflow-auto max-h-32">
                  {JSON.stringify(lastResult, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}

          {/* 使用提示 */}
          <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-lg">
            <div className="font-medium mb-1">💡 使用提示：</div>
            <ul className="space-y-1">
              <li>• 智能产品提取：需要项目中有文档文件</li>
              <li>• 产品数据分析：分析现有产品的分布和特征</li>
              <li>• 智能优化建议：基于AI分析提供改进建议</li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
