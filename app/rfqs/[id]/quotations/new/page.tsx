'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Save, Upload, Sparkles, FileSpreadsheet } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { RFQRecord, QuotationItem } from '@/lib/types/rfq';

export default function NewQuotationPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  const rfqId = params?.id as string;
  const supplierId = searchParams?.get('supplier_id') || '';
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rfq, setRfq] = useState<RFQRecord | null>(null);
  const [supplierName, setSupplierName] = useState('');
  
  // Form data
  const [currency, setCurrency] = useState('CNY');
  const [leadTimeDays, setLeadTimeDays] = useState<number | ''>('');
  const [validityDays, setValidityDays] = useState<number | ''>('');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [shippingTerms, setShippingTerms] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<QuotationItem[]>([]);

  // 获取货币符号
  const getCurrencySymbol = (curr: string) => {
    const symbols: { [key: string]: string } = {
      'USD': '$',
      'CNY': '¥',
      'EUR': '€',
      'GBP': '£',
      'JPY': '¥',
      'HKD': 'HK$',
    }
    return symbols[curr] || curr
  }

  useEffect(() => {
    loadRFQData();
  }, [rfqId, supplierId]);

  const loadRFQData = async () => {
    try {
      const res = await fetch(`/api/rfqs/${rfqId}`);
      if (!res.ok) throw new Error('Failed to load RFQ');
      
      const data: any = await res.json();
      setRfq(data);
      
      // Find supplier info
      const supplierRecord = data.rfq_suppliers?.find(
        (r: any) => r.supplier_id === supplierId
      );
      setSupplierName(supplierRecord?.suppliers?.name || '未知供应商');
      
      // 检查该供应商是否已有报价（从 rfq_quotations API 获取）
      try {
        const quotationsRes = await fetch(`/api/rfqs/${rfqId}/quotations`);
        if (quotationsRes.ok) {
          const quotationsData = await quotationsRes.json();
          const supplierQuotation = quotationsData.suppliers?.find(
            (s: any) => s.supplier?.id === supplierId
          );
          
          const existingQuotation = supplierQuotation?.quotation;
          
          if (existingQuotation && existingQuotation.items && existingQuotation.items.length > 0) {
            // 加载已有报价数据
            setCurrency(existingQuotation.currency || 'CNY');
            setLeadTimeDays(existingQuotation.lead_time_days || '');
            setValidityDays(existingQuotation.validity_days ? 
              Math.ceil((new Date(existingQuotation.valid_until).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 
              ''
            );
            setPaymentTerms(existingQuotation.payment_terms || '');
            setShippingTerms(existingQuotation.delivery_terms || '');
            setNotes(existingQuotation.notes || '');
            
            // 加载报价明细（从 RFQ 明细中获取 SKU 和 Part Number）
            const rfqItems = data.rfq_items || [];
            const existingItems: QuotationItem[] = existingQuotation.items.map((item: any) => {
              // 通过产品名称匹配 RFQ 明细，获取 SKU 和 Part Number
              const matchedRfqItem = rfqItems.find((rfqItem: any) => 
                rfqItem.product_name === item.product_name
              );
              
              return {
                product_name: item.product_name || '',
                sku: matchedRfqItem?.sku || '',
                part_number: matchedRfqItem?.part_number || '',
                quantity: item.quantity || 0,
                unit: item.unit || '',
                unit_price: item.unit_price || 0,
                total_price: item.total_price || 0,
                lead_time_days: item.lead_time_days,
                notes: item.notes || '',
              };
            });
            setItems(existingItems);
            console.log('✅ 已加载现有报价数据:', existingItems);
          } else {
            // 没有报价，从 RFQ 初始化
            initializeItemsFromRFQ(data);
          }
        } else {
          // API 调用失败，从 RFQ 初始化
          initializeItemsFromRFQ(data);
        }
      } catch (quotError) {
        console.error('Error loading quotations:', quotError);
        // 出错时从 RFQ 初始化
        initializeItemsFromRFQ(data);
      }
    } catch (error) {
      console.error('Error loading RFQ:', error);
      toast({
        title: '加载失败',
        description: '无法加载RFQ数据',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const initializeItemsFromRFQ = (data: any) => {
    // 优先使用 rfq_items 表数据（包含完整的 SKU 和 Part Number）
    const sourceItems = (data.rfq_items && data.rfq_items.length > 0) 
      ? data.rfq_items 
      : (data.items || []);
    
    const initialItems: QuotationItem[] = sourceItems.map((item: any) => ({
      product_name: item.product_name || '',
      sku: item.sku || '',
      part_number: item.part_number || '',
      quantity: item.quantity || 0,
      unit: item.unit || '',
      unit_price: 0,
      total_price: 0,
      notes: '',
    }));
    setItems(initialItems);
  };

  const handleItemChange = (index: number, field: keyof QuotationItem, value: any) => {
    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      [field]: value,
    };
    
    // Recalculate total_price
    if (field === 'unit_price' || field === 'quantity') {
      newItems[index].total_price = newItems[index].unit_price * newItems[index].quantity;
    }
    
    setItems(newItems);
  };

  const totalPrice = items.reduce((sum, item) => sum + item.total_price, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const quotation = {
        total_price: totalPrice,
        currency,
        lead_time_days: leadTimeDays || undefined,
        validity_days: validityDays || undefined,
        payment_terms: paymentTerms,
        shipping_terms: shippingTerms,
        items,
        notes,
      };
      
      const res = await fetch(`/api/rfqs/${rfqId}/quotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supplier_id: supplierId,
          quotation,
        }),
      });
      
      if (!res.ok) throw new Error('Failed to save quotation');
      
      toast({
        title: '保存成功',
        description: '报价已成功保存',
      });
      
      router.push(`/rfqs/${rfqId}`);
    } catch (error) {
      console.error('Error saving quotation:', error);
      toast({
        title: '保存失败',
        description: '无法保存报价',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExcelImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx,.xls,.csv';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      
      const formData = new FormData();
      formData.append('file', file);
      formData.append('rfq_id', rfqId);
      formData.append('supplier_id', supplierId);
      
      try {
        const res = await fetch(`/api/rfqs/${rfqId}/quotations/import`, {
          method: 'POST',
          body: formData,
        });
        
        if (!res.ok) throw new Error('Import failed');
        
        const data = await res.json();
        if (data.items) {
          setItems(data.items);
          setCurrency(data.currency || 'USD');
          setLeadTimeDays(data.lead_time_days || '');
          setPaymentTerms(data.payment_terms || '');
          setShippingTerms(data.shipping_terms || '');
          setNotes(data.notes || '');
        }
        
        toast({
          title: '导入成功',
          description: `已导入 ${data.items?.length || 0} 个产品报价`,
        });
      } catch (error) {
        console.error('Excel import error:', error);
        toast({
          title: '导入失败',
          description: '无法解析Excel文件',
          variant: 'destructive',
        });
      }
    };
    input.click();
  };

  const handleAIExtract = () => {
    router.push(`/rfqs/${rfqId}/quotations/ai-extract?supplier_id=${supplierId}`);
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

  return (
    <MainLayout>
      <div className="container mx-auto py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push(`/rfqs/${rfqId}`)}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              返回RFQ
            </Button>
            <h1 className="text-3xl font-bold mt-2">录入供应商报价</h1>
            <p className="text-slate-500 mt-1">
              供应商：{supplierName} | RFQ编号：{rfq?.rfq_number}
            </p>
          </div>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleExcelImport}
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Excel导入
            </Button>
            <Button
              variant="outline"
              onClick={handleAIExtract}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              AI智能提取
            </Button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* General Info */}
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="currency">货币 *</Label>
                  <Select value={currency} onValueChange={setCurrency} required>
                    <SelectTrigger id="currency">
                      <SelectValue placeholder="选择货币" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CNY">CNY - 人民币</SelectItem>
                      <SelectItem value="USD">USD - 美元</SelectItem>
                      <SelectItem value="EUR">EUR - 欧元</SelectItem>
                      <SelectItem value="GBP">GBP - 英镑</SelectItem>
                      <SelectItem value="JPY">JPY - 日元</SelectItem>
                      <SelectItem value="HKD">HKD - 港币</SelectItem>
                      <SelectItem value="AUD">AUD - 澳元</SelectItem>
                      <SelectItem value="CAD">CAD - 加元</SelectItem>
                      <SelectItem value="SGD">SGD - 新加坡元</SelectItem>
                      <SelectItem value="KRW">KRW - 韩元</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="lead_time">交期（天）</Label>
                  <Input
                    id="lead_time"
                    type="number"
                    value={leadTimeDays}
                    onChange={(e) => setLeadTimeDays(e.target.value ? parseInt(e.target.value) : '')}
                  />
                </div>
                <div>
                  <Label htmlFor="validity">报价有效期（天）</Label>
                  <Input
                    id="validity"
                    type="number"
                    value={validityDays}
                    onChange={(e) => setValidityDays(e.target.value ? parseInt(e.target.value) : '')}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="payment_terms">付款条款</Label>
                  <Input
                    id="payment_terms"
                    value={paymentTerms}
                    onChange={(e) => setPaymentTerms(e.target.value)}
                    placeholder="例如：Net 30, Net 45"
                  />
                </div>
                <div>
                  <Label htmlFor="shipping_terms">运输条款</Label>
                  <Input
                    id="shipping_terms"
                    value={shippingTerms}
                    onChange={(e) => setShippingTerms(e.target.value)}
                    placeholder="例如：FOB Shanghai, CIF Los Angeles"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Items Table */}
          <Card>
            <CardHeader>
              <CardTitle>产品报价明细</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>产品名称</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Part Number</TableHead>
                      <TableHead>数量</TableHead>
                      <TableHead>单位</TableHead>
                      <TableHead>单价 ({currency})</TableHead>
                      <TableHead>总价</TableHead>
                      <TableHead>备注</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.product_name}</TableCell>
                        <TableCell>
                          <span className="font-mono text-sm">{item.sku || '-'}</span>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-sm">{item.part_number || '-'}</span>
                        </TableCell>
                        <TableCell>
                          <Input
                            type="text"
                            inputMode="numeric"
                            value={item.quantity}
                            onChange={(e) => {
                              const value = e.target.value;
                              // 只允许正整数
                              if (value === '' || /^[1-9]\d*$/.test(value)) {
                                handleItemChange(index, 'quantity', value);
                              }
                            }}
                            className="w-20 text-right"
                            placeholder="1"
                            required
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            value={item.unit}
                            onChange={(e) => handleItemChange(index, 'unit', e.target.value)}
                            className="w-20"
                            required
                          />
                        </TableCell>
                        <TableCell>
                          <div className="relative">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{getCurrencySymbol(currency)}</span>
                            <Input
                              type="text"
                              inputMode="decimal"
                              value={item.unit_price}
                              onChange={(e) => {
                                const value = e.target.value;
                                // 只允许数字和小数点
                                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                  handleItemChange(index, 'unit_price', value);
                                }
                              }}
                              onBlur={(e) => {
                                // 失焦时格式化为两位小数
                                const num = parseFloat(e.target.value) || 0;
                                handleItemChange(index, 'unit_price', num.toFixed(2));
                              }}
                              className="w-28 pl-5 text-right"
                              placeholder="0.00"
                              required
                            />
                          </div>
                        </TableCell>
                        <TableCell className="font-semibold">
                          {getCurrencySymbol(currency)}{item.total_price.toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <Input
                            value={item.notes || ''}
                            onChange={(e) => handleItemChange(index, 'notes', e.target.value)}
                            className="w-40"
                            placeholder="备注"
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              {/* Total */}
              <div className="mt-6 flex justify-end">
                <div className="bg-primary/5 px-6 py-4 rounded-lg">
                  <div className="text-sm text-slate-500 mb-1">总报价 ({currency})</div>
                  <div className="text-2xl font-bold text-primary">
                    {getCurrencySymbol(currency)}{totalPrice.toFixed(2)}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader>
              <CardTitle>备注说明</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                placeholder="补充说明、特殊要求等..."
              />
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(`/rfqs/${rfqId}`)}
            >
              取消
            </Button>
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? '保存中...' : '保存报价'}
            </Button>
          </div>
        </form>
      </div>
    </MainLayout>
  );
}
