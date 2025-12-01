"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Bot, 
  Settings, 
  Save, 
  AlertCircle, 
  CheckCircle,
  Zap,
  RotateCcw
} from "lucide-react";

interface AgentConfig {
  enabled: boolean;
  prompt: string;  // 统一的 AI 提示词
  variables?: string[];
  model?: string;
  temperature?: number;
  max_tokens?: number;
}

interface RFQAgentConfigProps {
  rfqId?: string;  // 可选，全局模式不需要
  rfqNumber?: string;
  rfqTitle?: string;
  initialConfig?: AgentConfig;
  onSave?: (config: AgentConfig) => Promise<void>;
  mode?: 'rfq' | 'global';  // 新增：支持两种模式
}

const DEFAULT_CONFIG: AgentConfig = {
  enabled: true,
  prompt: `你是一个专业的采购分析师，擅长比较供应商报价并提供最优采购建议。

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
3. 计算推荐方案的总成本和节省金额
4. 评估多供应商采购的风险

# 输出JSON格式：
{
  "overall_recommendation": {
    "best_supplier_id": "供应商ID",
    "best_supplier_name": "供应商名称",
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
      "reason": "选择理由",
      "alternatives": []
    }
  ],
  "cost_analysis": {
    "recommended_plan_total": 推荐方案总价数字,
    "single_supplier_min_total": 单一供应商最低总价数字,
    "savings": 节省金额数字,
    "savings_percentage": 节省百分比数字
  },
  "risk_assessment": {
    "multi_supplier_complexity": "多供应商管理复杂度评估",
    "recommendation": "综合建议"
  }
}

**重要：所有ID字段必须从输入数据中原样复制，不要创造或翻译！**`,
  variables: ["rfq_number", "rfq_title", "rfq_items", "quotations"]
};

