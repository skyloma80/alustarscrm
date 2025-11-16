'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Search, Package, Info } from 'lucide-react';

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
  currency?: string;
  moq?: number;
  project_id?: string;
  product_categories?: {
    name: string;
  };
}

interface ProductImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  onImportComplete: () => void;
}

export function ProductImportDialog({
  open,
  onOpenChange,
  projectId,
  onImportComplete,
}: ProductImportDialogProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (open) {
      loadProducts();
    }
  }, [open]);

  const loadProducts = async () => {
    setLoading(true);
    try {
      // 加载所有激活的产品
      const res = await fetch('/api/products?status=Active');
      if (res.ok) {
        const allProducts = await res.json();
        
        // 查询已关联到当前项目的产品
        const projectRes = await fetch(`/api/products?project_id=${projectId}`);
        const projectProducts = projectRes.ok ? await projectRes.json() : [];
        const projectProductIds = new Set(projectProducts.map((p: Product) => p.id));
        
        // 过滤掉已在当前项目中的产品
        const availableProducts = allProducts.filter((p: Product) => 
          !projectProductIds.has(p.id)
        );
        setProducts(availableProducts);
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

  const handleToggleProduct = (productId: string) => {
    const newSelected = new Set(selectedProducts);
    if (newSelected.has(productId)) {
      newSelected.delete(productId);
    } else {
      newSelected.add(productId);
    }
    setSelectedProducts(newSelected);
  };

  const handleImport = async () => {
    if (selectedProducts.size === 0) return;

    setImporting(true);
    try {
      // 使用新的多对多关系表API
      const promises = Array.from(selectedProducts).map(async (productId) => {
        const res = await fetch('/api/products-projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            product_id: productId,
            project_id: projectId 
          }),
        });
        if (!res.ok && res.status !== 409) { // 409是已存在的情况，可以忽略
          throw new Error(`Failed to import product ${productId}`);
        }
        return res.json();
      });

      await Promise.all(promises);
      
      // 成功后关闭对话框并刷新列表
      setSelectedProducts(new Set());
      onImportComplete();
      onOpenChange(false);
    } catch (error) {
      console.error('Error importing products:', error);
      alert('Failed to import some products. Please try again.');
    } finally {
      setImporting(false);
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Import Products from Library
          </DialogTitle>
          <DialogDescription>
            Select products from your library to add to this project. Selected products will be linked to the project.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Info Banner */}
          <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
            <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5" />
            <div className="text-sm text-blue-900 dark:text-blue-100">
              <p className="font-medium mb-1">Import from Product Library</p>
              <p className="text-xs text-blue-700 dark:text-blue-300">
                Products already linked to this project are not shown. A product can belong to multiple projects simultaneously.
              </p>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search by product name, SKU, or part number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Product List */}
          <div className="border rounded-lg max-h-96 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Package className="h-12 w-12 mx-auto mb-4 text-slate-300" />
                <p className="text-lg font-medium mb-1">
                  {searchTerm ? 'No products found' : 'No available products'}
                </p>
                <p className="text-sm">
                  {searchTerm 
                    ? 'Try adjusting your search terms' 
                    : 'All products are already linked to this project or create new products first'
                  }
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-start gap-3 p-4 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    onClick={() => handleToggleProduct(product.id)}
                  >
                    <Checkbox
                      checked={selectedProducts.has(product.id)}
                      onCheckedChange={() => handleToggleProduct(product.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <h4 className="font-medium text-sm">{product.name}</h4>
                          {product.name_cn && (
                            <p className="text-xs text-slate-500">{product.name_cn}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {product.product_categories && (
                            <Badge variant="outline" className="text-xs">
                              {product.product_categories.name}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                        <span className="font-mono">SKU: {product.sku}</span>
                        {product.part_number && <span>P/N: {product.part_number}</span>}
                        <span>Unit: {product.unit}</span>
                        {product.moq && <span>MOQ: {product.moq}</span>}
                        {(product.price_with_tax || product.price_without_tax) && (
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {formatPrice(product.price_with_tax || product.price_without_tax, product.currency)}
                          </span>
                        )}
                      </div>
                      {product.description && (
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                          {product.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={importing}>
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            disabled={selectedProducts.size === 0 || importing}
          >
            {importing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Importing...
              </>
            ) : (
              <>Import {selectedProducts.size} Product{selectedProducts.size !== 1 ? 's' : ''}</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
