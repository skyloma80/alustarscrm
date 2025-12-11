'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ArrowLeft,
  Calendar,
  Building2,
  Package,
  FileText,
  Mail,
  CheckCircle,
  XCircle,
  Clock,
  Edit,
  Trash2,
  Upload,
  BarChart3,
  DollarSign,
  Bot,
  Settings,
  Loader2,
  FolderOpen,
} from 'lucide-react';
import { RFQRecord, RFQSupplierRecord, SupplierQuotation } from '@/lib/types/rfq';

const statusColors: Record<string, string> = {
  'draft': 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
  'sent': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  'quoted': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  'closed': 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
};

const statusLabels: Record<string, string> = {
  'draft': '草稿',
  'sent': '已发送',
  'quoted': '已报价',
  'closed': '已关闭',
};

const supplierStatusColors: Record<string, string> = {
  'Pending': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  'Sent': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  'Failed': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
};

const supplierStatusLabels: Record<string, string> = {
  'Pending': '待发送',
  'Sent': '已发送',
  'Failed': '失败',
};

const replyStatusColors: Record<string, string> = {
  'pending': 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
  'replied': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  'declined': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  'expired': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
};

const replyStatusLabels: Record<string, string> = {
  'pending': '等待回复',
  'replied': '已回复',
  'declined': '已拒绝',
  'expired': '已过期',
};

