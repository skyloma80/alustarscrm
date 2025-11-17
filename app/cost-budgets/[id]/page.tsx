"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Bot, 
  Plus, 
  Mail, 
  Phone, 
  MessageSquare, 
  TrendingUp, 
  DollarSign,
  Package,
  Ship,
  FileText,
  Shield,
  Building,
  AlertCircle,
  CheckCircle,
  Clock,
  Loader2
} from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface CostBudget {
  id: string;
  reference_type: string;
  reference_id: string;
  version: number;
  status: string;
  incoterm: string;
  port_of_loading: string;
  port_of_discharge: string;
  shipping_method: string;
  container_type: string;
  total_weight: number;
  total_volume: number;
  total_value: number;
  currency: string;
  total_cost: number;
  total_cost_cny: number;
  exchange_rate: number;
  ai_analysis_status: string;
  ai_analysis_result: any;
  ai_suggestions: string;
  created_at: string;
  cost_budget_items?: CostBudgetItem[];
}

interface CostBudgetItem {
  id: string;
  item_name: string;
  item_code: string;
  category: string;
  quantity: number;
  unit: string;
  unit_price: number;
  currency: string;
  amount: number;
  amount_cny: number;
  source: string;
  status: string;
  confidence_score?: number;
  notes: string;
}