export function RFQAgentConfig({ 
  rfqId, 
  rfqNumber, 
  rfqTitle, 
  initialConfig, 
  onSave,
  mode = 'rfq'  // 默认为 RFQ 模式
}: RFQAgentConfigProps) {
  const [config, setConfig] = useState<AgentConfig>(initialConfig || DEFAULT_CONFIG);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [saving, setSaving] = useState(false);

  // 当 initialConfig 变化时更新 config
  useEffect(() => {
    if (initialConfig) {
      setConfig({
        ...DEFAULT_CONFIG,
        ...initialConfig,
        // 如果 prompt 为空，使用默认值
        prompt: initialConfig.prompt || DEFAULT_CONFIG.prompt,
      });
    }
  }, [initialConfig]);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (onSave) {
        // 使用自定义保存回调
        await onSave(config);
      } else if (mode === 'rfq' && rfqId) {
        // RFQ 模式：保存到 rfqs 表
        const supabase = createClient();
        const { error } = await supabase
          .from('rfqs')
          .update({
            agent_config: config,
            updated_at: new Date().toISOString()
          })
          .eq('id', rfqId);

        if (error) throw error;
        alert('RFQ Agent 配置已保存');
      }
    } catch (error) {
      console.error('保存配置失败:', error);
      alert('保存失败，请重试');
    } finally {
      setSaving(false);
    }
  };

  // 根据模式显示不同的标题
  const getTitle = () => {
    if (mode === 'global') {
      return {
        title: 'RFQ 报价分析 Agent',
        description: '配置全局默认提示词，所有 RFQ 将使用此配置（可在每个 RFQ 中单独覆盖）'
      };
    }
    return {
      title: 'AI Agent 配置',
      description: `为 ${rfqTitle || 'RFQ'} (${rfqNumber || rfqId}) 配置专属AI分析`
    };
  };

  const titleInfo = getTitle();

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">{titleInfo.title}</h2>
          <p className="text-muted-foreground">
            {titleInfo.description}
          </p>
        </div>
        <Badge variant="secondary" className="flex items-center gap-1">
          <Bot className="h-3 w-3" />
          {mode === 'global' ? '全局默认' : '智能助手'}
        </Badge>
      </div>

      {/* RFQ 比价分析 Agent */}
      <Card className="relative">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100">
                <Bot className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <CardTitle className="flex items-center gap-2">
                  RFQ 比价分析 Agent
                  {config.enabled && (
                    <Badge variant="default" className="text-xs">
                      已启用
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>
                  智能分析供应商报价，推荐最优采购方案
                </CardDescription>
              </div>
            </div>
            <Switch
              checked={config.enabled}
              onCheckedChange={(enabled) => setConfig(prev => ({ ...prev, enabled }))}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* 模型选择 */}
          {config.enabled && (
            <div className="space-y-2">
              <Label htmlFor="model">AI 模型</Label>
              <Input
                id="model"
                value={config.model || ''}
                onChange={(e) => setConfig(prev => ({ ...prev, model: e.target.value }))}
                placeholder="输入模型名称，如：deepseek-chat"
              />
              <div className="text-xs text-muted-foreground space-y-1">
                <p className="font-medium">常用模型示例：</p>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setConfig(prev => ({ ...prev, model: 'deepseek-chat' }))}
                    className="text-left p-2 rounded border hover:bg-muted transition-colors"
                  >
                    <div className="font-medium text-foreground">deepseek-chat</div>
                    <div className="text-xs">快速响应 (2-5秒) · 推荐</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig(prev => ({ ...prev, model: 'deepseek-reasoner' }))}
                    className="text-left p-2 rounded border hover:bg-muted transition-colors"
                  >
                    <div className="font-medium text-foreground">deepseek-reasoner</div>
                    <div className="text-xs">深度推理 (50-100秒)</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig(prev => ({ ...prev, model: 'gpt-4' }))}
                    className="text-left p-2 rounded border hover:bg-muted transition-colors"
                  >
                    <div className="font-medium text-foreground">gpt-4</div>
                    <div className="text-xs">OpenAI 高级模型</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig(prev => ({ ...prev, model: 'gpt-3.5-turbo' }))}
                    className="text-left p-2 rounded border hover:bg-muted transition-colors"
                  >
                    <div className="font-medium text-foreground">gpt-3.5-turbo</div>
                    <div className="text-xs">OpenAI 快速模型</div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 高级配置 */}
          {config.enabled && (
            <div className="space-y-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="w-full justify-between"
              >
                <span>高级配置</span>
                <Settings className={`h-4 w-4 transition-transform ${showAdvanced ? 'rotate-90' : ''}`} />
              </Button>
              
              {showAdvanced && (
                <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                  <div className="space-y-2">
                    <Label htmlFor="temperature">Temperature (创造性)</Label>
                    <Input
                      id="temperature"
                      type="number"
                      min="0"
                      max="2"
                      step="0.1"
                      value={config.temperature || ''}
                      onChange={(e) => setConfig(prev => ({ ...prev, temperature: parseFloat(e.target.value) || undefined }))}
                      placeholder="0.3"
                    />
                    <p className="text-xs text-muted-foreground">
                      0 = 精确，2 = 创造性。推荐 0.2-0.3
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="max_tokens">Max Tokens (最大输出长度)</Label>
                    <Input
                      id="max_tokens"
                      type="number"
                      min="1000"
                      max="64000"
                      step="1000"
                      value={config.max_tokens || ''}
                      onChange={(e) => setConfig(prev => ({ ...prev, max_tokens: parseInt(e.target.value) || undefined }))}
                      placeholder="4000"
                    />
                    <p className="text-xs text-muted-foreground">
                      控制AI输出长度。推荐 4000-8000
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 自定义AI提示词 */}
          {config.enabled && (
            <div className="space-y-2">
              <Label htmlFor="custom-prompt">自定义AI提示词</Label>
              <Textarea
                id="custom-prompt"
                value={config.prompt}
                onChange={(e) => setConfig(prev => ({ ...prev, prompt: e.target.value }))}
                placeholder={`为 ${rfqTitle || 'RFQ'} 定制专属的AI分析提示词。

必须包含占位符：
- {{rfq_number}} - RFQ 编号
- {{rfq_title}} - RFQ 标题  
- {{rfq_items}} - 产品清单
- {{quotations}} - 供应商报价

示例：
你是专业的采购分析师。

# 分析以下RFQ报价：
RFQ编号：{{rfq_number}}

## 产品清单：
{{rfq_items}}

## 供应商报价：
{{quotations}}

请分析并以JSON格式输出推荐方案...`}
                rows={20}
                className="font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground">
                💡 提示：必须包含 {'{{rfq_items}}'} 和 {'{{quotations}}'} 占位符
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfig(prev => ({ ...prev, prompt: DEFAULT_CONFIG.prompt }))}
                  className="text-xs"
                >
                  <RotateCcw className="h-3 w-3 mr-1" />
                  恢复默认提示词
                </Button>
              </div>
            </div>
          )}

          {/* 状态信息 */}
          <div className="pt-4 border-t">
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                {config.enabled ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-gray-400" />
                )}
                <span>
                  {config.enabled ? '已启用' : '未启用'}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Zap className="h-4 w-4" />
                <span>模型: {config.model || '使用全局配置'}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 保存按钮 */}
      <div className="flex justify-end pt-6 border-t">
        <Button 
          onClick={handleSave} 
          disabled={saving}
          className="min-w-24"
        >
          {saving ? (
            <>
              <Settings className="h-4 w-4 mr-2 animate-spin" />
              保存中...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              保存配置
            </>
          )}
        </Button>
      </div>

    </div>
  );
}
