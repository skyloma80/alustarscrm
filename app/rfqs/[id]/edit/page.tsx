'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  X,
  ChevronDown,
  Upload,
  FileText,
  Trash2,
  Package,
  Loader2,
  ArrowLeft,
  File,
  FileImage,
  FileArchive,
  FileCode,
  FileSpreadsheet,
  Presentation,
  AlertCircle
} from 'lucide-react';
import { RFQItem, Supplier } from '@/lib/types/rfq';
import { MainLayout } from '@/components/layout/main-layout';
import { ProductSelectDialog } from '@/components/rfq/product-select-dialog';
import { SupplierSelectDialog } from '@/components/rfq/supplier-select-dialog';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';

// 定义附件类型
interface AttachmentFile {
  id: string;
  name: string;
  path: string;
  size: number;
  type: string;
  url?: string;
  content?: ArrayBuffer;
}

function EditRFQPageContent() {
  const router = useRouter();
  const params = useParams();
  const rfqId = params?.id as string;
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [rfqStatus, setRfqStatus] = useState<string>('');
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    issue_date: new Date().toISOString().split('T')[0],
    response_deadline: '',
    required_by_date: '',
    currency: 'CNY',
    incoterm: 'FOB',
    payment_terms: '',
    port_of_loading: '',
    port_of_destination: '',
    special_instructions: '',
  });

  const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>([]);
  const [items, setItems] = useState<RFQItem[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<Array<{
    id: string;
    name: string;
    path: string;
    size: number;
    type: string;
  }>>([]);

  // Load existing RFQ data
  useEffect(() => {
    const loadRFQData = async () => {
      if (!rfqId) return;

      setInitialLoading(true);
      try {
        const res = await fetch(`/api/rfqs/${rfqId}`);
        if (!res.ok) throw new Error('Failed to load RFQ');

        const data = await res.json();
        console.log('Loaded RFQ data:', data);

        // 设置状态
        setRfqStatus(data.status);

        // 设置表单数据
        setFormData({
          title: data.title || '',
          description: data.description || '',
          issue_date: data.issue_date || new Date().toISOString().split('T')[0],
          response_deadline: data.response_deadline || '',
          required_by_date: data.required_by_date || '',
          currency: data.currency || 'CNY',
          incoterm: data.incoterm || 'FOB',
          payment_terms: data.payment_terms || '',
          port_of_loading: data.port_of_loading || '',
          port_of_destination: data.port_of_destination || '',
          special_instructions: data.special_instructions || '',
        });

        // 设置项目
        setSelectedProjectId(data.project_id || '');

        // 设置供应商
        const supplierIds = data.rfq_suppliers?.map((rs: any) => rs.supplier_id) || [];
        setSelectedSuppliers(supplierIds);

        // 设置产品明细
        const rfqItems = (data.rfq_items || []).map((item: any) => ({
          product_id: item.product_id,
          product_name: item.product_name,
          product_name_cn: item.product_name_cn,
          description: item.description,
          sku: item.sku,
          part_number: item.part_number,
          quantity: item.quantity,
          unit: item.unit || 'PCS',
          target_price: item.target_price,
          currency: item.currency,
          required_specs: item.required_specs,
          remarks: item.remarks,
        }));
        setItems(rfqItems);

        // 加载现有附件列表
        if (data.attachments && Array.isArray(data.attachments) && data.attachments.length > 0) {
          console.log('📎 加载现有附件:', data.attachments);
          
          // 从附件路径查询文件信息
          const supabase = createClient();
          const { data: filesData, error: filesError } = await supabase
            .from('files')
            .select('id, name, path, size, type')
            .in('path', data.attachments);
          
          if (!filesError && filesData) {
            setUploadedFiles(filesData);
            console.log(`📎 已加载 ${filesData.length} 个附件`);
          }
        }
        
        toast({
          title: "RFQ loaded",
          description: "RFQ data has been loaded successfully",
        });
      } catch (error: any) {
        console.error('Error loading RFQ:', error);
        toast({
          variant: "destructive",
          title: "Error",
          description: error.message || 'Failed to load RFQ',
        });
      } finally {
        setInitialLoading(false);
      }
    };

    loadRFQData();
  }, [rfqId]);

  // 从网盘返回后恢复选中的文件
  useEffect(() => {
    const selectedFilesJson = sessionStorage.getItem('selected_files');
    if (selectedFilesJson) {
      try {
        const selectedFiles = JSON.parse(selectedFilesJson);
        
        console.log('📥 从网盘接收到的文件:', {
          count: selectedFiles.length,
          files: selectedFiles
        });
        
        // 添加到上传文件列表
        setUploadedFiles(prev => [...prev, ...selectedFiles.map((f: any) => ({
          id: f.id,
          name: f.name,
          path: f.path,
          size: f.size,
          type: f.type,
        }))]);
        
        // 清除 sessionStorage
        sessionStorage.removeItem('selected_files');
        
        toast({
          title: "文件已添加",
          description: `已从网盘添加 ${selectedFiles.length} 个文件`,
        });
      } catch (error) {
        console.error('Failed to parse selected files:', error);
      }
    }
  }, []);

  // Load projects
  useEffect(() => {
    const loadProjects = async () => {
      setProjectsLoading(true);
      try {
        const res = await fetch('/api/projects');
        if (res.ok) {
          const data = await res.json();
          setProjects(data.projects || data); // 兼容新旧格式
        }
      } catch (error) {
        console.error('Error loading projects:', error);
      } finally {
        setProjectsLoading(false);
      }
    };

    loadProjects();
  }, []);

  // Load suppliers
  useEffect(() => {
    const loadSuppliers = async () => {
      try {
        const url = new URL('/api/suppliers', window.location.origin);
        if (selectedProjectId) {
          url.searchParams.append('project_id', selectedProjectId);
        }
        const res = await fetch(url.toString());
        if (res.ok) {
          const data = await res.json();
          setSuppliers(data);
        }
      } catch (error) {
        console.error('Error loading suppliers:', error);
      }
    };

    if (selectedProjectId) {
      loadSuppliers();
    }
  }, [selectedProjectId]);

  const availableSuppliers = suppliers.filter(s => !selectedSuppliers.includes(s.id));

  const handleSelectProducts = (selectedItems: RFQItem[]) => {
    const allItems = [...items, ...selectedItems];
    const uniqueItems = allItems.filter((item, idx, arr) =>
      arr.findIndex(i => i.product_name === item.product_name && i.sku === item.sku) === idx
    );
    setItems(uniqueItems);
  };

  const handleSelectSuppliers = (supplierIds: string[]) => {
    setSelectedSuppliers(supplierIds);
  };

  const handleRemoveSupplier = (supplierId: string) => {
    setSelectedSuppliers(selectedSuppliers.filter(id => id !== supplierId));
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof RFQItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    
    if (ext === 'pdf') return <FileText className="h-6 w-6 text-red-500" />;
    if (['doc', 'docx'].includes(ext || '')) return <FileText className="h-6 w-6 text-blue-600" />;
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) return <FileSpreadsheet className="h-6 w-6 text-green-600" />;
    if (['ppt', 'pptx'].includes(ext || '')) return <Presentation className="h-6 w-6 text-orange-600" />;
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(ext || '')) return <FileImage className="h-6 w-6 text-purple-500" />;
    if (['zip', 'rar', '7z'].includes(ext || '')) return <FileArchive className="h-6 w-6 text-amber-600" />;
    if (['dwg', 'dxf', 'stp', 'step', 'igs', 'iges'].includes(ext || '')) return <FileCode className="h-6 w-6 text-cyan-600" />;
    return <File className="h-6 w-6 text-gray-500" />;
  };

  const getDocumentType = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (['pdf', 'doc', 'docx'].includes(ext || '')) return 'document';
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) return 'spreadsheet';
    if (['ppt', 'pptx'].includes(ext || '')) return 'presentation';
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(ext || '')) return 'image';
    if (['zip', 'rar', '7z'].includes(ext || '')) return 'archive';
    if (['dwg', 'dxf', 'stp', 'step', 'igs', 'iges'].includes(ext || '')) return 'drawing';
    return 'general';
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return new Date().toLocaleDateString('zh-CN');
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN');
  };

  // Handle form submission
  const handleSubmit = async () => {
    if (!selectedProjectId) {
      alert('请选择一个项目');
      return;
    }

    if (!formData.response_deadline) {
      alert('请设置回复截止日期');
      return;
    }

    if (!formData.title.trim()) {
      alert('请填写 RFQ 标题');
      return;
    }

    if (items.some(item => !item.product_name || !item.quantity)) {
      alert('请填写所有必填项');
      return;
    }

    setLoading(true);
    try {
      const body: any = {
        project_id: selectedProjectId,
        title: formData.title,
        description: formData.description,
        issue_date: formData.issue_date,
        response_deadline: formData.response_deadline,
        currency: formData.currency,
        incoterm: formData.incoterm,
        payment_terms: formData.payment_terms,
        port_of_loading: formData.port_of_loading,
        port_of_destination: formData.port_of_destination,
        special_instructions: formData.special_instructions,
        supplier_ids: selectedSuppliers,
        items: items.map(item => ({
          product_id: item.product_id,
          product_name: item.product_name,
          product_name_cn: item.product_name_cn,
          description: item.description,
          sku: item.sku,
          part_number: item.part_number,
          quantity: item.quantity,
          unit: item.unit,
          target_price: item.target_price,
          currency: item.currency || formData.currency,
          required_specs: item.required_specs,
          remarks: item.remarks,
        })),
        // 附件路径数组
        attachments: uploadedFiles.map(file => file.path),
      };

      // 只添加非空的可选日期字段
      if (formData.required_by_date) {
        body.required_by_date = formData.required_by_date;
      }

      console.log(`📎 提交附件数量: ${uploadedFiles.length}`, uploadedFiles.map(f => f.path));

      const res = await fetch(`/api/rfqs/${rfqId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || '更新RFQ失败');
      }

      const data = await res.json();

      toast({
        title: "✅ 更新成功",
        description: "RFQ 已成功更新",
      });

      router.push(`/rfqs/${rfqId}`);
    } catch (error) {
      console.error('更新RFQ时出错:', error);
      toast({
        variant: "destructive",
        title: "错误",
        description: error instanceof Error ? error.message : '更新RFQ失败',
      });
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <MainLayout>
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </div>
      </MainLayout>
    );
  }

  // 如果不是 draft 状态，显示警告
  if (rfqStatus !== 'draft') {
    return (
      <MainLayout>
        <div className="max-w-3xl mx-auto px-4 py-8">
          <div className="mb-6">
            <Button
              variant="ghost"
              onClick={() => router.push(`/rfqs/${rfqId}`)}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              返回详情页
            </Button>
          </div>

          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Only draft RFQs can be edited. This RFQ has status: <strong>{rfqStatus}</strong>
            </AlertDescription>
          </Alert>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(`/rfqs/${rfqId}`)}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">Edit Request for Quotation</h1>
        </div>

        <div className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <Label>Select Project <span className="text-red-500">*</span></Label>
                  <Select 
                    value={selectedProjectId} 
                    onValueChange={setSelectedProjectId}
                    disabled={projectsLoading}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder={
                        projectsLoading ? "Loading projects..." : 
                        projects.length === 0 ? "No projects available" :
                        "Select a project..."
                      } />
                    </SelectTrigger>
                    <SelectContent>
                      {projectsLoading ? (
                        <div className="py-6 text-center text-sm text-slate-500">Loading...</div>
                      ) : projects.length === 0 ? (
                        <div className="py-6 text-center text-sm text-slate-500">
                          No projects found. Please create a project first.
                        </div>
                      ) : (
                        projects.map(project => (
                          <SelectItem key={project.id} value={project.id}>
                            {project.project_number} - {project.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {selectedProjectId && projects.find(p => p.id === selectedProjectId) && (
                    <p className="text-xs text-slate-500 mt-1">
                      Customer: {projects.find((p: any) => p.id === selectedProjectId)?.customer_name}
                    </p>
                  )}
                </div>
                <div>
                  <Label>RFQ Title <span className="text-red-500">*</span></Label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    placeholder="Enter RFQ title..."
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label>RFQ Number</Label>
                  <Input 
                    disabled 
                    value="Auto-generated" 
                    className="bg-slate-100 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <Label>Response Deadline <span className="text-red-500">*</span></Label>
                  <Input
                    type="date"
                    value={formData.response_deadline}
                    onChange={(e) => setFormData({ ...formData, response_deadline: e.target.value })}
                    placeholder="When suppliers should respond"
                  />
                  <p className="text-xs text-slate-500 mt-1">Deadline for suppliers to submit quotes</p>
                </div>
                <div>
                  <Label>Required Delivery Date <span className="text-slate-400">(Optional)</span></Label>
                  <Input
                    type="date"
                    value={formData.required_by_date}
                    onChange={(e) => setFormData({ ...formData, required_by_date: e.target.value })}
                    placeholder="When you need the items delivered"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Supplier Selection */}
          <Card>
            <CardContent className="pt-6">
              <Label>Select Supplier(s)</Label>
              <div className="mt-2">
                <SupplierSelectDialog
                  suppliers={availableSuppliers}
                  selectedSupplierIds={selectedSuppliers}
                  onSelect={handleSelectSuppliers}
                >
                  <Button
                    variant="outline"
                    className="w-full justify-between"
                    disabled={suppliers.length === 0}
                  >
                    {selectedSuppliers.length > 0 ? (
                      <span className="truncate">
                        {selectedSuppliers.length} supplier{selectedSuppliers.length > 1 ? 's' : ''} selected
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Select suppliers...</span>
                    )}
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </SupplierSelectDialog>
              </div>
              
              {selectedSuppliers.length > 0 && (
                <div className="mt-3">
                  <h4 className="text-xs font-medium mb-2 text-muted-foreground">Selected Suppliers ({selectedSuppliers.length})</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedSuppliers.map(supplierId => {
                      const supplier = suppliers.find(s => s.id === supplierId);
                      return supplier ? (
                        <Badge 
                          key={supplierId}
                          variant="secondary"
                          className="pl-2.5 pr-1 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-700 border-blue-200"
                        >
                          <span className="text-sm font-medium">
                            {supplier.name_cn || supplier.name}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-4 w-4 ml-1.5 hover:bg-blue-300/50"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveSupplier(supplierId);
                            }}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </Badge>
                      ) : null;
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Requested Items */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b">
              <CardTitle>Requested Items</CardTitle>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setProductDialogOpen(true)}
                disabled={!selectedProjectId}
              >
                <Package className="h-4 w-4 mr-2" />
                Select from Library
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b text-xs uppercase bg-slate-50 dark:bg-slate-800/50">
                    <tr>
                      <th className="px-4 py-3 font-medium w-1/4">Item Name</th>
                      <th className="px-4 py-3 font-medium">SKU</th>
                      <th className="px-4 py-3 font-medium">Part Number</th>
                      <th className="px-4 py-3 font-medium">Quantity</th>
                      <th className="px-4 py-3 font-medium">Unit</th>
                      <th className="px-4 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.length > 0 ? (
                      items.map((item, index) => (
                        <tr key={index} className="border-b">
                          <td className="px-4 py-4">
                            <Input
                              value={item.product_name}
                              onChange={(e) => handleItemChange(index, 'product_name', e.target.value)}
                              placeholder="产品名称"
                            />
                          </td>
                          <td className="px-4 py-4">
                            <Input
                              value={item.sku || ''}
                              onChange={(e) => handleItemChange(index, 'sku', e.target.value)}
                              placeholder="SKU"
                              className="w-32"
                            />
                          </td>
                          <td className="px-4 py-4">
                            <Input
                              value={item.part_number || ''}
                              onChange={(e) => handleItemChange(index, 'part_number', e.target.value)}
                              placeholder="Part Number"
                              className="w-32"
                            />
                          </td>
                          <td className="px-4 py-4">
                            <Input
                              type="text"
                              inputMode="numeric"
                              value={item.quantity}
                              onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || /^[1-9]\d*$/.test(value)) {
                                  handleItemChange(index, 'quantity', value);
                                }
                              }}
                              className="w-20 text-right"
                              placeholder="1"
                            />
                          </td>
                          <td className="px-4 py-4">
                            <Input
                              value={item.unit || 'PCS'}
                              onChange={(e) => handleItemChange(index, 'unit', e.target.value)}
                              placeholder="单位"
                              className="w-20"
                            />
                          </td>
                          <td className="px-4 py-4">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveItem(index)}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                          <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                          <p className="text-lg font-medium mb-1">No items added</p>
                          <p className="text-sm">Click "Select from Library" to add items from the product library</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Trade Terms */}
          <Card>
            <CardHeader>
              <CardTitle>Trade Terms & Conditions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <Label>Currency</Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(value) => setFormData({ ...formData, currency: value })}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CNY">CNY (￥)</SelectItem>
                      <SelectItem value="USD">USD ($)</SelectItem>
                      <SelectItem value="EUR">EUR (€)</SelectItem>
                      <SelectItem value="GBP">GBP (£)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Incoterm</Label>
                  <Select
                    value={formData.incoterm}
                    onValueChange={(value) => setFormData({ ...formData, incoterm: value })}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EXW">EXW - Ex Works</SelectItem>
                      <SelectItem value="FOB">FOB - Free on Board</SelectItem>
                      <SelectItem value="CIF">CIF - Cost, Insurance, Freight</SelectItem>
                      <SelectItem value="CFR">CFR - Cost and Freight</SelectItem>
                      <SelectItem value="DDP">DDP - Delivered Duty Paid</SelectItem>
                      <SelectItem value="DDU">DDU - Delivered Duty Unpaid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Payment Terms</Label>
                  <Input
                    value={formData.payment_terms}
                    onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                    placeholder="e.g., 30% deposit, 70% before shipment"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label>Port of Loading</Label>
                  <Input
                    value={formData.port_of_loading}
                    onChange={(e) => setFormData({ ...formData, port_of_loading: e.target.value })}
                    placeholder="e.g., Shanghai Port"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label>Port of Destination</Label>
                  <Input
                    value={formData.port_of_destination}
                    onChange={(e) => setFormData({ ...formData, port_of_destination: e.target.value })}
                    placeholder="e.g., Los Angeles Port"
                    className="mt-2"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Project Description & Requirements */}
          <Card>
            <CardHeader>
              <CardTitle>Project Description & Requirements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Project Overview / Background <span className="text-slate-400">(Optional)</span></Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="简要说明本次采购的项目背景、目的和整体情况...\nExample: 本次采购用于新生产线扩建项目，预计2025年Q1投产。"
                  className="mt-2"
                  rows={3}
                />
              </div>
              
              <div>
                <Label>Technical & Commercial Requirements <span className="text-slate-400">(Optional)</span></Label>
                <Textarea
                  value={formData.special_instructions}
                  onChange={(e) => setFormData({ ...formData, special_instructions: e.target.value })}
                  placeholder="请列出具体的技术要求、质量标准、商务条款、包装运输要求等...\nExample:\n1. 所有设备必须符合CE认证标准\n2. 需提供中文操作手册和培训\n3. 质保期不少于2年\n4. 付款方式：30%预付，70%到货后付款"
                  className="mt-2"
                  rows={5}
                />
              </div>
            </CardContent>
          </Card>

          {/* Supporting Documents */}
          <Card>
            <CardHeader>
              <CardTitle>Supporting Documents</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => {
                  if (!selectedProjectId) {
                    toast({
                      variant: "destructive",
                      title: "提示",
                      description: "请先选择项目",
                    });
                    return;
                  }
                  
                  // 跳转到网盘选择文件
                  const url = `/files?mode=select&project_id=${selectedProjectId}&return_url=${encodeURIComponent(`/rfqs/${rfqId}/edit`)}`;
                  window.location.href = url;
                }}
                disabled={!selectedProjectId}
              >
                <Upload className="h-4 w-4 mr-2" />
                Select Files from Disk
              </Button>

              {uploadedFiles.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium mb-3">Attached Files ({uploadedFiles.length})</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {uploadedFiles.map((file, index) => (
                      <div 
                        key={file.id || index} 
                        className="group relative flex flex-col p-4 rounded-xl border-0 bg-gradient-to-br from-background to-muted/30 hover:from-primary/5 hover:to-accent/20 hover:shadow-lg hover:scale-[1.03] transition-all duration-200"
                      >
                        {/* 文件图标 */}
                        <div className="flex justify-center mb-3">
                          <div className="p-3 rounded-2xl bg-gradient-to-br from-accent/60 to-accent/30 group-hover:from-primary/20 group-hover:to-accent/40 transition-all">
                            {getFileIcon(file.name)}
                          </div>
                        </div>

                        {/* 文件名 */}
                        <p className="font-medium text-sm text-center truncate mb-2" title={file.name}>
                          {file.name}
                        </p>

                        {/* 文件信息 */}
                        <div className="text-xs text-muted-foreground text-center space-y-1">
                          <div>{formatFileSize(file.size)}</div>
                          <div>{formatDate()}</div>
                          <Badge variant="outline" className="text-xs">
                            {getDocumentType(file.name)}
                          </Badge>
                        </div>

                        {/* 删除按钮 */}
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="secondary"
                            size="icon"
                            className="h-8 w-8 rounded-xl shadow-md hover:shadow-lg"
                            onClick={() => {
                              setUploadedFiles(prev => prev.filter((_, i) => i !== index));
                              toast({
                                title: "文件已移除",
                                description: `${file.name} 已从附件列表中移除`,
                              });
                            }}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(`/rfqs/${rfqId}`)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={loading || !selectedProjectId}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                'Update RFQ'
              )}
            </Button>
          </div>

          {/* Product Select Dialog */}
          <ProductSelectDialog
            open={productDialogOpen}
            onOpenChange={setProductDialogOpen}
            onSelectProducts={handleSelectProducts}
            projectId={selectedProjectId}
            excludeItems={items}
          />
        </div>
      </div>
    </MainLayout>
  );
}

export default function EditRFQPage() {
  return (
    <Suspense fallback={
      <MainLayout>
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">Edit Request for Quotation</h1>
          </div>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </div>
      </MainLayout>
    }>
      <EditRFQPageContent />
    </Suspense>
  );
}