export default function RFQDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const [rfq, setRfq] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [errorDialog, setErrorDialog] = useState<{ open: boolean; message: string }>({ open: false, message: '' });
  const [quotationsCount, setQuotationsCount] = useState(0);
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);

  useEffect(() => {
    if (params?.id) {
      loadRFQ();
      loadQuotations();
      loadPurchaseOrders();
    }
  }, [params?.id]);

  const loadRFQ = async () => {
    try {
      const res = await fetch(`/api/rfqs/${params?.id}`);
      if (res.ok) {
        const data = await res.json();
        setRfq(data);
      } else {
        console.error('Failed to load RFQ');
      }
    } catch (error) {
      console.error('Error loading RFQ:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadQuotations = async () => {
    try {
      const res = await fetch(`/api/rfqs/${params?.id}/quotations`);
      if (res.ok) {
        const data = await res.json();
        const count = data.suppliers?.length || 0;
        setQuotationsCount(count);
      }
    } catch (error) {
      console.error('Error loading quotations:', error);
    }
  };

  const loadPurchaseOrders = async () => {
    try {
      const res = await fetch(`/api/purchase-orders?rfq_id=${params?.id}`);
      if (res.ok) {
        const data = await res.json();
        setPurchaseOrders(data || []);
      }
    } catch (error) {
      console.error('Error loading purchase orders:', error);
    }
  };

  const handleDelete = async () => {
    setShowDeleteDialog(true);
  };

  // 查看文件（跳转到网盘）
  const handleViewFiles = () => {
    if (!rfq) return
    
    // 检查是否有完整的客户和项目信息
    if (!rfq.projects?.customer_name || !rfq.projects?.name) {
      toast({
        title: "信息不完整",
        description: "询价单缺少客户或项目信息，无法打开文件目录",
        variant: "destructive"
      })
      return
    }
    
    // 构建路径：客户名/项目名/RFQs/RFQ号
    const customerName = rfq.projects.customer_name
    const projectName = rfq.projects.name
    const rfqNumber = rfq.rfq_number
    
    // 跳转到新的 disk 页面
    router.push(`/disk?path=${encodeURIComponent(`${customerName}/${projectName}/RFQs/${rfqNumber}`)}`)
  };

  const confirmDelete = async () => {
    try {
      const res = await fetch(`/api/rfqs/${params?.id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        // 如果RFQ属于某个项目，返回项目页面
        if (rfq?.project_id) {
          router.push(`/projects/${rfq.project_id}?tab=rfqs`);
        } else {
          router.push('/rfqs');
        }
      } else {
        const errorData = await res.json().catch(() => ({}));
        setErrorDialog({
          open: true,
          message: errorData.error || 'Failed to delete RFQ',
        });
        setShowDeleteDialog(false);
      }
    } catch (error) {
      console.error('Error deleting RFQ:', error);
      setErrorDialog({
        open: true,
        message: 'An unexpected error occurred while deleting the RFQ',
      });
      setShowDeleteDialog(false);
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}/${month}/${day}`;
  };

  const handleImportQuotation = (record: RFQSupplierRecord) => {
    // 跳转到独立的quotation录入页面
    router.push(`/rfqs/${params?.id}/quotations/new?supplier_id=${record.supplier_id}`);
  };

  const handleGeneratePO = async () => {
    try {
      const res = await fetch(`/api/rfqs/${params?.id}/generate-purchase-orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      if (res.ok) {
        const data = await res.json();
        setErrorDialog({
          open: true,
          message: `✅ 成功生成 ${data.orders?.length || 0} 个采购订单！\n\n将跳转到采购订单列表...`,
        });
        
        // 刷新采购订单列表
        await loadPurchaseOrders();
        
        // 2秒后跳转到采购订单页面
        setTimeout(() => {
          router.push('/purchase-orders');
        }, 2000);
      } else if (res.status === 409) {
        // 处理重复生成
        const error = await res.json();
        const ordersList = error.existing_orders?.map((order: any, index: number) => 
          `${index + 1}. ${order.po_number} - ${order.supplier_name}`
        ).join('\n') || '';
        
        setErrorDialog({
          open: true,
          message: `⚠️ ${error.message}\n\n已有采购订单：\n${ordersList}\n\n如需重新生成，请先删除已有订单。`,
        });
      } else {
        const error = await res.json();
        setErrorDialog({
          open: true,
          message: `生成采购订单失败: ${error.error || '未知错误'}`,
        });
      }
    } catch (error: any) {
      setErrorDialog({
        open: true,
        message: `生成采购订单失败: ${error.message || '未知错误'}`,
      });
    }
  };

  const handleSendRFQ = async () => {
    if (!rfq) return;
    
    setSending(true);
    try {
      // 调用统一的send API发送邮件（API会自动更新状态）
      console.log('📧 调用统一发送API: POST /api/rfqs/' + params?.id + '/send');
      const sendRes = await fetch(`/api/rfqs/${params?.id}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!sendRes.ok) {
        const errorData = await sendRes.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to send emails');
      }

      const sendResult = await sendRes.json();
      console.log('✅ 邮件发送结果:', sendResult);

      // Reload RFQ data to get updated status
      await loadRFQ();
      
      setErrorDialog({
        open: true,
        message: `✅ ${sendResult.message || 'RFQ已成功发送给所有供应商'}`,
      });
    } catch (error: any) {
      console.error('❌ 发送RFQ失败:', error);
      setErrorDialog({
        open: true,
        message: `❌ 发送RFQ失败: ${error.message || '未知错误'}`,
      });
    } finally {
      setSending(false);
    }
  };

  const handleConvertToQuotation = async () => {
    if (!rfq) return;

    // 检查是否关联了客户（直接关联或通过项目关联）
    const hasCustomer = rfq.customer_id || (rfq as any).projects?.customer_id;
    
    if (!hasCustomer) {
      setErrorDialog({
        open: true,
        message: '⚠️ 此RFQ未关联客户，无法创建报价单。\n\n请先在编辑页面选择客户或项目，或者直接前往报价单页面手动创建。',
      });
      return;
    }

    try {
      const res = await fetch(`/api/rfqs/${params?.id}/convert-to-quotation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (res.ok) {
        const data = await res.json();
        setErrorDialog({
          open: true,
          message: `✅ ${data.message}`,
        });
        
        // 1秒后跳转到报价单编辑页面
        setTimeout(() => {
          router.push(`/quotations/${data.quotation_id}/edit`);
        }, 1000);
      } else {
        const error = await res.json();
        setErrorDialog({
          open: true,
          message: `转换失败: ${error.error || '未知错误'}`,
        });
      }
    } catch (error: any) {
      setErrorDialog({
        open: true,
        message: `转换失败: ${error.message}`,
      });
    }
  };

  // 使用从 quotations API 获取的数量
  const hasQuotations = quotationsCount > 0;
  const repliedSuppliersCount = quotationsCount;

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </MainLayout>
    );
  }

  if (!rfq) {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <p className="text-lg text-slate-500">未找到RFQ</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                // 如果RFQ属于某个项目，返回项目页面
                if (rfq?.project_id) {
                  router.push(`/projects/${rfq.project_id}?tab=rfqs`);
                } else {
                  router.push('/rfqs');
                }
              }}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              {rfq?.project_id ? '返回项目' : '返回列表'}
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{rfq.rfq_number}</h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={statusColors[rfq.status]}>{statusLabels[rfq.status] || rfq.status}</Badge>
                <span className="text-sm text-slate-500">
                  创建于 {formatDate(rfq.created_at)}
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {rfq.status === 'draft' && (
              <Button
                variant="default"
                size="sm"
                onClick={handleSendRFQ}
                disabled={sending}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {sending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    发送中...
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4 mr-2" />
                    发送RFQ
                  </>
                )}
              </Button>
            )}
            {hasQuotations && repliedSuppliersCount === 1 && (
              <Button
                variant="default"
                size="sm"
                onClick={handleGeneratePO}
                className="bg-green-600 hover:bg-green-700"
              >
                <DollarSign className="h-4 w-4 mr-2" />
                生成采购订单
              </Button>
            )}
            {hasQuotations && repliedSuppliersCount > 1 && (
              <Button
                variant="default"
                size="sm"
                onClick={() => router.push(`/rfqs/${params?.id}/comparison`)}
                className="bg-primary hover:bg-primary/90"
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                比价分析
              </Button>
            )}
            {/* 转换为报价单按钮 - 总是显示 */}
            <Button
              variant="default"
              size="sm"
              onClick={handleConvertToQuotation}
              className="bg-purple-600 hover:bg-purple-700"
            >
              <FileText className="h-4 w-4 mr-2" />
              转换为报价单
            </Button>
            <Button variant="outline" size="sm" onClick={handleViewFiles}>
              <FolderOpen className="h-4 w-4 mr-2" />
              查看文件
            </Button>
            {/* 只有草稿状态才能编辑和删除 */}
            {rfq.status === 'draft' && (
              <>
                <Button variant="outline" size="sm" onClick={() => router.push(`/rfqs/${params?.id}/edit`)}>
                  <Edit className="h-4 w-4 mr-2" />
                  编辑
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowDeleteDialog(true)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  删除
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Basic Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <label className="text-sm font-medium text-slate-500">Project</label>
                <p className="mt-1 font-medium">{(rfq as any).projects?.name || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-500">Customer</label>
                <p className="mt-1 font-medium">{(rfq as any).projects?.customer_name || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-500">Currency</label>
                <p className="mt-1 font-medium">{rfq.currency}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-500">Response Deadline</label>
                <p className="mt-1 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  {formatDate(rfq.response_deadline)}
                </p>
                <p className="text-xs text-slate-400 mt-1">Suppliers should respond by this date</p>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-500">Required Delivery Date <span className="text-slate-400">(Optional)</span></label>
                <p className="mt-1 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  {rfq.required_by_date ? formatDate(rfq.required_by_date) : <span className="text-slate-400">Not specified</span>}
                </p>
                {rfq.required_by_date && (
                  <p className="text-xs text-slate-400 mt-1">Expected delivery date</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Requested Items */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Requested Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item Name / Description</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Part Number</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>Unit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* 使用 rfq_items 表数据 */}
                {((rfq as any).rfq_items || []).map((item: any, index: number) => (
                  <TableRow key={item.id || index}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{item.product_name}</span>
                        {item.description && (
                          <span className="text-sm text-slate-500">{item.description}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-sm">{item.sku || '-'}</span>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-sm">{item.part_number || '-'}</span>
                    </TableCell>
                    <TableCell className="text-right">{item.quantity}</TableCell>
                    <TableCell>{item.unit}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Suppliers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Suppliers ({(rfq as any).rfq_suppliers?.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(rfq as any).rfq_suppliers && (rfq as any).rfq_suppliers.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>供应商</TableHead>
                    <TableHead>联系方式</TableHead>
                    <TableHead>发送状态</TableHead>
                    <TableHead>回复状态</TableHead>
                    <TableHead>发送时间</TableHead>
                    <TableHead>回复时间</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(rfq as any).rfq_suppliers.map((record: RFQSupplierRecord & { suppliers: any }) => (
                    <TableRow key={record.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{record.suppliers?.name || '-'}</span>
                          <span className="text-sm text-slate-500">
                            {record.suppliers?.supplier_number || '-'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col text-sm">
                          {record.suppliers?.email && (
                            <span className="flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {record.suppliers.email}
                            </span>
                          )}
                          {record.suppliers?.phone && <span>{record.suppliers.phone}</span>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={supplierStatusColors[record.send_status]}>
                          {supplierStatusLabels[record.send_status] || record.send_status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={replyStatusColors[record.reply_status]}>
                          {replyStatusLabels[record.reply_status] || record.reply_status}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(record.sent_at)}</TableCell>
                      <TableCell>{formatDate(record.replied_at)}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          {record.quotation ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleImportQuotation(record)}
                            >
                              编辑报价
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleImportQuotation(record)}
                            >
                              <Upload className="h-4 w-4 mr-2" />
                              录入报价
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-center text-slate-500 py-8">No suppliers selected</p>
            )}
          </CardContent>
        </Card>

        {/* Project Description & Requirements */}
        {(rfq.description || rfq.special_instructions) && (
          <Card>
            <CardHeader>
              <CardTitle>Project Description & Requirements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {rfq.description && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Project Overview / Background
                  </h4>
                  <p className="whitespace-pre-wrap text-slate-600 dark:text-slate-400">
                    {rfq.description}
                  </p>
                </div>
              )}
              
              {rfq.special_instructions && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Technical & Commercial Requirements
                  </h4>
                  <p className="whitespace-pre-wrap text-slate-600 dark:text-slate-400">
                    {rfq.special_instructions}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Related Purchase Orders */}
        {purchaseOrders.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                关联的采购订单 ({purchaseOrders.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>采购订单号</TableHead>
                    <TableHead>供应商</TableHead>
                    <TableHead>订单日期</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className="text-right">总金额</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {purchaseOrders.map((po: any) => (
                    <TableRow key={po.id}>
                      <TableCell className="font-medium">{po.po_number}</TableCell>
                      <TableCell>{po.supplier_name || '-'}</TableCell>
                      <TableCell>{formatDate(po.order_date)}</TableCell>
                      <TableCell>
                        <Badge variant={po.status === 'draft' ? 'outline' : 'default'}>
                          {po.status === 'draft' ? '草稿' : po.status === 'sent' ? '已发送' : po.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {po.currency} {po.grand_total?.toFixed(2) || '0.00'}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => router.push(`/purchase-orders/${po.id}`)}
                        >
                          查看详情
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Attachments section removed as requested */}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-[425px] rounded-lg">
          <DialogHeader>
            <DialogTitle>删除 RFQ</DialogTitle>
            <DialogDescription className="pt-2">
              确定要删除这个 RFQ 吗？此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-4">
            <Button 
              variant="outline" 
              onClick={() => setShowDeleteDialog(false)}
              className="mr-2"
            >
              取消
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              确认删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Message Dialog */}
      <Dialog open={errorDialog.open} onOpenChange={(open) => setErrorDialog({ ...errorDialog, open })}>
        <DialogContent className="sm:max-w-[425px] rounded-lg">
          <DialogHeader>
            <DialogTitle>提示</DialogTitle>
            <DialogDescription className="pt-2">
              {errorDialog.message}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-4">
            <Button 
              onClick={() => setErrorDialog({ open: false, message: '' })}
            >
              确定
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </MainLayout>
  );
}
