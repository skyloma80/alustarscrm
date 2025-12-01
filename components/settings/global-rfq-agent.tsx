"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  Bot, 
  Save, 
  RotateCcw,
  ChevronDown,
  Zap
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DEFAULT_PROMPT = `你是一个专业的采购分析师，擅长比较供应商报价并提供最优采购建议。

# 分析以下RFQ报价：

RFQ编号：{{rfq_number}}
RFQ标题：{{rfq_title}}

## 产品清单：
{{rfq_items}}

## 供应商报价：
{{quotations}}

# 分析要求：
1. 为每个产品推荐最优供应商（综合考虑价格、交期、质量）
2. 如果不同产品的最优供应商不同，推荐混合采购方案
3. **计算推荐方案的总成本**：将每个产品的（推荐单价 × 数量）相加得到总价
4. 计算单一供应商方案的最低总价，并计算节省金额
5. 评估多供应商采购的风险

# 成本计算示例：
假设有2个产品：
- 产品A：100件，供应商1报价10元/件，供应商2报价8元/件 → 推荐供应商2，小计=8×100=800
- 产品B：50件，供应商1报价20元/件，供应商2报价25元/件 → 推荐供应商1，小计=20×50=1000
- **推荐方案总价** = 800 + 1000 = 1800
- 单一供应商最低总价 = min(供应商1总价, 供应商2总价)
- 节省金额 = 单一供应商最低总价 - 推荐方案总价

# 输出JSON格式：
{
  "overall_recommendation": {
    "best_supplier_id": "供应商ID或mixed（从输入中获取）",
    "best_supplier_name": "供应商名称或混合采购方案",
    "reason": "选择理由"
  },
  "item_recommendations": [
    {
      "item_name": "产品名称",
      "rfq_item_id": "RFQ产品项ID（从输入中获取）",
      "sku": "SKU（从输入中获取）",
      "best_supplier_id": "最优供应商ID（从输入中获取）",
      "best_supplier_name": "最优供应商名称",
      "best_quotation_id": "最优报价单ID（从输入中获取）",
      "best_quotation_item_id": "最优报价项ID（从输入中获取）",
      "unit_price": 最优单价数字,
      "quantity": 采购数量,
      "subtotal": 小计金额（单价×数量）,
      "reason": "选择理由",
      "alternatives": []
    }
  ],
  "cost_analysis": {
    "recommended_plan_total": 推荐方案总价（所有产品小计之和）,
    "single_supplier_min_total": 单一供应商最低总价,
    "savings": 节省金额,
    "savings_percentage": 节省百分比
  },
  "risk_assessment": {
    "multi_supplier_complexity": "多供应商管理复杂度评估",
    "recommendation": "综合建议"
  }
}

**重要约束：**
1. 所有ID字段（supplier_id, rfq_item_id, quotation_id等）必须从输入数据中原样复制，不要创造或翻译！
2. 所有价格必须从输入数据中原样复制，不要更改或计算错误！
3. recommended_plan_total 必须等于所有 item_recommendations 中 subtotal 的总和！`;

interface GlobalRFQAgentProps {
  onSave?: () => void;
}

