'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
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
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar,
  X,
  ChevronDown,
  Plus,
  Upload,
  FileText,
  Trash2,
  Package,
  Loader2,
  Paperclip
} from 'lucide-react';
import { RFQItem, Supplier } from '@/lib/types/rfq';
import { MainLayout } from '@/components/layout/main-layout';
import { ProductSelectDialog } from '@/components/rfq/product-select-dialog';
import { SupplierSelectDialog } from '@/components/rfq/supplier-select-dialog';
import { DocumentSelectDialog } from '@/components/rfq/document-select-dialog';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';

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

function NewRFQPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlProjectId = searchParams?.get('project_id');

  const [loading, setLoading] = useState(false);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(urlProjectId || '');
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    description: '',
    issue_date: new Date().toISOString().split('T')[0],
    response_deadline: '',
    required_by_date: '',
    expected_delivery_date: '',
    currency: 'CNY',
    incoterm: 'FOB',
    payment_terms: '',
    port_of_loading: '',
    port_of_destination: '',
    special_instructions: '',
  });

  const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>([]);
  const [items, setItems] = useState<RFQItem[]>([]);
  
  // File and document state
  const [uploadedFiles, setUploadedFiles] = useState<Array<{
    id: string;
    name: string;
    path: string;
    size: number;
    type: string;
  }>>([]);
  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([]);
  const [availableDocuments, setAvailableDocuments] = useState<Array<{
    id: string;
    name: string;
    size: number;
    path: string;
    created_at: string;
    type: string;
  }>>([]);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  // Load projects
  useEffect(() => {
    const loadProjects = async () => {
      setProjectsLoading(true);
      try {
        const res = await fetch('/api/projects');
        if (res.ok) {
          const data = await res.json();
          console.log('Projects loaded:', data.length, data);
          setProjects(data);
        } else {
          const error = await res.json();
          console.error('Failed to load projects:', error);
          alert('Failed to load projects. Please check console for details.');
        }
      } catch (error) {
        console.error('Error loading projects:', error);
        alert('Error loading projects: ' + (error as Error).message);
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

    loadSuppliers();
  }, [selectedProjectId]);

  // 供应商选择弹窗时，候选供应商排除已选
  const availableSuppliers = suppliers.filter(s => !selectedSuppliers.includes(s.id));
  // 产品选择弹窗时，候选产品排除已选
  // 假设 products 变量存在，若需产品弹窗前处理，需传递过滤后的可选产品

  // 产品选择后，items 去重（按 product_name+sku 判断唯一）
  const handleSelectProducts = (selectedItems: RFQItem[]) => {
    // 合并后去重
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

  // File upload handler
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0 || !selectedProjectId) return;

    // 允许的文件扩展名白名单
    const allowedExtensions = [
      // 文档
      'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv',
      // 图片
      'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg', 'tiff',
      // CAD/3D
      'dwg', 'stp', 'step',
      // 压缩包
      'zip', 'rar', '7z'
    ];

    setUploading(true);
    const supabase = createClient();

    try {
      const rejectedFiles: string[] = [];
      const uploadPromises = Array.from(files).map(async (file) => {
        // 检查文件扩展名
        const fileExt = file.name.split('.').pop()?.toLowerCase();
        if (!fileExt || !allowedExtensions.includes(fileExt)) {
          rejectedFiles.push(file.name);
          return null;
        }

        const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
        const filePath = `rfq_attachments/${selectedProjectId}/${fileName}`;

        // Upload file to storage
        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(filePath, file);

        if (uploadError) {
          console.error('Error uploading file:', uploadError);
          throw uploadError;
        }

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('documents')
          .getPublicUrl(filePath);

        return {
          id: filePath,
          name: file.name,
          path: filePath,
          url: publicUrl,
          size: file.size,
          type: file.type
        };
      });

      const results = await Promise.all(uploadPromises);
      const uploadedFiles = results.filter((file): file is NonNullable<typeof file> => file !== null);
      setUploadedFiles(prev => [...prev, ...uploadedFiles]);
      
      // 显示上传结果
      if (uploadedFiles.length > 0) {
        toast({
          title: '文件上传成功',
          description: `已上传 ${uploadedFiles.length} 个文件`,
        });
      }
      
      // 如果有被拒绝的文件，显示警告
      if (rejectedFiles.length > 0) {
        toast({
          title: '部分文件被拒绝',
          description: `不支持的文件类型: ${rejectedFiles.join(', ')}`,
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('上传文件时出错:', error);
      toast({
        title: '上传失败',
        description: error instanceof Error ? error.message : '上传文件时出错',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
      // Reset file input to allow re-uploading the same file
      if (event.target) {
        event.target.value = '';
      }
    }
  };

  // 处理删除文件
  const handleRemoveFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // 处理选择项目文档
  const handleSelectDocuments = (documentIds: string[]) => {
    setSelectedDocumentIds(documentIds);
    
    // 获取选中的文档信息
    const selectedDocuments = availableDocuments.filter(doc => 
      documentIds.includes(doc.id)
    ).map(doc => ({
      id: doc.id,
      name: doc.name,
      path: doc.path,
      size: doc.size,
      type: doc.type || 'application/octet-stream'
    }));
    
    // 更新上传的文件列表
    setUploadedFiles(prev => {
      // 过滤掉已取消选择的文档
      const filtered = prev.filter(file => 
        !file.id || documentIds.includes(file.id)
      );
      
      // 添加新选择的文档
      const newDocuments = selectedDocuments.filter(doc => 
        !prev.some(file => file.id === doc.id)
      );
      
      return [...filtered, ...newDocuments];
    });
  };

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Load available documents when project changes
  useEffect(() => {
    if (!selectedProjectId) return;

    const loadProjectDocuments = async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('files')
          .select('*')
          .eq('ref_id', selectedProjectId)
          .eq('scope', 'project');
        
        if (error) throw error;
        setAvailableDocuments(data || []);
      } catch (error) {
        console.error('Error loading project documents:', error);
      }
    };

    loadProjectDocuments();
  }, [selectedProjectId]);

  // 将所有上传/选择的附件，统一整理为后端要求的附件格式 [{name, path, type, content}]
  async function getStandardAttachments(files: (AttachmentFile | {
    id: string;
    name: string;
    size: number;
    path: string;
    created_at: string;
    type: string;
    url?: string;
    content?: ArrayBuffer;
  })[]): Promise<Array<{
    name: string;
    path: string;
    type: string;
    size: number;
    content?: Buffer;
  }>> {
    console.log('原始附件数据:', files);
    
    // 处理每个文件，下载内容
    const attachments = await Promise.all((files || []).map(async (file) => {
      try {
        let fileContent = 'content' in file ? file.content : undefined;
        
        // 如果没有内容但有URL，则下载文件内容
        if (!fileContent && (file.url || file.path)) {
          const fileUrl = file.url || `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/documents/${file.path}`;
          console.log(`正在下载文件: ${fileUrl}`);
          
          const response = await fetch(fileUrl);
          if (!response.ok) {
            throw new Error(`下载文件失败: ${response.status} ${response.statusText}`);
          }
          
          fileContent = await response.arrayBuffer();
          console.log(`文件下载成功: ${file.name}, 大小: ${fileContent.byteLength} 字节`);
        }
        
        const attachment = {
          name: file.name || '',
          path: file.path || '',
          type: file.type || 'application/octet-stream',
          size: file.size || 0,
          ...(fileContent ? { content: Buffer.from(fileContent) } : {})
        };
        
        console.log('处理后的附件:', {
          ...attachment,
          content: fileContent ? `[Buffer ${fileContent.byteLength} bytes]` : 'No content'
        });
        
        return attachment;
      } catch (error) {
        console.error(`处理文件 ${file.name} 时出错:`, error);
        return null;
      }
    }));
    
    // 过滤掉处理失败的文件
    const validAttachments = attachments.filter((att): att is NonNullable<typeof att> => {
      const isValid = Boolean(att !== null && att.name && (att.path || ('content' in att && att.content)) && att.type);
      if (!isValid) {
        console.warn('无效的附件数据，将被过滤:', att);
      }
      return isValid;
    });
    
    console.log('最终有效的附件列表:', validAttachments.map(a => ({
      ...a,
      content: 'content' in a ? `[Buffer ${a.content?.length || 0} bytes]` : 'No content'
    })));
    
    return validAttachments;
  }

  // Handle form submission
  const handleSubmit = async (status: 'draft' | 'sent') => {
    if (!selectedProjectId) {
      alert('请选择一个项目');
      return;
    }

    if (!formData.response_deadline) {
      alert('请设置回复截止日期');
      return;
    }

    if (status === 'sent' && selectedSuppliers.length === 0) {
      alert('请至少选择一个供应商');
      return;
    }

    if (items.some(item => !item.product_name || !item.quantity)) {
      alert('请填写所有必填项');
      return;
    }

    setLoading(true);
    try {
      // 自动生成 RFQ Title
      const selectedProject = projects.find(p => p.id === selectedProjectId);
      const autoTitle = selectedProject 
        ? `RFQ for ${selectedProject.project_number} - ${selectedProject.name}`
        : `RFQ-${new Date().getTime()}`;
      
      // 准备 FormData
      const formDataObj = new FormData();
      
      // 添加基本表单数据
      formDataObj.append('project_id', selectedProjectId);
      formDataObj.append('status', status);
      formDataObj.append('title', autoTitle);
      if (formData.description) formDataObj.append('description', formData.description);
      formDataObj.append('issue_date', formData.issue_date);
      formDataObj.append('response_deadline', formData.response_deadline);
      if (formData.required_by_date) formDataObj.append('required_by_date', formData.required_by_date);
      if (formData.expected_delivery_date) formDataObj.append('expected_delivery_date', formData.expected_delivery_date);
      formDataObj.append('currency', formData.currency);
      if (formData.incoterm) formDataObj.append('incoterm', formData.incoterm);
      if (formData.payment_terms) formDataObj.append('payment_terms', formData.payment_terms);
      if (formData.port_of_loading) formDataObj.append('port_of_loading', formData.port_of_loading);
      if (formData.port_of_destination) formDataObj.append('port_of_destination', formData.port_of_destination);
      if (formData.special_instructions) formDataObj.append('special_instructions', formData.special_instructions);
      
      // 添加供应商
      selectedSuppliers.forEach(id => {
        formDataObj.append('supplier_ids[]', id);
      });
      
      // 添加项目（包含完整的产品信息）
      items.forEach((item, index) => {
        formDataObj.append(`items[${index}][product_name]`, item.product_name);
        formDataObj.append(`items[${index}][product_name_cn]`, item.product_name_cn || '');
        formDataObj.append(`items[${index}][description]`, item.description || '');
        formDataObj.append(`items[${index}][sku]`, item.sku || '');
        formDataObj.append(`items[${index}][part_number]`, item.part_number || '');
        formDataObj.append(`items[${index}][quantity]`, item.quantity.toString());
        formDataObj.append(`items[${index}][unit]`, item.unit || 'PCS');
        formDataObj.append(`items[${index}][target_price]`, item.target_price?.toString() || '');
        formDataObj.append(`items[${index}][currency]`, item.currency || formData.currency || 'CNY');
        formDataObj.append(`items[${index}][remarks]`, item.remarks || '');
      });
      
      // 添加附件
      const localFiles: File[] = [];
      const supabaseFiles: Array<{
        id: string;
        name: string;
        path: string;
        size: number;
        type: string;
      }> = [];
      
      uploadedFiles.forEach((file, index) => {
        // 如果是本地文件（有 file 属性）
        if ('file' in file && file.file instanceof File) {
          localFiles.push(file.file);
        }
        // 如果是 Supabase 文件
        else if (file.path) {
          supabaseFiles.push({
            id: file.id,
            name: file.name,
            path: file.path,
            size: file.size,
            type: file.type || 'application/octet-stream'
          });
        }
      });

      // 添加本地文件
      localFiles.forEach(file => {
        formDataObj.append('files', file);
      });

      // 添加 Supabase 文件（统一为一个数组）
      if (supabaseFiles.length > 0) {
        const blob = new Blob([JSON.stringify(supabaseFiles)], { type: 'application/json' });
        formDataObj.append('supabaseFiles', blob, 'files.json');
      }
      
      // 🔍 LOG: 前端表单数据
      console.log('\n========== 前端提交的表单数据 ==========');
      console.log('基本信息:', {
        title: formDataObj.get('title'),
        project_id: formDataObj.get('project_id'),
        status: formDataObj.get('status')
      });
      console.log('产品明细数量:', items.length);
      console.log('产品明细内容:');
      items.forEach((item, idx) => {
        console.log(`  [${idx + 1}] ${item.product_name}`);
        console.log(`      - SKU: ${item.sku || '(空)'}`);
        console.log(`      - Part Number: ${item.part_number || '(空)'}`);
        console.log(`      - 数量: ${item.quantity} ${item.unit}`);
      });
      console.log('==========================================\n');
      
      // 发送请求
      const res = await fetch('/api/rfqs', {
        method: 'POST',
        body: formDataObj,
        // 不要手动设置 Content-Type，让浏览器自动设置正确的 boundary
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || '创建RFQ失败');
      }

      const data = await res.json();
      router.push(`/rfqs/${data.id}`);
    } catch (error) {
      console.error('创建RFQ时出错:', error);
      alert(error instanceof Error ? error.message : '创建RFQ失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Create Request for Quotation</h1>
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
                        <div className="py-6 text-center text-sm text-slate-500">
                          Loading...
                        </div>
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
                  {!projectsLoading && projects.length === 0 && (
                    <p className="text-xs text-amber-600 mt-1">
                      ⚠️ You need to create a project before creating an RFQ.
                    </p>
                  )}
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
                  <Label>Issue Date</Label>
                  <Input
                    type="date"
                    value={formData.issue_date}
                    onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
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
                  <Label>Required By Date <span className="text-slate-400">(Optional)</span></Label>
                  <Input
                    type="date"
                    value={formData.required_by_date}
                    onChange={(e) => setFormData({ ...formData, required_by_date: e.target.value })}
                    placeholder="When you need the items"
                  />
                  <p className="text-xs text-slate-500 mt-1">When you need the products delivered</p>
                </div>
                <div>
                  <Label>Expected Delivery Date <span className="text-slate-400">(Optional)</span></Label>
                  <Input
                    type="date"
                    value={formData.expected_delivery_date}
                    onChange={(e) => setFormData({ ...formData, expected_delivery_date: e.target.value })}
                    placeholder="Expected delivery date"
                  />
                </div>
                <div className="sm:col-span-3">
                  <Label>Description <span className="text-slate-400">(Optional)</span></Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Additional description or notes about this RFQ..."
                    rows={2}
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
                {/* 供应商选择弹窗，过滤掉已选，避免重复 */}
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
                <div className="mt-4">
                  <h4 className="text-sm font-medium mb-2">Selected Suppliers ({selectedSuppliers.length})</h4>
                  <ScrollArea className="max-h-40 overflow-y-auto rounded-md border p-2">
                    <div className="space-y-2">
                      {selectedSuppliers.map(supplierId => {
                        const supplier = suppliers.find(s => s.id === supplierId);
                        return supplier ? (
                          <div 
                            key={supplierId} 
                            className="flex items-center justify-between rounded-md border p-3 text-sm"
                          >
                            <div>
                              <div className="font-medium">
                                {supplier.name_cn || supplier.name}
                                {supplier.name_cn && (
                                  <span className="text-muted-foreground ml-2">
                                    {supplier.name}
                                  </span>
                                )}
                              </div>
                              <div className="text-muted-foreground text-xs">
                                {supplier.supplier_number}
                                {supplier.email && ` • ${supplier.email}`}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveSupplier(supplierId);
                              }}
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ) : null;
                      })}
                    </div>
                  </ScrollArea>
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
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value))}
                              className="w-20"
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
                        <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">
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

          {/* Special Instructions */}
          <Card>
            <CardContent className="pt-6">
              <Label>Special Instructions / Terms</Label>
              <Textarea
                value={formData.special_instructions}
                onChange={(e) => setFormData({ ...formData, special_instructions: e.target.value })}
                placeholder="Enter any special requirements or other instructions..."
                className="mt-2 h-28"
              />
            </CardContent>
          </Card>

          {/* Supporting Documents */}
          <Card>
            <CardHeader>
              <CardTitle>Supporting Documents</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <DocumentSelectDialog
                  projectId={selectedProjectId}
                  selectedDocuments={selectedDocumentIds}
                  onSelect={handleSelectDocuments}
                >
                  <Button
                    variant="outline"
                    className="w-full justify-between"
                    disabled={!selectedProjectId}
                  >
                    <span className="truncate">
                      {selectedDocumentIds.length > 0 
                        ? `${selectedDocumentIds.length} document${selectedDocumentIds.length > 1 ? 's' : ''} selected`
                        : 'Select documents from project...'}
                    </span>
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </DocumentSelectDialog>

                <div className="border-2 border-dashed rounded-lg p-6 text-center">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Upload className="h-10 w-10 text-muted-foreground" />
                    <div className="text-sm text-muted-foreground">
                      <label
                        htmlFor="file-upload"
                        className="relative cursor-pointer rounded-md font-medium text-primary hover:text-primary/80 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-primary"
                      >
                        <span>Or upload new files</span>
                        <input
                          id="file-upload"
                          name="file-upload"
                          type="file"
                          className="sr-only"
                          multiple
                          onChange={handleFileUpload}
                          disabled={uploading || !selectedProjectId}
                        />
                      </label>
                      <p className="pl-1">and they'll be added to project documents</p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      PDF, DOCX, XLSX up to 10MB
                    </p>
                  </div>
                </div>
              </div>

              {uploadedFiles.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium mb-2">Attached Files ({uploadedFiles.length})</h4>
                  <div className="space-y-2">
                    {uploadedFiles.map((file, index) => (
                      <div key={file.id || index} className="flex items-center justify-between p-2 border rounded-md">
                        <div className="flex items-center space-x-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm truncate max-w-xs">{file.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {(file.size / 1024).toFixed(1)} KB
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => {
                            // Remove from selected documents if it's a project document
                            if (file.id) {
                              setSelectedDocumentIds(prev => 
                                prev.filter(id => id !== file.id)
                              );
                            } else {
                              // Otherwise, remove from uploaded files
                              handleRemoveFile(index);
                            }
                          }}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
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
              onClick={() => handleSubmit('draft')}
              disabled={loading || !selectedProjectId}
            >
              Save as Draft
            </Button>
            <Button
              type="button"
              onClick={() => handleSubmit('sent')}
              disabled={loading || !selectedProjectId || selectedSuppliers.length === 0}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                'Send to Suppliers'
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

export default function NewRFQPage() {
  return (
    <Suspense fallback={
      <MainLayout>
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">Create Request for Quotation</h1>
          </div>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </div>
      </MainLayout>
    }>
      <NewRFQPageContent />
    </Suspense>
  );
}