export default function CostBudgetPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [budget, setBudget] = useState<CostBudget | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  useEffect(() => {
    if (id) {
      fetchBudget();
    }
  }, [id]);

  const fetchBudget = async () => {
    try {
      const response = await fetch(`/api/cost-budgets?reference_id=${id}`);
      const data = await response.json();
      
      if (data.data && data.data.length > 0) {
        setBudget(data.data[0]);
      }
    } catch (error) {
      console.error("Error fetching budget:", error);
      toast({
        title: "错误",
        description: "加载费用预算失败",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAIAnalyze = async () => {
    if (!budget) return;

    setAnalyzing(true);
    try {
      const response = await fetch(`/api/cost-budgets/${budget.id}/analyze`, {
        method: "POST"
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "AI分析完成",
          description: "费用预算已智能分析完成",
        });
        fetchBudget(); // 重新加载数据
      } else {
        throw new Error(data.error || "AI分析失败");
      }
    } catch (error: any) {
      console.error("Error analyzing budget:", error);
      toast({
        title: "AI分析失败",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleInquire = async (inquiryType: string) => {
    if (!budget || selectedItems.length === 0) {
      toast({
        title: "请选择费用项",
        description: "请至少选择一个需要询价的费用项",
        variant: "destructive"
      });
      return;
    }

    // TODO: 打开询价对话框
    toast({
      title: "功能开发中",
      description: `${inquiryType}询价功能即将推出`,
    });
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, any> = {
      '生产与备货阶段': Package,
      '国内物流与港口': Ship,
      '国际运输': Ship,
      '清关与单证': FileText,
      '保险与金融': Shield,
      '目的港费用': Building,
      '其他费用': DollarSign
    };
    return icons[category] || DollarSign;
  };

  const getSourceBadge = (source: string) => {
    const badges: Record<string, { variant: "default" | "secondary" | "destructive" | "outline", label: string }> = {
      'MANUAL': { variant: 'default', label: '手动录入' },
      'AI_ESTIMATE': { variant: 'secondary', label: 'AI估算' },
      'HISTORICAL': { variant: 'outline', label: '历史数据' },
      'INQUIRY': { variant: 'outline', label: '询价' }
    };
    return badges[source] || { variant: 'default', label: source };
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { variant: "default" | "secondary" | "destructive" | "outline", label: string }> = {
      'ESTIMATED': { variant: 'outline', label: '预估' },
      'INQUIRED': { variant: 'secondary', label: '已询价' },
      'CONFIRMED': { variant: 'default', label: '已确认' }
    };
    return badges[status] || { variant: 'default', label: status };
  };

  // 按分类分组费用项
  const groupedItems = budget?.cost_budget_items?.reduce((acc, item) => {
    const category = item.category || '其他费用';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(item);
    return acc;
  }, {} as Record<string, CostBudgetItem[]>) || {};

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </MainLayout>
    );
  }

  if (!budget) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center h-96">
          <AlertCircle className="h-16 w-16 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold">费用预算不存在</h3>
          <Button className="mt-4" onClick={() => router.back()}>
            返回
          </Button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto py-6 space-y-6">
        {/* 头部 */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold">费用预算</h1>
            <p className="text-muted-foreground mt-1">
              {budget.reference_type} - Version {budget.version}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleAIAnalyze}
              disabled={analyzing}
              variant="outline"
            >
              {analyzing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  AI分析中...
                </>
              ) : (
                <>
                  <Bot className="mr-2 h-4 w-4" />
                  AI智能分析
                </>
              )}
            </Button>
            <Button variant="outline">
              <Plus className="mr-2 h-4 w-4" />
              添加费用项
            </Button>
          </div>
        </div>

        {/* 基本信息卡片 */}
        <Card>
          <CardHeader>
            <CardTitle>基本信息</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <div className="text-sm text-muted-foreground">贸易条款</div>
                <div className="font-medium">{budget.incoterm || '-'}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">装运港</div>
                <div className="font-medium">{budget.port_of_loading || '-'}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">目的港</div>
                <div className="font-medium">{budget.port_of_discharge || '-'}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">运输方式</div>
                <div className="font-medium">{budget.shipping_method || '-'}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">集装箱类型</div>
                <div className="font-medium">{budget.container_type || '-'}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">总重量</div>
                <div className="font-medium">{budget.total_weight ? `${budget.total_weight} kg` : '-'}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">总体积</div>
                <div className="font-medium">{budget.total_volume ? `${budget.total_volume} m³` : '-'}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">货值</div>
                <div className="font-medium">{budget.currency} {budget.total_value?.toLocaleString() || '-'}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 费用汇总 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">总费用（人民币）</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">¥ {budget.total_cost_cny?.toLocaleString() || '0'}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">总费用（{budget.currency}）</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{budget.currency} {budget.total_cost?.toLocaleString() || '0'}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">费用项数</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{budget.cost_budget_items?.length || 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* AI分析结果 */}
        {budget.ai_analysis_result && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bot className="h-5 w-5" />
                AI分析建议
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {budget.ai_analysis_result.recommendations?.map((rec: string, index: number) => (
                  <div key={index} className="flex items-start gap-2">
                    <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                    <p className="text-sm">{rec}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 费用明细 */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>费用明细</CardTitle>
                <CardDescription>按类别分组的费用项</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleInquire('EMAIL')}
                  disabled={selectedItems.length === 0}
                >
                  <Mail className="mr-2 h-4 w-4" />
                  邮件询价
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleInquire('WECHAT')}
                  disabled={selectedItems.length === 0}
                >
                  <MessageSquare className="mr-2 h-4 w-4" />
                  微信询价
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue={Object.keys(groupedItems)[0] || 'all'}>
              <TabsList className="w-full flex-wrap h-auto">
                {Object.keys(groupedItems).map(category => {
                  const Icon = getCategoryIcon(category);
                  return (
                    <TabsTrigger key={category} value={category} className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      {category}
                      <Badge variant="secondary" className="ml-1">
                        {groupedItems[category].length}
                      </Badge>
                    </TabsTrigger>
                  );
                })}
              </TabsList>

              {Object.entries(groupedItems).map(([category, items]) => (
                <TabsContent key={category} value={category}>
                  <div className="space-y-4">
                    {items.map(item => {
                      const sourceBadge = getSourceBadge(item.source);
                      const statusBadge = getStatusBadge(item.status);
                      
                      return (
                        <Card key={item.id}>
                          <CardContent className="pt-6">
                            <div className="flex items-start justify-between">
                              <div className="flex items-start gap-3">
                                <input
                                  type="checkbox"
                                  className="mt-1"
                                  checked={selectedItems.includes(item.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedItems([...selectedItems, item.id]);
                                    } else {
                                      setSelectedItems(selectedItems.filter(id => id !== item.id));
                                    }
                                  }}
                                />
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <h4 className="font-semibold">{item.item_name}</h4>
                                    <Badge variant={sourceBadge.variant as any}>{sourceBadge.label}</Badge>
                                    <Badge variant={statusBadge.variant as any}>{statusBadge.label}</Badge>
                                    {item.confidence_score && (
                                      <Badge variant="outline">
                                        置信度 {(item.confidence_score * 100).toFixed(0)}%
                                      </Badge>
                                    )}
                                  </div>
                                  {item.item_code && (
                                    <p className="text-sm text-muted-foreground mb-2">代码: {item.item_code}</p>
                                  )}
                                  {item.notes && (
                                    <p className="text-sm text-muted-foreground">{item.notes}</p>
                                  )}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-xl font-bold">
                                  {item.currency} {item.amount?.toLocaleString()}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  ¥ {item.amount_cny?.toLocaleString()}
                                </div>
                                {item.unit_price && (
                                  <div className="text-xs text-muted-foreground mt-1">
                                    {item.unit_price} {item.currency}/{item.unit}
                                  </div>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
