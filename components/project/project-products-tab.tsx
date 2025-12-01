"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AIProductAssistant } from "@/components/ai/ai-product-assistant";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { 
  Sparkles, 
  FileText, 
  Package, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle,
  RefreshCw,
  Eye,
  Download,
  FolderTree
} from "lucide-react";
import { ProductCategoryDialog } from "@/components/product/product-category-dialog";

interface ProjectProduct {
  id: string;
  name: string;
  sku: string;
  description?: string;
  price?: number;
  currency: string;
  source_document?: string;
  extraction_method?: string;
  added_at: string;
}

interface ProjectDocument {
  id: string;
  name: string;
  path: string;
  type: string;
  size: number;
  created_at: string;
}

interface AnalysisStatus {
  id?: string;
  status: 'idle' | 'processing' | 'completed' | 'failed';
  progress?: number;
  products_found?: number;
  products_created?: number;
  products_updated?: number;
  error_message?: string;
}

interface ProjectProductsTabProps {
  projectId: string;
}

export default function ProjectProductsTab({ projectId }: ProjectProductsTabProps) {
  const [products, setProducts] = useState<ProjectProduct[]>([]);
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([]);
  const [analysisStatus, setAnalysisStatus] = useState<AnalysisStatus>({ status: 'idle' });
  const [loading, setLoading] = useState(true);
  const [showAnalysisDialog, setShowAnalysisDialog] = useState(false);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);

  useEffect(() => {
    loadProjectData();
  }, [projectId]);

  const loadProjectData = async () => {
    try {
      setLoading(true);
      
      // 并行加载产品和文档数据
      const [productsResponse, documentsResponse] = await Promise.all([
        fetch(`/api/projects/${projectId}/products`),
        fetch(`/api/projects/${projectId}/documents`)
      ]);

      if (productsResponse.ok) {
        const productsData = await productsResponse.json();
        setProducts(productsData.data || []);
      }

      if (documentsResponse.ok) {
        const documentsData = await documentsResponse.json();
        setDocuments(documentsData.data || []);
      }

    } catch (error) {
      console.error('加载项目数据失败:', error);
      toast.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  // AI助手回调处理
  const handleAIAssistantAction = (action: string, result?: any) => {
    if (action === 'document_extraction') {
      // 文档产品提取完成后刷新产品列表
      loadProjectData();
    } else if (action === 'product_analysis') {
      // 产品分析完成后的处理
      console.log('产品分析结果:', result);
    } else if (action === 'smart_suggestions') {
      // 智能建议完成后的处理
      console.log('智能建议:', result);
    }
  };

  const handleAnalyzeDocuments = async () => {
    if (selectedDocuments.length === 0) {
      toast.error('请选择要分析的文档');
      return;
    }

    setAnalysisStatus({ status: 'processing' });

    try {
      const response = await fetch(`/api/projects/${projectId}/extract-products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_ids: selectedDocuments,
          quality_threshold: 0.7,
          update_existing: false,
          auto_save: true
        })
      });

      if (response.ok) {
        const result = await response.json();
        const { summary } = result;
        
        setAnalysisStatus({ 
          status: 'completed',
          products_found: summary.products_found,
          products_created: summary.products_inserted,
          products_updated: summary.products_updated
        });
        
        toast.success(
          `🎉 产品提取完成！发现 ${summary.products_found} 个产品，插入 ${summary.products_inserted} 个，更新 ${summary.products_updated} 个`
        );
        
        // 刷新产品列表
        loadProjectData();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || '分析失败');
      }

    } catch (error) {
      console.error('产品提取失败:', error);
      setAnalysisStatus({ 
        status: 'failed', 
        error_message: error instanceof Error ? error.message : '提取失败' 
      });
      toast.error(`产品提取失败: ${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setShowAnalysisDialog(false);
    }
  };

  const pollAnalysisStatus = async (analysisId: string) => {
    let attempts = 0;
    const maxAttempts = 60; // 最多轮询10分钟

    const poll = async () => {
      try {
        const response = await fetch(`/api/projects/${projectId}/analysis-status/${analysisId}`);
        if (response.ok) {
          const result = await response.json();
          const status = result.data;

          setAnalysisStatus({
            status: status.status,
            progress: status.status === 'completed' ? 100 : Math.min(30 + attempts * 2, 90),
            products_found: status.products_found,
            products_created: status.products_created,
            products_updated: status.products_updated,
            error_message: status.error_message
          });

          if (status.status === 'completed') {
            toast.success(`AI分析完成！发现 ${status.products_found || 0} 个产品`);
            // 重新加载产品列表
            loadProjectData();
            return;
          } else if (status.status === 'failed') {
            toast.error('AI分析失败');
            return;
          }
        }

        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 10000); // 每10秒轮询一次
        } else {
          setAnalysisStatus({ 
            status: 'failed', 
            error_message: '分析超时' 
          });
          toast.warning('AI分析超时');
        }
      } catch (error) {
        console.error('轮询分析状态失败:', error);
        setAnalysisStatus({ 
          status: 'failed', 
          error_message: '状态查询失败' 
        });
      }
    };

    poll();
  };

  const renderAnalysisStatus = () => {
    if (analysisStatus.status === 'idle') return null;

    return (
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            AI文档分析
          </CardTitle>
        </CardHeader>
        <CardContent>
          {analysisStatus.status === 'processing' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">正在分析文档中...</span>
                <span className="text-sm text-gray-500">{analysisStatus.progress}%</span>
              </div>
              <Progress value={analysisStatus.progress || 0} />
              <p className="text-sm text-gray-600">
                AI正在分析项目文档，提取产品相关信息...
              </p>
            </div>
          )}

          {analysisStatus.status === 'completed' && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                分析完成！发现 {analysisStatus.products_found || 0} 个产品，
                创建 {analysisStatus.products_created || 0} 个新产品，
                更新 {analysisStatus.products_updated || 0} 个现有产品。
              </AlertDescription>
            </Alert>
          )}

          {analysisStatus.status === 'failed' && (
            <Alert>
              <XCircle className="h-4 w-4" />
              <AlertDescription>
                分析失败: {analysisStatus.error_message || '未知错误'}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    );
  };

  const renderDocumentSelectionDialog = () => (
    <Dialog open={showAnalysisDialog} onOpenChange={setShowAnalysisDialog}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>选择要分析的文档</DialogTitle>
          <DialogDescription>
            选择项目文档，AI将分析其中的产品相关信息
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Checkbox
              id="select-all"
              checked={selectedDocuments.length === documents.length}
              onCheckedChange={(checked) => {
                if (checked) {
                  setSelectedDocuments(documents.map(doc => doc.id));
                } else {
                  setSelectedDocuments([]);
                }
              }}
            />
            <label htmlFor="select-all" className="text-sm font-medium">
              全选 ({documents.length} 个文档)
            </label>
          </div>

          <div className="max-h-60 overflow-y-auto space-y-2">
            {documents.map(doc => (
              <div key={doc.id} className="flex items-center gap-2 p-2 border rounded">
                <Checkbox
                  id={doc.id}
                  checked={selectedDocuments.includes(doc.id)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedDocuments([...selectedDocuments, doc.id]);
                    } else {
                      setSelectedDocuments(selectedDocuments.filter(id => id !== doc.id));
                    }
                  }}
                />
                <FileText className="h-4 w-4 text-gray-400" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{doc.name}</p>
                  <p className="text-xs text-gray-500">
                    {Math.round(doc.size / 1024)}KB · 
                    {new Date(doc.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant="outline">
                  {doc.type.split('/')[1]?.toUpperCase()}
                </Badge>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowAnalysisDialog(false)}>
              取消
            </Button>
            <Button 
              onClick={handleAnalyzeDocuments}
              disabled={selectedDocuments.length === 0}
            >
              开始分析
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  const renderProductsList = () => (
    <div className="space-y-4">
      {products.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium mb-2">暂无关联产品</h3>
            <p className="text-gray-500 text-center mb-6">
              使用AI分析项目文档来自动提取产品信息，或手动添加产品
            </p>
            {documents.length > 0 && (
              <Button onClick={() => setShowAnalysisDialog(true)}>
                <Sparkles className="h-4 w-4 mr-2" />
                AI分析项目文档
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>产品名称</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>价格</TableHead>
              <TableHead>来源</TableHead>
              <TableHead>添加时间</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map(product => (
              <TableRow key={product.id}>
                <TableCell>
                  <div>
                    <p className="font-medium">{product.name}</p>
                    {product.description && (
                      <p className="text-sm text-gray-500 truncate max-w-xs">
                        {product.description}
                      </p>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <code className="text-sm">{product.sku}</code>
                </TableCell>
                <TableCell>
                  {product.price ? (
                    <span>{product.price} {product.currency}</span>
                  ) : (
                    <span className="text-gray-400">未设置</span>
                  )}
                </TableCell>
                <TableCell>
                  {product.source_document ? (
                    <div className="space-y-1">
                      <Badge variant="secondary" className="text-xs">
                        AI提取
                      </Badge>
                      <p className="text-xs text-gray-500">
                        {product.source_document}
                      </p>
                    </div>
                  ) : (
                    <Badge variant="outline">手动添加</Badge>
                  )}
                </TableCell>
                <TableCell className="text-sm text-gray-500">
                  {new Date(product.added_at).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm">
                    <Eye className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {renderAnalysisStatus()}
      
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">项目产品</h3>
          <p className="text-sm text-gray-500">
            管理与此项目相关的所有产品信息
          </p>
        </div>
        
        <div className="flex gap-2">
          {/* AI产品助手 */}
          <AIProductAssistant 
            projectId={projectId}
            onAction={handleAIAssistantAction}
          />
          
          {documents.length > 0 && (
            <Button 
              variant="outline" 
              onClick={() => setShowAnalysisDialog(true)}
              disabled={analysisStatus.status === 'processing'}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              AI分析文档
            </Button>
          )}
          <Button 
            variant="outline"
            onClick={() => setShowCategoryDialog(true)}
          >
            <FolderTree className="h-4 w-4 mr-2" />
            产品分类
          </Button>
          <Button onClick={() => {}}>
            添加产品
          </Button>
        </div>
      </div>

      <Tabs defaultValue="list" className="w-full">
        <TabsList>
          <TabsTrigger value="list">产品列表 ({products.length})</TabsTrigger>
          <TabsTrigger value="documents">项目文档 ({documents.length})</TabsTrigger>
        </TabsList>
        
        <TabsContent value="list">
          {renderProductsList()}
        </TabsContent>
        
        <TabsContent value="documents">
          <div className="space-y-4">
            {documents.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <FileText className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium mb-2">暂无项目文档</h3>
                  <p className="text-gray-500">上传项目文档后可以使用AI分析功能</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {documents.map(doc => (
                  <Card key={doc.id}>
                    <CardContent className="flex items-center gap-4 p-4">
                      <FileText className="h-8 w-8 text-gray-400" />
                      <div className="flex-1">
                        <p className="font-medium">{doc.name}</p>
                        <p className="text-sm text-gray-500">
                          {Math.round(doc.size / 1024)}KB · 
                          {new Date(doc.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant="outline">
                        {doc.type.split('/')[1]?.toUpperCase()}
                      </Badge>
                      <Button variant="ghost" size="sm">
                        <Download className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {renderDocumentSelectionDialog()}
      
      {/* 产品分类管理Dialog */}
      <ProductCategoryDialog
        open={showCategoryDialog}
        onOpenChange={setShowCategoryDialog}
        onCategoryCreated={() => {
          toast.success('Category updated successfully');
        }}
      />
    </div>
  );
}
