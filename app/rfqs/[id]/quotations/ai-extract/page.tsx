'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Upload, Sparkles, FileText, Image as ImageIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function AIExtractQuotationPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  const rfqId = params?.id as string;
  const supplierId = searchParams?.get('supplier_id') || '';
  
  const [extracting, setExtracting] = useState(false);
  const [supplierName, setSupplierName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    loadSupplierInfo();
  }, [supplierId]);

  const loadSupplierInfo = async () => {
    try {
      const res = await fetch(`/api/rfqs/${rfqId}`);
      if (!res.ok) return;
      
      const data = await res.json();
      const supplierRecord = (data as any).rfq_supplier_records?.find(
        (r: any) => r.supplier_id === supplierId
      );
      setSupplierName(supplierRecord?.suppliers?.name || '未知供应商');
    } catch (error) {
      console.error('Error loading supplier info:', error);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleExtract = async () => {
    if (!selectedFile) {
      toast({
        title: '请选择文件',
        description: '需要上传供应商报价文档',
        variant: 'destructive',
      });
      return;
    }

    setExtracting(true);
    
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('rfq_id', rfqId);
      formData.append('supplier_id', supplierId);
      
      const res = await fetch(`/api/rfqs/${rfqId}/quotations/ai-extract`, {
        method: 'POST',
        body: formData,
      });
      
      if (!res.ok) throw new Error('AI提取失败');
      
      const data = await res.json();
      
      toast({
        title: 'AI提取成功',
        description: `已提取 ${data.items?.length || 0} 个产品报价`,
      });
      
      // 跳转到quotation页面并带上提取的数据
      router.push(`/rfqs/${rfqId}/quotations/new?supplier_id=${supplierId}&ai_data=${encodeURIComponent(JSON.stringify(data))}`);
    } catch (error) {
      console.error('AI extract error:', error);
      toast({
        title: 'AI提取失败',
        description: '无法从文档中提取报价信息',
        variant: 'destructive',
      });
    } finally {
      setExtracting(false);
    }
  };

  return (
    <MainLayout>
      <div className="container max-w-3xl mx-auto py-6 space-y-6">
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(`/rfqs/${rfqId}/quotations/new?supplier_id=${supplierId}`)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回手动录入
          </Button>
          <h1 className="text-3xl font-bold mt-2">AI智能提取报价</h1>
          <p className="text-slate-500 mt-1">
            供应商：{supplierName}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>上传供应商报价文档</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-12 text-center">
              <div className="space-y-4">
                <div className="flex justify-center gap-4 text-slate-400">
                  <FileText className="h-12 w-12" />
                  <ImageIcon className="h-12 w-12" />
                </div>
                
                <div>
                  <h3 className="text-lg font-semibold mb-2">选择文件上传</h3>
                  <p className="text-sm text-slate-500">
                    支持 PDF、Excel、Word、图片等格式
                  </p>
                </div>

                <div className="flex justify-center">
                  <label htmlFor="file-upload">
                    <Button type="button" variant="outline" asChild>
                      <span>
                        <Upload className="h-4 w-4 mr-2" />
                        选择文件
                      </span>
                    </Button>
                  </label>
                  <input
                    id="file-upload"
                    type="file"
                    accept=".pdf,.xlsx,.xls,.csv,.doc,.docx,.jpg,.jpeg,.png"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>

                {selectedFile && (
                  <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <p className="text-sm font-medium">已选择文件：</p>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
              <p className="font-semibold">AI将自动识别：</p>
              <ul className="space-y-1 list-disc list-inside">
                <li>产品名称、型号、规格</li>
                <li>数量、单位、单价</li>
                <li>交期、付款条款</li>
                <li>运输方式、备注说明</li>
              </ul>
            </div>

            <div className="flex justify-end gap-4">
              <Button
                variant="outline"
                onClick={() => router.push(`/rfqs/${rfqId}/quotations/new?supplier_id=${supplierId}`)}
              >
                取消
              </Button>
              <Button
                onClick={handleExtract}
                disabled={!selectedFile || extracting}
              >
                <Sparkles className="h-4 w-4 mr-2" />
                {extracting ? 'AI提取中...' : '开始AI提取'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 border-purple-200 dark:border-purple-800">
          <CardContent className="p-6">
            <div className="flex gap-3">
              <Sparkles className="h-5 w-5 text-purple-600 dark:text-purple-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h3 className="font-semibold text-purple-900 dark:text-purple-100">
                  AI智能提取优势
                </h3>
                <ul className="text-sm text-purple-800 dark:text-purple-200 space-y-1">
                  <li>✓ 支持多种文档格式（PDF、Excel、Word、图片）</li>
                  <li>✓ 自动识别表格和文本内容</li>
                  <li>✓ OCR图片识别，支持扫描件</li>
                  <li>✓ 节省80%人工录入时间</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