export function GlobalRFQAgent({ onSave }: GlobalRFQAgentProps) {
  const supabase = createClient();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [model, setModel] = useState("deepseek-chat");
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('app_config')
        .select('config_value')
        .eq('config_key', 'ai_service_config')
        .single();

      if (error) throw error;

      if (data?.config_value?.rfq_analysis_prompt) {
        setPrompt(data.config_value.rfq_analysis_prompt);
      }
    } catch (error) {
      console.error('Error loading config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      console.log('🔄 开始保存全局 Agent 配置...');
      
      // 读取当前配置
      const { data: currentConfig, error: readError } = await supabase
        .from('app_config')
        .select('config_value')
        .eq('config_key', 'ai_service_config')
        .single();

      if (readError && readError.code !== 'PGRST116') {
        // PGRST116 是 "not found" 错误，可以忽略
        console.error('读取配置失败:', readError);
        throw new Error(`读取配置失败: ${readError.message}`);
      }

      console.log('📦 当前配置:', currentConfig?.config_value);

      // 合并配置
      const updatedConfig = {
        ...(currentConfig?.config_value || {}),
        rfq_analysis_prompt: prompt,
      };

      console.log('💾 准备保存的配置:', updatedConfig);

      // 保存到 app_config 表（与 RFQ 表无关）
      const { data: upsertData, error: upsertError } = await supabase
        .from('app_config')
        .upsert({
          config_key: 'ai_service_config',
          config_name: 'AI 服务配置',
          config_description: 'AI 服务提供商和模型配置',
          config_value: updatedConfig,
          config_type: 'ai',
          config_group: 'service',
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'config_key'
        })
        .select();

      if (upsertError) {
        console.error('❌ Upsert 错误详情:', {
          message: upsertError.message,
          details: upsertError.details,
          hint: upsertError.hint,
          code: upsertError.code,
        });
        throw new Error(`保存失败: ${upsertError.message}`);
      }

      console.log('✅ 保存成功:', upsertData);
      toast({
        title: "保存成功",
        description: "全局 Agent 配置已保存",
      });
      if (onSave) onSave();
    } catch (error: any) {
      console.error('❌ 保存失败:', {
        message: error.message,
        stack: error.stack,
        error: error,
      });
      toast({
        title: "保存失败",
        description: error.message || '未知错误',
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (confirm('确定要恢复默认提示词吗？')) {
      setPrompt(DEFAULT_PROMPT);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* RFQ 报价分析 Agent */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/20">
                <Bot className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <CardTitle className="flex items-center gap-2">
                  RFQ 报价分析 Agent
                  <Badge variant="secondary">全局默认</Badge>
                </CardTitle>
                <CardDescription>
                  智能分析供应商报价，推荐最优采购方案
                </CardDescription>
              </div>
            </div>
            <Zap className="h-5 w-5 text-yellow-500" />
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* AI 模型选择 */}
          <div className="space-y-2">
            <Label>AI 模型</Label>
            <Input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="deepseek-chat"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              <Button
                variant={model === "deepseek-chat" ? "default" : "outline"}
                size="sm"
                onClick={() => setModel("deepseek-chat")}
              >
                deepseek-chat
                <span className="ml-2 text-xs text-muted-foreground">快速响应 (2-5秒) · 推荐</span>
              </Button>
              <Button
                variant={model === "deepseek-reasoner" ? "default" : "outline"}
                size="sm"
                onClick={() => setModel("deepseek-reasoner")}
              >
                deepseek-reasoner
                <span className="ml-2 text-xs text-muted-foreground">深度推理 (50-100秒)</span>
              </Button>
            </div>
          </div>

          {/* 高级配置 */}
          <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between">
                高级配置
                <ChevronDown className={`h-4 w-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-4 pt-4">
              <p className="text-sm text-muted-foreground">
                高级参数配置在 AI 服务标签页中设置
              </p>
            </CollapsibleContent>
          </Collapsible>

          {/* 自定义提示词 */}
          <div className="space-y-2">
            <Label htmlFor="prompt">自定义AI提示词</Label>
            <p className="text-sm text-muted-foreground">
              配置全局默认提示词，所有 RFQ 将使用此配置（可在每个 RFQ 中单独覆盖）
            </p>
            <div className="flex gap-2 flex-wrap mb-2">
              <Badge variant="outline" className="font-mono text-xs">
                {'{{rfq_number}}'}
              </Badge>
              <Badge variant="outline" className="font-mono text-xs">
                {'{{rfq_title}}'}
              </Badge>
              <Badge variant="outline" className="font-mono text-xs">
                {'{{rfq_items}}'}
              </Badge>
              <Badge variant="outline" className="font-mono text-xs">
                {'{{quotations}}'}
              </Badge>
            </div>
            <Textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="min-h-[400px] font-mono text-sm"
              placeholder="输入提示词..."
            />
          </div>

          {/* 操作按钮 */}
          <div className="flex items-center gap-2 pt-4">
            <Button onClick={handleReset} variant="outline" size="sm">
              <RotateCcw className="h-4 w-4 mr-2" />
              恢复默认
            </Button>
            <div className="flex-1" />
            <Button onClick={handleSave} disabled={saving} size="lg">
              <Save className="h-4 w-4 mr-2" />
              {saving ? '保存中...' : '保存配置'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 未来扩展 */}
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="text-muted-foreground flex items-center gap-2">
            <Bot className="h-5 w-5" />
            更多 Agents 即将推出
          </CardTitle>
          <CardDescription>
            未来将支持更多智能 Agent：文档提取、产品分析、价格优化等
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
