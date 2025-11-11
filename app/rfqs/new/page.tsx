'use client';

import { useState, useEffect } from 'react';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar,
  X,
  Plus,
  Upload,
  FileText,
  Trash2,
  Package,
  Loader2
} from 'lucide-react';
import { RFQItem, Supplier } from '@/lib/types/rfq';
import { MainLayout } from '@/components/layout/main-layout';
import { ProductSelectDialog } from '@/components/rfq/product-select-dialog';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';

export default function NewRFQPage() {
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
    issue_date: new Date().toISOString().split('T')[0],
    response_deadline: '',
    required_by_date: '',
    currency: 'USD',
    incoterm: 'FOB',
    port_of_loading: '',
    port_of_destination: '',
    special_instructions: '',
  });

  const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>([]);
  const [items, setItems] = useState<RFQItem[]>([{
    product_name: '',
    sku: '',
    part_number: '',
    description: '',
    quantity: 1,
    unit: 'pcs',
  }]);
  
  // File upload state
  const [uploadedFiles, setUploadedFiles] = useState<Array<{
    name: string;
    path: string;
    size: number;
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

  const handleSelectProducts = (selectedItems: RFQItem[]) => {
    setItems([...items, ...selectedItems]);
  };

  const handleImportItems = () => {
    // TODO: 实现Excel/CSV导入功能
    alert('Import functionality will be implemented soon. You can manually add items for now.');
  };

  const handleAddSupplier = (supplierId: string) => {
    if (supplierId && !selectedSuppliers.includes(supplierId)) {
      setSelectedSuppliers([...selectedSuppliers, supplierId]);
    }
  };

  const handleRemoveSupplier = (supplierId: string) => {
    setSelectedSuppliers(selectedSuppliers.filter(id => id !== supplierId));
  };

  const handleAddItem = () => {
    setItems([...items, {
      product_name: '',
      sku: '',
      part_number: '',
      description: '',
      quantity: 1,
      unit: 'pcs',
    }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const handleItemChange = (index: number, field: keyof RFQItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  // File upload handler
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    const supabase = createClient();

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      
      if (userError || !user) {
        throw new Error('Unable to verify current user.');
      }

      for (const file of Array.from(files)) {
        // Validate file size (50MB limit)
        if (file.size > 52428800) {
          toast({
            title: 'File too large',
            description: `${file.name} exceeds 50MB limit`,
            variant: 'destructive',
          });
          continue;
        }

        // Upload to private documents bucket
        const filePath = `rfq/${Date.now()}-${file.name}`;
        const { error: storageError } = await supabase.storage
          .from('documents')  // ✅ Private bucket
          .upload(filePath, file, { cacheControl: '3600', upsert: false });

        if (storageError) {
          throw storageError;
        }

        // Add to uploaded files list
        setUploadedFiles(prev => [
          ...prev,
          {
            name: file.name,
            path: filePath,
            size: file.size,
            type: file.type,
          },
        ]);

        toast({
          title: 'Upload successful',
          description: `${file.name} has been uploaded.`,
        });
      }
    } catch (error) {
      console.error('Failed to upload file:', error);
      toast({
        title: 'Upload failed',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
      // Reset input
      event.target.value = '';
    }
  };

  // Remove uploaded file
  const handleRemoveFile = async (filePath: string) => {
    const supabase = createClient();
    
    try {
      const { error } = await supabase.storage
        .from('documents')
        .remove([filePath]);

      if (error) throw error;

      setUploadedFiles(prev => prev.filter(f => f.path !== filePath));
      toast({
        title: 'File removed',
        description: 'File has been removed successfully.',
      });
    } catch (error) {
      console.error('Failed to remove file:', error);
      toast({
        title: 'Failed to remove file',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };


  const handleSubmit = async (status: 'Draft' | 'Sent') => {
    if (!selectedProjectId) {
      alert('Please select a project');
      return;
    }

    if (!formData.response_deadline) {
      alert('Please set a response deadline');
      return;
    }

    if (selectedSuppliers.length === 0) {
      alert('Please select at least one supplier');
      return;
    }

    if (items.some(item => !item.product_name || !item.quantity)) {
      alert('Please fill in all required fields for items');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/rfqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: selectedProjectId,
          ...formData,
          supplier_ids: selectedSuppliers,
          items,
          status,
          attachments: uploadedFiles,  // Include uploaded files
        }),
      });

      if (!res.ok) throw new Error('Failed to create RFQ');

      const data = await res.json();
      router.push(`/rfqs/${data.id}`);
    } catch (error) {
      console.error('Error creating RFQ:', error);
      alert('Failed to create RFQ');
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
              </div>
            </CardContent>
          </Card>

          {/* Supplier Selection */}
          <Card>
            <CardContent className="pt-6">
              <Label>Select Supplier(s)</Label>
              <Select onValueChange={handleAddSupplier}>
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Search by supplier name or code..." />
                </SelectTrigger>
                <SelectContent>
                  {suppliers.map(supplier => (
                    <SelectItem key={supplier.id} value={supplier.id}>
                      {supplier.name} ({supplier.supplier_number})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {selectedSuppliers.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {selectedSuppliers.map(supplierId => {
                    const supplier = suppliers.find(s => s.id === supplierId);
                    return supplier ? (
                      <Badge key={supplierId} variant="secondary" className="px-3 py-1">
                        {supplier.name}
                        <button
                          onClick={() => handleRemoveSupplier(supplierId)}
                          className="ml-2 hover:text-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ) : null;
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Requested Items */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b">
              <CardTitle>Requested Items</CardTitle>
              <div className="flex gap-3">
                <Button variant="outline" size="sm" onClick={handleImportItems}>
                  <Upload className="h-4 w-4 mr-2" />
                  Import Items
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setProductDialogOpen(true)}
                  disabled={!selectedProjectId}
                >
                  <Package className="h-4 w-4 mr-2" />
                  Select from Library
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b text-xs uppercase bg-slate-50 dark:bg-slate-800/50">
                    <tr>
                      <th className="px-6 py-3 font-medium w-2/5">Item Name/Description</th>
                      <th className="px-6 py-3 font-medium">SKU/Part Number</th>
                      <th className="px-6 py-3 font-medium">Quantity</th>
                      <th className="px-6 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, index) => (
                      <tr key={index} className="border-b">
                        <td className="px-6 py-4">
                          <Input
                            value={item.product_name}
                            onChange={(e) => handleItemChange(index, 'product_name', e.target.value)}
                            placeholder="Enter item name"
                          />
                        </td>
                        <td className="px-6 py-4">
                          <Input
                            value={item.sku || item.part_number || ''}
                            onChange={(e) => handleItemChange(index, 'sku', e.target.value)}
                            placeholder="SKU"
                          />
                        </td>
                        <td className="px-6 py-4">
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value))}
                            className="w-24"
                          />
                        </td>
                        <td className="px-6 py-4">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveItem(index)}
                            disabled={items.length === 1}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-6">
                <Button variant="outline" onClick={handleAddItem}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Item
                </Button>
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
                placeholder="Enter any payment terms, shipping preferences, or other instructions..."
                className="mt-2 h-28"
              />
            </CardContent>
          </Card>

          {/* Attach Documents */}
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-2">
                <Label>Attach Supporting Documents</Label>
                <p className="text-sm text-slate-500">e.g., technical drawings, specifications</p>
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-center w-full">
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800/60">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      {uploading ? (
                        <>
                          <Loader2 className="h-10 w-10 text-slate-400 mb-2 animate-spin" />
                          <p className="text-sm text-slate-500">Uploading...</p>
                        </>
                      ) : (
                        <>
                          <Upload className="h-10 w-10 text-slate-400 mb-2" />
                          <p className="mb-2 text-sm text-slate-500">
                            <span className="font-semibold">Click to upload</span> or drag and drop
                          </p>
                          <p className="text-xs text-slate-500">PDF, DOC, XLSX, PNG, JPG (MAX. 50MB)</p>
                        </>
                      )}
                    </div>
                    <input 
                      type="file" 
                      className="hidden" 
                      multiple
                      onChange={handleFileUpload}
                      disabled={uploading}
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.webp,.zip,.rar,.txt,.csv"
                    />
                  </label>
                </div>

                {/* Uploaded Files List */}
                {uploadedFiles.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-sm font-medium">Uploaded Files ({uploadedFiles.length})</p>
                    <div className="space-y-2">
                      {uploadedFiles.map((file, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg"
                        >
                          <div className="flex items-center gap-3">
                            <FileText className="h-5 w-5 text-slate-400" />
                            <div>
                              <p className="text-sm font-medium">{file.name}</p>
                              <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveFile(file.path)}
                            disabled={uploading}
                          >
                            <X className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => handleSubmit('Draft')}
              disabled={loading}
            >
              Save as Draft
            </Button>
            <Button
              onClick={() => handleSubmit('Sent')}
              disabled={loading}
            >
              Send RFQ
            </Button>
          </div>
        </div>
      </div>

      {/* Product Select Dialog */}
      <ProductSelectDialog
        open={productDialogOpen}
        onOpenChange={setProductDialogOpen}
        onSelectProducts={handleSelectProducts}
        projectId={selectedProjectId}
      />
    </MainLayout>
  );
}
