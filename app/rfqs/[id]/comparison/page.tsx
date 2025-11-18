'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  Star,
  TrendingDown,
  TrendingUp,
  Clock,
  DollarSign,
  Truck,
  CreditCard,
  Package,
  Sparkles,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { RFQRecord, RFQSupplierRecordWithDetails, SupplierQuotation } from '@/lib/types/rfq';

export default function RFQComparisonPage() {
  const params = useParams();
  const router = useRouter();
  const [rfq, setRfq] = useState<RFQRecord | null>(null);
  const [supplierRecords, setSupplierRecords] = useState<RFQSupplierRecordWithDetails[]>([]);
  const [selectedRfq, setSelectedRfq] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [preferredSuppliers, setPreferredSuppliers] = useState<Set<string>>(new Set());
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [generatingPO, setGeneratingPO] = useState(false);
  const [selectedPlanType, setSelectedPlanType] = useState<'mixed' | 'single' | null>(null);
  const [selectedSingleSupplier, setSelectedSingleSupplier] = useState<string | null>(null);
  
  // Dialog 状态管理
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ open: false, title: '', message: '', onConfirm: () => {} });
  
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
        
        // Filter suppliers with quotations
        const recordsWithQuotations = (data.rfq_supplier_records || []).filter(
          (record: RFQSupplierRecordWithDetails) => record.quotation && record.reply_status === 'Replied'
        );
        
        // 只允许多家供应商报价的情况访问比价页面
        if (recordsWithQuotations.length <= 1) {
          console.log('⚠️ 只有1家或更少供应商报价，跳转回RFQ详情页');
          router.push(`/rfqs/${params?.id}`);
          return;
        }
        
        setSupplierRecords(recordsWithQuotations);
        
        // 检查是否有已保存的AI分析结果
        if (data.ai_analysis) {
          console.log('✅ 发现已保存的AI分析结果，自动加载');
          setAiAnalysis(data.ai_analysis);
          setShowAnalysis(true);
        }
      } else {
        router.push('/rfqs');
      }
    } catch (error) {
      console.error('Error loading comparison data:', error);
      router.push('/rfqs');
    } finally {
      setLoading(false);
    }
  };

  const togglePreferred = (supplierId: string) => {
    setPreferredSuppliers(prev => {
      const newSet = new Set(prev);
      if (newSet.has(supplierId)) {
        newSet.delete(supplierId);
      } else {
        newSet.add(supplierId);
      }
      return newSet;
    });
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

  const formatCurrency = (amount: number | undefined, currency: string = 'USD') => {
    if (amount === undefined) return '-';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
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

  const handleCreateProcurementPlan = async () => {
    // 费用预算功能已删除，仅显示提示
    setResultDialog({
      open: true,
      type: 'info',
      title: '功能提示',
      message: '比价功能已移除。\n\n请使用以下功能：\n- AI智能分析：获取采购建议\n- 生成采购订单：直接创建采购订单',
      details: ''
    });
  };

  const doExecuteGeneration = async (planType: 'mixed' | 'single', singleSupplierId: string | null) => {
    // 费用预算功能已删除，仅显示提示信息
    setResultDialog({
      open: true,
      type: 'info',
      title: '功能提示',
      message: '比价功能已移除。请直接使用"生成采购订单"功能。',
      details: ''
    });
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
          <Button onClick={() => router.push(`/rfqs/${params?.id}`)}>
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
                onClick={() => router.push(`/rfqs/${params?.id}`)}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                返回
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
                        <div className="flex justify-between items-center">
                          <span className="font-semibold">
                            {record.suppliers?.name || '未知供应商'}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => togglePreferred(record.supplier_id)}
                            className={preferredSuppliers.has(record.supplier_id) 
                              ? 'text-yellow-500 hover:text-yellow-600' 
                              : 'text-slate-400 hover:text-primary'}
                          >
                            <Star
                              className="h-4 w-4 mr-1"
                              fill={preferredSuppliers.has(record.supplier_id) ? 'currentColor' : 'none'}
                            />
                            <span className="text-sm font-medium">
                              {preferredSuppliers.has(record.supplier_id) ? '优选' : '标记'}
                            </span>
                          </Button>
                        </div>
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
                          {quotation?.shipping_terms || quotation?.incoterm || '-'}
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

                  {/* Item Rows */}
                  {rfq.items.map((rfqItem, index) => (
                    <TableRow key={index} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <TableCell className="font-medium">
                        <div className="flex flex-col">
                          <span>产品 {index + 1}: {rfqItem.product_name}</span>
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
              
              {/* 方案选择区域 */}
              <div className="border-t pt-6">
                <h3 className="font-semibold text-lg mb-4">选择采购方案</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* 组合采购方案 */}
                  <div 
                    onClick={() => {
                      setSelectedPlanType('mixed');
                      setSelectedSingleSupplier(null);
                    }}
                    className={`cursor-pointer border-2 rounded-lg p-4 transition-all ${
                      selectedPlanType === 'mixed'
                        ? 'border-primary bg-primary/5'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          selectedPlanType === 'mixed'
                            ? 'border-primary bg-primary'
                            : 'border-slate-300'
                        }`}>
                          {selectedPlanType === 'mixed' && (
                            <div className="w-2 h-2 rounded-full bg-white"></div>
                          )}
                        </div>
                        <h4 className="font-medium">组合采购方案（推荐）</h4>
                      </div>
                      <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                        最优成本
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
                      按AI推荐，从不同供应商采购各自最优价格的产品。需要先进行AI分析。
                    </p>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">供应商数量：</span>
                        <span className="font-medium">
                          {new Set(aiAnalysis.item_recommendations?.map((item: any) => item.best_supplier_id)).size} 个
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">总成本：</span>
                        <span className="font-bold text-green-600">
                          {formatCurrency(aiAnalysis.cost_analysis?.recommended_plan_total, rfq?.currency)}
                        </span>
                      </div>
                      {aiAnalysis.cost_analysis?.savings > 0 && (
                        <div className="flex justify-between text-green-600">
                          <span>节省：</span>
                          <span className="font-medium">
                            {formatCurrency(aiAnalysis.cost_analysis.savings, rfq?.currency)} ({aiAnalysis.cost_analysis.savings_percentage?.toFixed(2)}%)
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 单一供应商方案 */}
                  <div 
                    onClick={() => setSelectedPlanType('single')}
                    className={`cursor-pointer border-2 rounded-lg p-4 transition-all ${
                      selectedPlanType === 'single'
                        ? 'border-primary bg-primary/5'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          selectedPlanType === 'single'
                            ? 'border-primary bg-primary'
                            : 'border-slate-300'
                        }`}>
                          {selectedPlanType === 'single' && (
                            <div className="w-2 h-2 rounded-full bg-white"></div>
                          )}
                        </div>
                        <h4 className="font-medium">单一供应商方案</h4>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
                      从单个供应商采购全部产品，简化管理流程。无需AI分析，适用于单一供应商报价的情况。
                    </p>
                    
                    {selectedPlanType === 'single' && (
                      <div className="space-y-2 mt-3">
                        <Label className="text-xs">选择供应商：</Label>
                        {supplierRecords.map((record) => {
                          const quotation = record.quotation;
                          return (
                            <div
                              key={record.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedSingleSupplier(record.supplier_id);
                              }}
                              className={`flex items-center justify-between p-2 rounded border cursor-pointer ${
                                selectedSingleSupplier === record.supplier_id
                                  ? 'border-primary bg-primary/10'
                                  : 'border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <div className={`w-3 h-3 rounded-full border ${
                                  selectedSingleSupplier === record.supplier_id
                                    ? 'border-primary bg-primary'
                                    : 'border-slate-300'
                                }`}></div>
                                <span className="text-sm font-medium">{record.suppliers?.name}</span>
                              </div>
                              <span className="text-sm font-semibold">
                                {formatCurrency(quotation?.total_price, quotation?.currency)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    
                    {!selectedPlanType || selectedPlanType !== 'single' ? (
                      <div className="text-xs text-slate-500 mt-2">
                        点击选择此方案后可选择具体供应商
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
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
          
          {/* 完成比价按钮：单个供应商时也可完成，不强制要求AI分析 */}
          <Button
            size="lg"
            onClick={handleCreateProcurementPlan}
            disabled={generatingPO || supplierRecords.length === 0}
            className="bg-primary hover:bg-primary/90"
          >
            {generatingPO ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                生成中...
              </>
            ) : (
              <>
                <DollarSign className="h-4 w-4 mr-2" />
                完成比价
              </>
            )}
          </Button>
        </div>


      </div>

      {/* 确认对话框 */}
      <Dialog open={confirmDialog.open} onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{confirmDialog.title}</DialogTitle>
          </DialogHeader>
          <DialogDescription className="whitespace-pre-wrap text-sm leading-relaxed py-4">
            {confirmDialog.message}
          </DialogDescription>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setConfirmDialog({ ...confirmDialog, open: false })}
            >
              取消
            </Button>
            <Button onClick={confirmDialog.onConfirm}>
              确认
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
