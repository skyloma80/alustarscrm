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
  Paperclip,
  ArrowLeft,
  File,
  FileImage,
  FileArchive,
  FileCode,
  FileSpreadsheet,
  Presentation
} from 'lucide-react';
import { RFQItem, Supplier } from '@/lib/types/rfq';
import { MainLayout } from '@/components/layout/main-layout';
import { ProductSelectDialog } from '@/components/rfq/product-select-dialog';
import { SupplierSelectDialog } from '@/components/rfq/supplier-select-dialog';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { FilePickerDialog } from '@/components/files/file-picker-dialog';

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
    title: '',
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
  const [filePickerOpen, setFilePickerOpen] = useState(false);
  const { toast } = useToast();

  // 从 sessionStorage 恢复表单状态和读取网盘选中的文件
  useEffect(() => {
    // 1. 恢复表单草稿
    const draftJson = sessionStorage.getItem('rfq_draft')
    if (draftJson) {
      try {
        const draft = JSON.parse(draftJson)
        // 检查草稿是否在 30 分钟内
        if (Date.now() - draft.timestamp < 30 * 60 * 1000) {
          setFormData(draft.formData)
          setSelectedProjectId(draft.selectedProjectId)
          setSelectedSuppliers(draft.selectedSuppliers)
          setItems(draft.items)
          setUploadedFiles(draft.uploadedFiles)
          // selectedDocumentIds removed
          
          toast({
            title: 'Draft restored',
            description: 'Your form data has been restored',
          })
        }
        // 清除草稿
        sessionStorage.removeItem('rfq_draft')
      } catch (error) {
        console.error('Failed to restore draft:', error)
      }
    }
    
    // 2. 读取网盘选中的文件
    const selectedFilesJson = sessionStorage.getItem('selected_files')
    if (selectedFilesJson) {
      try {
        const selectedFiles = JSON.parse(selectedFilesJson)
        
        console.log('📥 接收到的文件:', {
          count: selectedFiles.length,
          files: selectedFiles
        })
        
        // 添加到上传文件列表
        setUploadedFiles(prev => [...prev, ...selectedFiles.map((f: any) => ({
          id: f.id,
          name: f.name,
          path: f.path,
          size: f.size,
          type: f.type,
        }))])
        // 清除 sessionStorage
        sessionStorage.removeItem('selected_files')
        
        toast({
          title: 'Files added',
          description: `${selectedFiles.length} file(s) added from disk`,
        })
      } catch (error) {
        console.error('Failed to parse selected files:', error)
      }
    }
  }, [])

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

  // 从网盘选择文件
  const handleSelectFilesFromDisk = (files: Array<{
    id: string;
    name: string;
    path: string;
    size: number;
    type: string;
  }>) => {
    setUploadedFiles(prev => [...prev, ...files]);
    toast({
      title: '文件已添加',
      description: `已从网盘添加 ${files.length} 个文件`,
    });
  };

  // 处理删除文件
  const handleRemoveFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };


  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Get file icon based on file extension
  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase()
    
    if (ext === 'pdf') {
      return <FileText className="h-6 w-6 text-red-500" />
    }
    if (['doc', 'docx'].includes(ext || '')) {
      return <FileText className="h-6 w-6 text-blue-600" />
    }
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) {
      return <FileSpreadsheet className="h-6 w-6 text-green-600" />
    }
    if (['ppt', 'pptx'].includes(ext || '')) {
      return <Presentation className="h-6 w-6 text-orange-600" />
    }
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(ext || '')) {
      return <FileImage className="h-6 w-6 text-purple-500" />
    }
    if (['zip', 'rar', '7z'].includes(ext || '')) {
      return <FileArchive className="h-6 w-6 text-amber-600" />
    }
    if (['dwg', 'dxf', 'stp', 'step', 'igs', 'iges'].includes(ext || '')) {
      return <FileCode className="h-6 w-6 text-cyan-600" />
    }
    return <File className="h-6 w-6 text-gray-500" />
  };

  // Get document type based on file extension
  const getDocumentType = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase()
    if (['pdf', 'doc', 'docx'].includes(ext || '')) return 'document'
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) return 'spreadsheet'
    if (['ppt', 'pptx'].includes(ext || '')) return 'presentation'
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(ext || '')) return 'image'
    if (['zip', 'rar', '7z'].includes(ext || '')) return 'archive'
    if (['dwg', 'dxf', 'stp', 'step', 'igs', 'iges'].includes(ext || '')) return 'drawing'
    return 'general'
  };

  // Format date
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return new Date().toLocaleDateString('zh-CN')
    const date = new Date(dateStr)
    return date.toLocaleDateString('zh-CN')
  };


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
      // 准备 FormData
      const formDataObj = new FormData();
      
      // 添加基本表单数据
      formDataObj.append('project_id', selectedProjectId);
      formDataObj.append('status', status);
      formDataObj.append('title', formData.title || 'Untitled RFQ');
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
      
      // 如果是发送状态，调用统一的send API
      if (status === 'sent' && data.id) {
        console.log('📧 创建后发送邮件: POST /api/rfqs/' + data.id + '/send');
        try {
          const sendRes = await fetch(`/api/rfqs/${data.id}/send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
          });
          
          if (sendRes.ok) {
            const sendResult = await sendRes.json();
            console.log('✅ 邮件发送结果:', sendResult);
            
            // 显示成功消息
            toast({
              title: "✅ 发送成功",
              description: sendResult.message || `已成功发送 ${sendResult.summary?.success || 0} 封邮件`,
            });
          } else {
            const errorData = await sendRes.json().catch(() => ({}));
            console.error('❌ 邮件发送失败:', errorData);
            
            // 显示失败消息但不阻止跳转
            toast({
              variant: "destructive",
              title: "⚠️ 邮件发送失败",
              description: errorData.error || '部分或全部邮件发送失败，请在详情页重新发送',
            });
          }
        } catch (sendError: any) {
          console.error('❌ 调用send API失败:', sendError);
          
          toast({
            variant: "destructive",
            title: "⚠️ 邮件发送异常",
            description: sendError.message || '发送邮件时发生异常，请在详情页重新发送',
          });
        }
      }
      
      // 如果来自项目页面，返回项目页面；否则跳转到 RFQ 详情页
      if (urlProjectId) {
        router.push(`/projects/${urlProjectId}?tab=rfqs`);
      } else {
        router.push(`/rfqs/${data.id}`);
      }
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
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (selectedProjectId) {
                router.push(`/projects/${selectedProjectId}?tab=rfqs`)
              } else {
                router.push('/rfqs')
              }
            }}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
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
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => {
                  if (!selectedProjectId) return
                  
                  // 保存当前表单状态到 sessionStorage
                  const currentState = {
                    formData,
                    selectedProjectId,
                    selectedSuppliers,
                    items,
                    uploadedFiles,
                    timestamp: Date.now()
                  }
                  sessionStorage.setItem('rfq_draft', JSON.stringify(currentState))
                  
                  // 跳转到网盘，带上选择模式参数
                  const url = `/files?mode=select&project_id=${selectedProjectId}&return_url=${encodeURIComponent(window.location.pathname + (urlProjectId ? `?project_id=${urlProjectId}` : ''))}`
                  window.location.href = url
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
                              setUploadedFiles(prev => prev.filter((_, i) => i !== index))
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
