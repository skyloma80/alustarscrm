"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sparkles, AlertCircle, CheckCircle, TrendingUp } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

const INCOTERMS = [
  { value: "EXW", label: "EXW - 工厂交货" },
  { value: "FOB", label: "FOB - 装运港船上交货" },
  { value: "CFR", label: "CFR - 成本加运费" },
  { value: "CIF", label: "CIF - 成本、保险费加运费" },
  { value: "DDP", label: "DDP - 完税后交货" },
];

interface AIAnalysisResult {
  cost_items: Array<{
    cost_item_code: string;
    item_name: string;
    category: string;
    estimated_amount: number;
    currency: string;
    unit?: string;
    calculation_basis: string;
    confidence_score: number;
    requires_inquiry: boolean;
    inquiry_target?: string;
    notes?: string;
  }>;
  total_cost_summary: {
    total_cny: number;
    total_usd: number;
    exchange_rate: number;
  };
  analysis: {
    incoterm_applicable_costs: string;
    high_confidence_items: string;
    inquiry_required_items: string;
    cost_optimization_suggestions: string;
    risk_warnings: string;
  };
  recommendations: string[];
}

interface AiAnalysisDialogProps {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function AiAnalysisDialog({
  projectId,
  open,
  onOpenChange,
  onSuccess,
}: AiAnalysisDialogProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AIAnalysisResult | null>(null);
  const [incoterm, setIncoterm] = useState("FOB");

  const handleAnalyze = async () => {
    try {
      setLoading(true);
      toast.info("AI正在分析费用预算...");

      const response = await fetch(`/api/projects/${projectId}/analyze-cost-budget`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ incoterm }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "AI分析失败");
      }

      const data = await response.json();
      setResult(data);
      toast.success("AI分析完成！");
    } catch (error: any) {
      console.error("AI分析失败:", error);
      toast.error("AI分析失败: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async () => {
    if (!result) return;

    try {
      const supabase = createClient();

      // 先尝试通过ID查询，如果失败再通过project_number查询
      let project = await supabase
        .from("projects")
        .select("id")
        .eq("id", projectId)
        .single();

      // 如果通过ID查询失败，尝试通过project_number查询
      if (project.error) {
        project = await supabase
          .from("projects")
          .select("id")
          .eq("project_number", projectId)
          .single();
      }

      if (project.error || !project.data) {
        throw new Error("项目不存在: " + project.error?.message);
      }

      const itemsToInsert = result.cost_items.map((item) => ({
        project_id: project.data.id,
        cost_item_code: item.cost_item_code,
        item_name: item.item_name,
        category: item.category,
        estimated_amount: item.estimated_amount,
        currency: item.currency,
        unit: item.unit,
        requires_inquiry: item.requires_inquiry,
        notes: `AI分析 (${incoterm})\n${item.calculation_basis}\n置信度: ${(item.confidence_score * 100).toFixed(0)}%`,
        source_type: "ai_generated",
      }));

      const { error } = await supabase.from("cost_budget_items").insert(itemsToInsert);

      if (error) throw error;

      toast.success(`已添加 ${itemsToInsert.length} 项AI推荐的费用项`);
      onOpenChange(false);
      setResult(null);
      onSuccess();
    } catch (error: any) {
      console.error("应用AI推荐失败:", error);
      toast.error("应用失败: " + error.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-500" />
            AI智能费用分析
          </DialogTitle>
          <DialogDescription>基于贸易条款智能分析项目的各项费用</DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4">
          {/* 贸易条款选择 */}
          {!result && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>选择贸易条款</Label>
                <Select value={incoterm} onValueChange={setIncoterm}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INCOTERMS.map((term) => (
                      <SelectItem key={term.value} value={term.value}>
                        {term.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Card className="border-blue-200 bg-blue-50">
                <CardContent className="pt-6">
                  <p className="text-sm text-blue-900">
                    💡 AI将根据所选贸易条款，智能分析和预测项目的各项费用，包括：
                  </p>
                  <ul className="mt-2 space-y-1 text-sm text-blue-800 ml-4">
                    <li>• 生产与备货费用</li>
                    <li>• 国内物流费用</li>
                    <li>• 国际运输费用</li>
                    <li>• 清关单证费用</li>
                    <li>• 保险金融费用</li>
                    <li>• 目的港费用</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          )}

          {/* AI分析结果 */}
          {result && (
            <div className="space-y-4">
              {/* 费用汇总 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">费用汇总</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <div className="text-sm text-gray-500">人民币总额</div>
                      <div className="text-xl font-bold">
                        ¥{result.total_cost_summary.total_cny.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-500">美元总额</div>
                      <div className="text-xl font-bold">
                        ${result.total_cost_summary.total_usd.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-500">汇率</div>
                      <div className="text-xl font-bold">
                        {result.total_cost_summary.exchange_rate}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* AI推荐的费用项 */}
              <div className="space-y-2">
                <h3 className="font-semibold">
                  AI推荐的费用项 ({result.cost_items.length}项)
                </h3>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {result.cost_items.map((item, index) => (
                    <Card key={index} className="border-l-4 border-l-purple-500">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium">{item.item_name}</span>
                              <Badge variant="outline">{item.cost_item_code}</Badge>
                              {item.requires_inquiry && (
                                <Badge variant="secondary">需询价</Badge>
                              )}
                              <Badge
                                variant={
                                  item.confidence_score > 0.8
                                    ? "default"
                                    : item.confidence_score > 0.6
                                    ? "secondary"
                                    : "outline"
                                }
                              >
                                置信度: {(item.confidence_score * 100).toFixed(0)}%
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-600 mt-1">
                              {item.calculation_basis}
                            </p>
                            {item.inquiry_target && (
                              <p className="text-sm text-blue-600 mt-1">
                                📋 询价对象: {item.inquiry_target}
                              </p>
                            )}
                          </div>
                          <div className="text-right ml-4 min-w-[100px]">
                            <div className="font-semibold">
                              {item.currency} {item.estimated_amount.toLocaleString()}
                            </div>
                            {item.unit && (
                              <div className="text-sm text-gray-500">{item.unit}</div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* AI分析洞察 */}
              <div className="space-y-2">
                <h3 className="font-semibold">AI分析洞察</h3>

                <Card className="border-blue-200 bg-blue-50">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-2">
                      <CheckCircle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="font-medium text-blue-900 mb-1">适用费用范围</div>
                        <p className="text-sm text-blue-800">
                          {result.analysis.incoterm_applicable_costs}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-green-200 bg-green-50">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="font-medium text-green-900 mb-1">高置信度费用项</div>
                        <p className="text-sm text-green-800">
                          {result.analysis.high_confidence_items}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-yellow-200 bg-yellow-50">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="font-medium text-yellow-900 mb-1">需要询价的费用项</div>
                        <p className="text-sm text-yellow-800">
                          {result.analysis.inquiry_required_items}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-purple-200 bg-purple-50">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-2">
                      <TrendingUp className="h-5 w-5 text-purple-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="font-medium text-purple-900 mb-1">成本优化建议</div>
                        <p className="text-sm text-purple-800">
                          {result.analysis.cost_optimization_suggestions}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {result.analysis.risk_warnings && (
                  <Card className="border-red-200 bg-red-50">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <div className="font-medium text-red-900 mb-1">风险提示</div>
                          <p className="text-sm text-red-800">
                            {result.analysis.risk_warnings}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* 建议列表 */}
              {result.recommendations && result.recommendations.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">建议</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {result.recommendations.map((rec, index) => (
                        <li key={index} className="flex gap-2">
                          <span className="text-purple-600 font-bold">{index + 1}.</span>
                          <span className="text-sm">{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="border-t pt-4">
          {!result ? (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                取消
              </Button>
              <Button onClick={handleAnalyze} disabled={loading}>
                {loading ? (
                  <>
                    <Sparkles className="h-4 w-4 mr-2 animate-spin" />
                    分析中...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    开始分析
                  </>
                )}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setResult(null);
                  onOpenChange(false);
                }}
              >
                关闭
              </Button>
              <Button onClick={handleApply}>
                <CheckCircle className="h-4 w-4 mr-2" />
                应用推荐 ({result.cost_items.length}项)
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
