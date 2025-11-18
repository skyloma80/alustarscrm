"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  Plus,
  TrendingUp,
  Package,
  Truck,
  Ship,
  FileText,
  Shield,
  DollarSign,
  RefreshCw,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { CostItemList } from "./cost-item-list";
import { AddCostItemDialog } from "./add-cost-item-dialog";
import { AiAnalysisDialog } from "./ai-analysis-dialog";

interface CostItem {
  id: string;
  cost_item_code: string;
  item_name: string;
  category: string;
  estimated_amount: number;
  actual_amount?: number;
  currency: string;
  unit?: string;
  is_locked: boolean;
  requires_inquiry: boolean;
  notes?: string;
  source_type?: string;
}

interface BudgetSummary {
  total_estimated: number;
  total_actual: number;
  product_cost_total: number;
  other_costs_total: number;
}

export const COST_CATEGORIES = [
  { value: "production", label: "生产与备货", icon: Package, color: "bg-blue-500" },
  { value: "domestic_logistics", label: "国内物流", icon: Truck, color: "bg-green-500" },
  { value: "international_shipping", label: "国际运输", icon: Ship, color: "bg-purple-500" },
  { value: "customs_clearance", label: "清关单证", icon: FileText, color: "bg-orange-500" },
  { value: "insurance_finance", label: "保险金融", icon: Shield, color: "bg-red-500" },
  { value: "destination", label: "目的港费用", icon: DollarSign, color: "bg-yellow-500" },
  { value: "other", label: "其他费用", icon: TrendingUp, color: "bg-gray-500" },
];

export function CostBudgetCard({ projectId }: { projectId: string }) {
  const [costItems, setCostItems] = useState<CostItem[]>([]);
  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showAiDialog, setShowAiDialog] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(COST_CATEGORIES.map(c => c.value))
  );

  useEffect(() => {
    loadCostBudget();
  }, [projectId]);

  const loadCostBudget = async () => {
    try {
      setLoading(true);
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

      const projectUuid = project.data.id;

      // 加载费用明细
      const { data: items, error: itemsError } = await supabase
        .from("cost_budget_items")
        .select("*")
        .eq("project_id", projectUuid)
        .order("category", { ascending: true })
        .order("created_at", { ascending: true });

      if (itemsError) throw itemsError;
      setCostItems(items || []);

      // 加载产品成本（从采购计划）
      const { data: procurementItems } = await supabase
        .from("procurement_plan_items")
        .select("quantity, unit_price, currency")
        .eq("project_id", projectUuid);

      const productCostTotal = procurementItems?.reduce(
        (sum, item) => sum + item.quantity * item.unit_price,
        0
      ) || 0;

      // 计算统计数据
      const totalEstimated = items?.reduce((sum, item) => sum + item.estimated_amount, 0) || 0;
      const totalActual = items?.reduce((sum, item) => sum + (item.actual_amount || 0), 0) || 0;
      const otherCostsTotal = totalEstimated;

      setSummary({
        total_estimated: totalEstimated + productCostTotal,
        total_actual: totalActual + productCostTotal,
        product_cost_total: productCostTotal,
        other_costs_total: otherCostsTotal,
      });
    } catch (error: any) {
      console.error("加载费用预算失败:", error);
      toast.error("加载失败: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleCategory = (category: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(category)) {
      newExpanded.delete(category);
    } else {
      newExpanded.add(category);
    }
    setExpandedCategories(newExpanded);
  };

  const getCategoryItems = (category: string) => {
    return costItems.filter((item) => item.category === category);
  };

  const getCategoryTotal = (category: string) => {
    return getCategoryItems(category).reduce(
      (sum, item) => sum + (item.actual_amount || item.estimated_amount),
      0
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
            <span className="ml-2 text-gray-500">加载中...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                费用预算管理
              </CardTitle>
              <CardDescription>管理项目的各项费用预算和实际成本</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowAiDialog(true)}>
                <Sparkles className="h-4 w-4 mr-2" />
                AI智能分析
              </Button>
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                添加费用项
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* 费用概览 */}
          {summary && (
            <div className="grid grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-sm font-medium text-gray-500">预估总费用</div>
                  <div className="text-2xl font-bold">
                    ¥{summary.total_estimated.toLocaleString()}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-sm font-medium text-gray-500">实际总费用</div>
                  <div className="text-2xl font-bold">
                    ¥{summary.total_actual.toLocaleString()}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-sm font-medium text-gray-500">产品成本</div>
                  <div className="text-2xl font-bold text-blue-600">
                    ¥{summary.product_cost_total.toLocaleString()}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-sm font-medium text-gray-500">其他费用</div>
                  <div className="text-2xl font-bold text-purple-600">
                    ¥{summary.other_costs_total.toLocaleString()}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* 费用明细 - 按分类展示 */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">费用明细</h3>

            {COST_CATEGORIES.map((category) => {
              const items = getCategoryItems(category.value);
              const total = getCategoryTotal(category.value);
              const isExpanded = expandedCategories.has(category.value);
              const Icon = category.icon;

              return (
                <Card key={category.value}>
                  <CardHeader
                    className="cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => toggleCategory(category.value)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {isExpanded ? (
                          <ChevronDown className="h-5 w-5 text-gray-400" />
                        ) : (
                          <ChevronRight className="h-5 w-5 text-gray-400" />
                        )}
                        <div className={`p-2 rounded-lg ${category.color} bg-opacity-10`}>
                          <Icon className={`h-5 w-5 ${category.color.replace('bg-', 'text-')}`} />
                        </div>
                        <div>
                          <CardTitle className="text-base">{category.label}</CardTitle>
                          <CardDescription>{items.length} 项费用</CardDescription>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold">¥{total.toLocaleString()}</div>
                        {summary && summary.total_estimated > 0 && (
                          <div className="text-sm text-gray-500">
                            {((total / summary.total_estimated) * 100).toFixed(1)}%
                          </div>
                        )}
                      </div>
                    </div>
                  </CardHeader>

                  {isExpanded && (
                    <CardContent>
                      <CostItemList
                        items={items}
                        onRefresh={loadCostBudget}
                      />
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 对话框组件 */}
      <AddCostItemDialog
        projectId={projectId}
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSuccess={loadCostBudget}
      />

      <AiAnalysisDialog
        projectId={projectId}
        open={showAiDialog}
        onOpenChange={setShowAiDialog}
        onSuccess={loadCostBudget}
      />
    </>
  );
}
