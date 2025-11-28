'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Plus, 
  Search, 
  Package, 
  Edit, 
  Trash2,
  Download,
  Upload,
  FileSpreadsheet
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ProductImportDialog } from '@/components/project/product-import-dialog';
import { ExcelImportDialog } from '@/components/products/excel-import-dialog';

interface Product {
  id: string;
  sku: string;
  part_number?: string;
  name: string;
  name_cn?: string;
  description?: string;
  unit: string;
  price_with_tax?: number;
  price_without_tax?: number;
  moq?: number;
  currency?: string;
  status: string;
  product_categories?: {
    name: string;
  };
  created_at: string;
}

interface ProductsTabProps {
  projectId: string;
}

export default function ProductsTab({ projectId }: ProductsTabProps) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [excelImportDialogOpen, setExcelImportDialogOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    loadProducts();
  }, [projectId]);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const url = new URL('/api/products', window.location.origin);
      url.searchParams.append('project_id', projectId);
      
      const res = await fetch(url.toString());
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      } else {
        console.error('Failed to load products');
      }
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.part_number?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (productId: string) => {
    if (!confirm('Are you sure you want to remove this product from the project?')) return;

    try {
      const res = await fetch(
        `/api/products-projects?product_id=${productId}&project_id=${projectId}`,
        { method: 'DELETE' }
      );
      
      if (res.ok) {
        // 刷新产品列表
        loadProducts();
      } else {
        const error = await res.json();
        alert(`Failed to remove product: ${error.error}`);
      }
    } catch (error) {
      console.error('Error removing product:', error);
      alert('Failed to remove product from project');
    }
  };

  const handleExportToExcel = async () => {
    setExporting(true);
    try {
      const url = new URL('/api/products/export', window.location.origin);
      url.searchParams.append('project_id', projectId);
      
      const response = await fetch(url.toString());
      
      if (response.ok) {
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `products_project_${projectId}_${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(downloadUrl);
        document.body.removeChild(a);
      } else {
        alert('导出失败，请重试');
      }
    } catch (error) {
      console.error('Error exporting products:', error);
      alert('导出过程中出现错误');
    } finally {
      setExporting(false);
    }
  };

  const formatPrice = (price?: number, currency?: string) => {
    if (!price) return '-';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(price);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              <CardTitle>Project Products</CardTitle>
              <Badge variant="secondary">{products.length}</Badge>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/products/new?project_id=${projectId}`)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add New Product
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setImportDialogOpen(true)}
              >
                <Download className="h-4 w-4 mr-2" />
                Import from Library
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setExcelImportDialogOpen(true)}
              >
                <Upload className="h-4 w-4 mr-2" />
                从Excel导入
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportToExcel}
                disabled={exporting || products.length === 0}
              >
                {exporting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-slate-600 mr-2" />
                    导出中...
                  </>
                ) : (
                  <>
                    <FileSpreadsheet className="h-4 w-4 mr-2" />
                    导出到Excel
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Search */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search products by name, SKU, or part number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Products Table */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 mx-auto mb-4 text-slate-300" />
              <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">
                {searchTerm ? 'No products found' : 'No products yet'}
              </h3>
              <p className="text-sm text-slate-500 mb-4">
                {searchTerm 
                  ? 'Try adjusting your search terms' 
                  : 'Add products to this project to get started'
                }
              </p>
              {!searchTerm && (
                <Button
                  onClick={() => router.push(`/products/new?project_id=${projectId}`)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Product
                </Button>
              )}
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-1/4">Product</TableHead>
                    <TableHead>SKU / Part Number</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>MOQ</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.map((product) => (
                    <TableRow 
                      key={product.id}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                      onClick={() => router.push(`/products/${product.id}`)}
                    >
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{product.name}</span>
                          {product.name_cn && (
                            <span className="text-xs text-slate-500">{product.name_cn}</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col text-sm">
                          <span>{product.sku}</span>
                          {product.part_number && (
                            <span className="text-xs text-slate-500">
                              P/N: {product.part_number}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {product.product_categories ? (
                          <Badge variant="outline">
                            {product.product_categories.name}
                          </Badge>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </TableCell>
                      <TableCell>{product.unit}</TableCell>
                      <TableCell>{product.moq || '-'}</TableCell>
                      <TableCell>{formatPrice(product.price_with_tax, product.currency)}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={product.status === 'Active' ? 'default' : 'secondary'}
                        >
                          {product.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/products/${product.id}/edit`);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(product.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Card */}
      {products.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-slate-500">Total Products</p>
                <p className="text-2xl font-bold">{products.length}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Active</p>
                <p className="text-2xl font-bold text-green-600">
                  {products.filter(p => p.status === 'Active').length}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-500">With Price</p>
                <p className="text-2xl font-bold text-blue-600">
                  {products.filter(p => p.price_with_tax || p.price_without_tax).length}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Categories</p>
                <p className="text-2xl font-bold text-purple-600">
                  {new Set(products.map(p => p.product_categories?.name).filter(Boolean)).size}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Product Import Dialog */}
      <ProductImportDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        projectId={projectId}
        onImportComplete={loadProducts}
      />

      {/* Excel Import Dialog */}
      <ExcelImportDialog
        open={excelImportDialogOpen}
        onOpenChange={setExcelImportDialogOpen}
        projectId={projectId}
        onImportComplete={loadProducts}
      />
    </div>
  );
}
