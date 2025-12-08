'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ArrowLeft,
  TrendingDown,
  Clock,
  DollarSign,
  Truck,
  CreditCard,
  Package,
  Sparkles,
  AlertCircle,
  CheckCircle,
  FileText,
  Users,
  User,
} from 'lucide-react';
import { RFQRecord, RFQSupplierRecordWithDetails, SupplierQuotation } from '@/lib/types/rfq';

export default function RFQComparisonPage() {
  const params = useParams();
  const router = useRouter();
  const [rfq, setRfq] = useState<RFQRecord | null>(null);
  const [supplierRecords, setSupplierRecords] = useState<RFQSupplierRecordWithDetails[]>([]);
  const [selectedRfq, setSelectedRfq] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  
  // 采购计划相关状态
  const [showPlanDialog, setShowPlanDialog] = useState(false);
  const [planType, setPlanType] = useState<'single' | 'mixed'>('mixed');
  const [generatingPlan, setGeneratingPlan] = useState(false);
  
  const [resultDialog, setResultDialog] = useState<{
    open: boolean;
    type: 'success' | 'error' | 'info';
    title: string;
    message: string;
    details?: string;
  }>({ 
    open: false, 
    type: 'info', 
    title: '', 
    message: '' 
  });
  

  useEffect(() => {
    if (params?.id) {
      loadComparisonData();
    }
  }, [params?.id]);

  const loadComparisonData = async () => {
    try {
      const res = await fetch(`/api/rfqs/${params?.id}`);
      if (res.ok) {
        const data = await res.json();
        setRfq(data);
        setSelectedRfq(data.rfq_number);
        
        // 从新的 quotations API 获取报价数据
        const quotationsRes = await fetch(`/api/rfqs/${params?.id}/quotations`);
        if (!quotationsRes.ok) {
          console.error('Failed to load quotations');
          // 如果RFQ属于项目，返回项目页面
          if (data?.project_id) {
            router.push(`/projects/${data.project_id}?tab=rfqs`);
          } else {
            router.push(`/rfqs/${params?.id}`);
          }
          return;
        }
        
        const quotationsData = await quotationsRes.json();
        const suppliersWithQuotations = quotationsData.suppliers || [];
        
        console.log('📊 获取到的报价数据:', suppliersWithQuotations);
        
        // 只允许多家供应商报价的情况访问比价页面
        if (suppliersWithQuotations.length <= 1) {
          console.log('⚠️ 只有1家或更少供应商报价，跳转回RFQ详情页');
          // 如果RFQ属于项目，返回项目页面
          if (data?.project_id) {
            router.push(`/projects/${data.project_id}?tab=rfqs`);
          } else {
            router.push(`/rfqs/${params?.id}`);
          }
          return;
        }
        
        // 转换数据格式以匹配原有的 RFQSupplierRecordWithDetails 类型
        const recordsWithQuotations = suppliersWithQuotations.map((s: any) => ({
          id: s.supplier.id,
          rfq_id: params?.id,
          supplier_id: s.supplier.id,
          reply_status: 'replied',
          suppliers: s.supplier,
          quotation: s.quotation
        }));
        
        console.log('✅ 转换后的报价记录:', recordsWithQuotations);
        console.log('📦 第一个报价的明细:', recordsWithQuotations[0]?.quotation?.items);
        
        setSupplierRecords(recordsWithQuotations);
        
        // 检查是否有已保存的AI分析结果
        // 临时禁用缓存加载，强制重新分析以获取增强后的数据
        // if (data.ai_analysis) {
        //   console.log('✅ 发现已保存的AI分析结果，自动加载');
        //   setAiAnalysis(data.ai_analysis);
        //   setShowAnalysis(true);
        // }
        console.log('⚠️ 已禁用AI分析缓存加载，请重新点击"AI智能分析"按钮');
      } else {
        router.push('/rfqs');
      }
    } catch (error) {
      console.error('Error loading comparison data:', error);
      // 如果RFQ属于项目，返回项目页面
      if (rfq?.project_id) {
        router.push(`/projects/${rfq.project_id}?tab=rfqs`);
      } else {
        router.push('/rfqs');
      }
    } finally {
      setLoading(false);
    }
  };


  const getBestValue = (field: keyof SupplierQuotation, type: 'min' | 'max' = 'min') => {
    const values = supplierRecords
      .map(record => {
        const quotation = record.quotation as SupplierQuotation;
        const value = quotation?.[field];
        return typeof value === 'number' ? value : null;
      })
      .filter(v => v !== null) as number[];

    if (values.length === 0) return null;
    return type === 'min' ? Math.min(...values) : Math.max(...values);
  };

  const isBestValue = (value: any, field: keyof SupplierQuotation, type: 'min' | 'max' = 'min') => {
    const bestValue = getBestValue(field, type);
    return bestValue !== null && value === bestValue;
  };

  const formatCurrency = (amount: number | undefined, currency: string = 'CNY') => {
    if (amount === undefined) return '-';
    
    // 货币代码映射
    const currencyMap: { [key: string]: string } = {
      'CNY': 'CNY',
      'RMB': 'CNY',
      '人民币': 'CNY',
      'USD': 'USD',
      '美元': 'USD',
      'EUR': 'EUR',
      '欧元': 'EUR',
    };
    
    const normalizedCurrency = currencyMap[currency?.toUpperCase()] || currency || 'CNY';
    
    // 使用中文环境格式化人民币
    const locale = normalizedCurrency === 'CNY' ? 'zh-CN' : 'en-US';
    
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: normalizedCurrency,
    }).format(amount);
  };

  const handleAnalyzeWithAI = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch(`/api/rfqs/${params?.id}/analyze-quotations`, {
        method: 'POST',
      });

      if (res.ok) {
        const data = await res.json();
        setAiAnalysis(data.analysis);
        setShowAnalysis(true);
      } else {
        const error = await res.json();
        const errorMsg = error.details 
          ? `${error.error}\n详细信息: ${error.details}`
          : error.error;
        setResultDialog({
          open: true,
          type: 'error',
          title: 'AI分析失败',
          message: errorMsg,
        });
        console.error('AI Analysis Error:', error);
      }
    } catch (error) {
      console.error('Error analyzing quotations:', error);
      setResultDialog({
        open: true,
        type: 'error',
        title: 'AI分析失败',
        message: '请稍后重试',
      });
    } finally {
      setAnalyzing(false);
    }
  };


  // 打开采购计划对话框
  const handleOpenPlanDialog = () => {
    // AI 分析完成后，默认选择混合方案（AI 推荐）
    setPlanType('mixed');
    setShowPlanDialog(true);
  };

  // 生成采购计划
  const handleGeneratePlan = async () => {
    setGeneratingPlan(true);
    try {
      let requestBody: any;

      // 验证 AI 分析数据
      if (!aiAnalysis?.item_recommendations) {
        setResultDialog({
          open: true,
          type: 'error',
          title: '无法生成订单',
          message: '请先进行 AI 智能分析',
        });
        setGeneratingPlan(false);
        return;
      }

      if (planType === 'single') {
        // 单一供应商方案：选择总价最低的供应商
        const lowestPriceRecord = supplierRecords.reduce((prev, current) => {
          const prevPrice = (prev.quotation as SupplierQuotation)?.total_price || Infinity;
          const currentPrice = (current.quotation as SupplierQuotation)?.total_price || Infinity;
          return currentPrice < prevPrice ? current : prev;
        });

        requestBody = {
          planType: 'single',
          singleSupplierId: lowestPriceRecord.supplier_id,
          aiAnalysis: aiAnalysis, // ✅ 单一供应商方案也需要传递 AI 数据
        };
      } else {
        // 混合方案：使用 AI 推荐
        requestBody = {
          planType: 'mixed',
          aiAnalysis: aiAnalysis,
        };
      }

      // 调用 API 生成采购订单 (Draft)
      const res = await fetch(`/api/rfqs/${params?.id}/generate-purchase-orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (res.ok) {
        const data = await res.json();
        setShowPlanDialog(false);
        
        // 计算总金额
        const totalAmount = data.orders.reduce((sum: number, order: any) => sum + order.grand_total, 0);
        
        setResultDialog({
          open: true,
          type: 'success',
          title: '采购订单已生成',
          message: `✅ 已生成 ${data.orders.length} 个采购订单草稿（Draft状态）`,
          details: data.orders.map((order: any, index: number) => 
            `${index + 1}. ${order.po_number} - ${order.supplier_name}\n` +
            `   产品数: ${order.items_count}, 金额: ${order.grand_total.toFixed(2)} CNY`
          ).join('\n\n') + `\n\n总金额: ${totalAmount.toFixed(2)} CNY\n\n订单状态: Draft (草稿)\n您可以在采购订单页面查看和编辑`,
        });
      } else if (res.status === 409) {
        // 处理重复生成的情况
        const error = await res.json();
        console.log('⚠️ 采购订单已存在:', error.existing_orders);
        setShowPlanDialog(false);
        
        const ordersList = error.existing_orders?.map((order: any, index: number) => 
          `${index + 1}. ${order.po_number} - ${order.supplier_name}\n   创建时间: ${new Date(order.created_at).toLocaleString('zh-CN')}`
        ).join('\n\n') || '';
        
        setResultDialog({
          open: true,
          type: 'info',
          title: '采购订单已存在',
          message: error.message || '该询价单已生成采购订单',
          details: `已有的采购订单：\n\n${ordersList}\n\n如需重新生成，请先删除已有的采购订单。`,
        });
      } else {
        const error = await res.json();
        console.error('❌ 生成采购订单失败:', error);
        setResultDialog({
          open: true,
          type: 'error',
          title: '生成失败',
          message: error.error || '生成采购订单失败',
          details: error.details || JSON.stringify(error),
        });
      }
    } catch (error) {
      console.error('Error generating plan:', error);
      setResultDialog({
        open: true,
        type: 'error',
        title: '生成失败',
        message: '请稍后重试',
      });
    } finally {
      setGeneratingPlan(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </MainLayout>
    );
  }

  if (!rfq || supplierRecords.length === 0) {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <Package className="h-16 w-16 mx-auto text-slate-300 mb-4" />
          <h2 className="text-2xl font-bold mb-2">No Quotations Yet</h2>
          <p className="text-lg text-slate-500 mb-6">
            No suppliers have submitted quotations for this RFQ.
          </p>
          <Button onClick={() => {
            // 如果RFQ属于项目，返回项目页面
            if (rfq?.project_id) {
              router.push(`/projects/${rfq.project_id}?tab=rfqs`);
            } else {
              router.push(`/rfqs/${params?.id}`);
            }
          }}>
            Back to RFQ Details
          </Button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  // 如果RFQ属于项目，返回项目页面
                  if (rfq?.project_id) {
                    router.push(`/projects/${rfq.project_id}?tab=rfqs`);
                  } else {
                    router.push(`/rfqs/${params?.id}`);
                  }
                }}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                {rfq?.project_id ? '返回项目' : '返回RFQ'}
              </Button>
              <div>
                <h1 className="text-3xl lg:text-4xl font-black tracking-tight">
                  供应商报价比较分析
                </h1>
              </div>
            </div>
            <p className="text-slate-500 dark:text-slate-400">
              比较多家供应商报价并生成采购订单 - {rfq.rfq_number}
            </p>
          </div>

          <div className="flex w-full sm:w-auto">
            <div className="flex flex-col w-full sm:min-w-72">
              <label className="text-sm font-medium mb-2">选择RFQ</label>
              <Select value={selectedRfq} onValueChange={setSelectedRfq}>
                <SelectTrigger>
                  <SelectValue placeholder="请选择RFQ" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={rfq.rfq_number}>{rfq.rfq_number}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Comparison Table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 dark:bg-slate-800/50">
                    <TableHead className="w-1/4 font-semibold">指标</TableHead>
                    {supplierRecords.map((record) => (
                      <TableHead key={record.id} className="w-1/4">
                        <span className="font-semibold">
                          {record.suppliers?.name || '未知供应商'}
                        </span>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* Total Price Row */}
                  <TableRow className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-slate-400" />
                        总价
                      </div>
                    </TableCell>
                    {supplierRecords.map((record) => {
                      const quotation = record.quotation as SupplierQuotation;
                      const isBest = isBestValue(quotation?.total_price, 'total_price', 'min');
                      return (
                        <TableCell
                          key={record.id}
                          className={isBest ? 'bg-green-50 dark:bg-green-900/20 font-bold' : ''}
                        >
                          {formatCurrency(quotation?.total_price, quotation?.currency)}
                          {isBest && (
                            <TrendingDown className="inline-block ml-2 h-4 w-4 text-green-600" />
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>

                  {/* Lead Time Row */}
                  <TableRow className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-slate-400" />
                        交货时间
                      </div>
                    </TableCell>
                    {supplierRecords.map((record) => {
                      const quotation = record.quotation as SupplierQuotation;
                      const isBest = isBestValue(quotation?.lead_time_days, 'lead_time_days', 'min');
                      return (
                        <TableCell
                          key={record.id}
                          className={isBest ? 'bg-green-50 dark:bg-green-900/20 font-bold' : ''}
                        >
                          {quotation?.lead_time_days ? `${quotation.lead_time_days} 天` : '-'}
                          {isBest && quotation?.lead_time_days && (
                            <TrendingDown className="inline-block ml-2 h-4 w-4 text-green-600" />
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>

                  {/* Payment Terms Row */}
                  <TableRow className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4 text-slate-400" />
                        付款条款
                      </div>
                    </TableCell>
                    {supplierRecords.map((record) => {
                      const quotation = record.quotation as SupplierQuotation;
                      return (
                        <TableCell key={record.id}>
                          {quotation?.payment_terms || '-'}
                        </TableCell>
                      );
                    })}
                  </TableRow>

                  {/* Shipping Terms Row */}
                  <TableRow className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Truck className="h-4 w-4 text-slate-400" />
                        运输条款
                      </div>
                    </TableCell>
                    {supplierRecords.map((record) => {
                      const quotation = record.quotation as SupplierQuotation;
                      return (
                        <TableCell key={record.id}>
                          {quotation?.delivery_terms || quotation?.incoterm || '-'}
                        </TableCell>
                      );
                    })}
                  </TableRow>

                  {/* Section Header - Item Breakdown */}
                  <TableRow>
                    <TableCell
                      colSpan={supplierRecords.length + 1}
                      className="bg-slate-50 dark:bg-slate-800/50 font-semibold text-xs uppercase tracking-wider"
                    >
                      产品明细
                    </TableCell>
                  </TableRow>

                  {/* Item Rows - 优先使用 rfq_items 表数据 */}
                  {((rfq as any).rfq_items && (rfq as any).rfq_items.length > 0 
                    ? (rfq as any).rfq_items 
                    : rfq.items || []
                  ).map((rfqItem: any, index: number) => (
                    <TableRow key={rfqItem.id || index} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <TableCell className="font-medium">
                        <div className="flex flex-col gap-1">
                          <span>产品 {index + 1}: {rfqItem.product_name}</span>
                          {(rfqItem.sku || rfqItem.part_number) && (
                            <span className="text-xs text-slate-500 font-mono">
                              {rfqItem.sku && `SKU: ${rfqItem.sku}`}
                              {rfqItem.sku && rfqItem.part_number && ' | '}
                              {rfqItem.part_number && `P/N: ${rfqItem.part_number}`}
                            </span>
                          )}
                          <span className="text-xs text-slate-500">
                            需求数量: {rfqItem.quantity} {rfqItem.unit}
                          </span>
                        </div>
                      </TableCell>
                      {supplierRecords.map((record) => {
                        const quotation = record.quotation as SupplierQuotation;
                        const quotedItem = quotation?.items?.find(
                          item => item.product_name === rfqItem.product_name
                        );
                        
                        // Check if this is the best unit price for this item
                        const allUnitPrices = supplierRecords
                          .map(r => {
                            const q = r.quotation as SupplierQuotation;
                            const item = q?.items?.find(i => i.product_name === rfqItem.product_name);
                            return item?.unit_price;
                          })
                          .filter(p => p !== undefined) as number[];
                        
                        const isBestPrice = quotedItem && 
                          allUnitPrices.length > 0 && 
                          quotedItem.unit_price === Math.min(...allUnitPrices);

                        return (
                          <TableCell 
                            key={record.id}
                            className={isBestPrice ? 'bg-green-50 dark:bg-green-900/20' : ''}
                          >
                            {quotedItem ? (
                              <div className="text-sm">
                                <div className={isBestPrice ? 'font-bold' : ''}>
                                  单价: {formatCurrency(quotedItem.unit_price, quotation.currency)}
                                  {isBestPrice && (
                                    <TrendingDown className="inline-block ml-1 h-3 w-3 text-green-600" />
                                  )}
                                </div>
                                <div className="text-slate-500">
                                  数量: {quotedItem.quantity} {quotedItem.unit}
                                </div>
                                {quotedItem.notes && (
                                  <div className="text-xs text-slate-400 mt-1">{quotedItem.notes}</div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">未报价</span>
                            )}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* AI Analysis Section */}
        {showAnalysis && aiAnalysis && (
          <Card className="border-primary/50">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Sparkles className="h-5 w-5" />
                  AI 智能采购建议
                </CardTitle>
                {aiAnalysis.analysis_metadata?.analyzed_at && (
                  <div className="text-xs text-slate-500">
                    分析时间: {new Date(aiAnalysis.analysis_metadata.analyzed_at).toLocaleString('zh-CN')}
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 总体推荐 */}
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                <h3 className="font-semibold text-lg mb-2">总体推荐</h3>
                <div className="space-y-2">
                  <p className="text-sm">
                    <span className="font-medium">推荐供应商：</span>
                    {aiAnalysis.overall_recommendation?.best_supplier_name}
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {aiAnalysis.overall_recommendation?.reason}
                  </p>
                </div>
              </div>

              {/* 产品级推荐 */}
              <div>
                <h3 className="font-semibold text-lg mb-3">产品级推荐</h3>
                <div className="space-y-3">
                  {aiAnalysis.item_recommendations?.map((item: any, index: number) => (
                    <div key={index} className="border rounded-lg p-4 bg-slate-50 dark:bg-slate-800/50">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h4 className="font-medium">{item.item_name}</h4>
                          <p className="text-sm text-green-600 dark:text-green-400 mt-1">
                            推荐供应商：{item.best_supplier_name} - {formatCurrency(item.unit_price, rfq?.currency)}
                          </p>
                        </div>
                        <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                          最优选择
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
                        {item.reason}
                      </p>
                      
                      {/* 备选方案 */}
                      {item.alternatives && item.alternatives.length > 0 && (
                        <div className="mt-2 pt-2 border-t">
                          <p className="text-xs font-medium text-slate-500 mb-1">备选方案：</p>
                          <div className="space-y-1">
                            {item.alternatives.map((alt: any, altIndex: number) => (
                              <p key={altIndex} className="text-xs text-slate-600 dark:text-slate-400">
                                • {alt.supplier_name}: {formatCurrency(alt.unit_price, rfq?.currency)} - {alt.note}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 成本分析 */}
              {aiAnalysis.cost_analysis && (
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                  <h3 className="font-semibold text-lg mb-3">成本分析</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-slate-500">推荐方案总价</p>
                      <p className="text-lg font-bold text-green-600">
                        {formatCurrency(aiAnalysis.cost_analysis.recommended_plan_total, rfq?.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">单一供应商最低价</p>
                      <p className="text-lg font-semibold">
                        {formatCurrency(aiAnalysis.cost_analysis.single_supplier_min_total, rfq?.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">节省金额</p>
                      <p className="text-lg font-bold text-green-600">
                        {formatCurrency(aiAnalysis.cost_analysis.savings, rfq?.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">节省比例</p>
                      <p className="text-lg font-bold text-green-600">
                        {aiAnalysis.cost_analysis.savings_percentage?.toFixed(2)}%
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* 风险评估 */}
              {aiAnalysis.risk_assessment && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
                  <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-yellow-600" />
                    风险评估
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
                    {aiAnalysis.risk_assessment.multi_supplier_complexity}
                  </p>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {aiAnalysis.risk_assessment.recommendation}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-end">
          {/* AI分析按钮：只在多供应商时显示 */}
          {supplierRecords.length > 1 && (
            <Button
              size="lg"
              variant="outline"
              onClick={handleAnalyzeWithAI}
              disabled={analyzing}
              className="border-primary text-primary hover:bg-primary/10"
            >
              {analyzing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
                  AI分析中...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  {aiAnalysis ? '重新分析' : 'AI 智能分析'}
                </>
              )}
            </Button>
          )}
          
          {/* 生成采购计划按钮：只在AI分析完成后显示 */}
          {aiAnalysis && (
            <Button
              size="lg"
              onClick={handleOpenPlanDialog}
              disabled={generatingPlan}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
            >
              <FileText className="h-4 w-4 mr-2" />
              生成采购订单
            </Button>
          )}
        </div>


      </div>

      {/* 采购计划选择对话框 */}
      <Dialog open={showPlanDialog} onOpenChange={setShowPlanDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-green-600" />
              生成采购计划
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              请选择采购计划类型：
            </p>
            
            {/* 单一供应商选项 */}
            <div
              className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                planType === 'single'
                  ? 'border-green-600 bg-green-50 dark:bg-green-900/20'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setPlanType('single')}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 ${planType === 'single' ? 'text-green-600' : 'text-gray-400'}`}>
                  <User className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold mb-1">单一供应商方案</h3>
                  <p className="text-sm text-muted-foreground">
                    忽略 AI 推荐，选择总价最低的单一供应商，管理简单
                  </p>
                  {(() => {
                    const lowestPriceRecord = supplierRecords.reduce((prev, current) => {
                      const prevPrice = (prev.quotation as SupplierQuotation)?.total_price || Infinity;
                      const currentPrice = (current.quotation as SupplierQuotation)?.total_price || Infinity;
                      return currentPrice < prevPrice ? current : prev;
                    });
                    const quotation = lowestPriceRecord.quotation as SupplierQuotation;
                    return (
                      <div className="mt-2 text-xs text-green-600">
                        将选择：{lowestPriceRecord.suppliers?.name} - {formatCurrency(quotation?.total_price, quotation?.currency)}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* 混合方案选项 */}
            <div
              className={`p-4 border-2 rounded-lg transition-all ${
                aiAnalysis?.item_recommendations
                  ? `cursor-pointer ${
                      planType === 'mixed'
                        ? 'border-green-600 bg-green-50 dark:bg-green-900/20'
                        : 'border-gray-200 hover:border-gray-300'
                    }`
                  : 'border-gray-200 opacity-50 cursor-not-allowed'
              }`}
              onClick={() => aiAnalysis?.item_recommendations && setPlanType('mixed')}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 ${planType === 'mixed' && aiAnalysis?.item_recommendations ? 'text-green-600' : 'text-gray-400'}`}>
                  <Users className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold mb-1 flex items-center gap-2">
                    混合采购方案（AI 推荐）
                    {aiAnalysis?.item_recommendations && (
                      <Badge variant="secondary" className="text-xs">
                        <Sparkles className="h-3 w-3 mr-1" />
                        智能推荐
                      </Badge>
                    )}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {aiAnalysis?.item_recommendations
                      ? '为每个产品选择最优供应商，最大化性价比'
                      : '需要先进行 AI 智能分析'}
                  </p>
                  {aiAnalysis?.cost_analysis && (
                    <div className="mt-2 text-xs space-y-1">
                      <div className="text-green-600">
                        预计总价：{formatCurrency(aiAnalysis.cost_analysis.recommended_plan_total, rfq?.currency || 'CNY')}
                      </div>
                      {aiAnalysis.cost_analysis.savings > 0 && (
                        <div className="text-orange-600">
                          节省：{formatCurrency(aiAnalysis.cost_analysis.savings, rfq?.currency || 'CNY')} 
                          ({aiAnalysis.cost_analysis.savings_percentage?.toFixed(1)}%)
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPlanDialog(false)}>
              取消
            </Button>
            <Button onClick={handleGeneratePlan} disabled={generatingPlan}>
              {generatingPlan ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  生成中...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  确认生成
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 结果对话框 */}
      <Dialog open={resultDialog.open} onOpenChange={(open) => setResultDialog({ ...resultDialog, open })}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
              {resultDialog.type === 'success' && (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100">
                  <svg className="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}
              {resultDialog.type === 'error' && (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100">
                  <svg className="h-5 w-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
              )}
              {resultDialog.type === 'info' && (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
                  <svg className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              )}
              <span>{resultDialog.title}</span>
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <div className="space-y-4 py-4">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {resultDialog.message}
              </p>
              {resultDialog.details && (
                <div className="rounded-md bg-muted p-4">
                  <p className="whitespace-pre-wrap text-xs leading-relaxed">
                    {resultDialog.details}
                  </p>
                </div>
              )}
            </div>
          </ScrollArea>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button 
              variant="default"
              onClick={() => setResultDialog({ ...resultDialog, open: false })}
            >
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
