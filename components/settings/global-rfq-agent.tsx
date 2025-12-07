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
import { DEFAULT_RFQ_ANALYSIS_PROMPT } from "@/lib/config/prompts";

interface GlobalRFQAgentProps {
  onSave?: () => void;
}

export function GlobalRFQAgent({ onSave }: GlobalRFQAgentProps) {
  const supabase = createClient();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prompt, setPrompt] = useState(DEFAULT_RFQ_ANALYSIS_PROMPT);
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

  const handleReset = async () => {
    if (!confirm('确定要恢复默认提示词吗？这将覆盖当前配置。')) {
      return;
    }

    setSaving(true);
    try {
      console.log('🔄 开始恢复默认提示词...');
      console.log('📝 默认提示词长度:', DEFAULT_RFQ_ANALYSIS_PROMPT.length, '字符');

      // 自动保存到数据库
      const { data: existingConfig } = await supabase
        .from('app_config')
        .select('*')
        .eq('config_key', 'ai_service_config')
        .single();

      if (existingConfig) {
        const updatedConfig = {
          ...existingConfig.config_value,
          rfq_analysis_prompt: DEFAULT_RFQ_ANALYSIS_PROMPT,
        };

        const { error } = await supabase
          .from('app_config')
          .update({ 
            config_value: updatedConfig,
            updated_at: new Date().toISOString()
          })
          .eq('config_key', 'ai_service_config');

        if (error) throw error;
        console.log('✅ 数据库更新成功');
      }

      // 更新前端状态（这样就不需要刷新页面了）
      setPrompt(DEFAULT_RFQ_ANALYSIS_PROMPT);
      console.log('✅ 编辑器内容已更新');

      toast({
        title: "恢复成功",
        description: "已恢复为默认提示词并保存到数据库",
      });

      if (onSave) onSave();
    } catch (error: any) {
      console.error('❌ 恢复失败:', error);
      toast({
        title: "恢复失败",
        description: error.message || '未知错误',
        variant: "destructive",
      });
    } finally {
      setSaving(false);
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
              </Button>
              <Button
                variant={model === "deepseek-reasoner" ? "default" : "outline"}
                size="sm"
                onClick={() => setModel("deepseek-reasoner")}
              >
                deepseek-reasoner
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              💡 推荐使用 deepseek-chat（快速响应，2-5秒）
            </p>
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
            <Button onClick={handleReset} variant="outline" size="sm" disabled={saving}>
              <RotateCcw className="h-4 w-4 mr-2" />
              {saving ? "保存中..." : "恢复默认"}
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
