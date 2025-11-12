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
import { Search, Package } from 'lucide-react';
import { RFQItem } from '@/lib/types/rfq';

interface Product {
  id: string;
  sku: string;
  part_number?: string;
  name: string;
  name_cn?: string;
  description?: string;
  unit: string;
  moq?: number;
  product_categories?: {
    name: string;
  };
}

interface ProductSelectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectProducts: (items: RFQItem[]) => void;
  projectId?: string;
  excludeItems?: RFQItem[]; // 已选中的产品，用于过滤
}

export function ProductSelectDialog({
  open,
  onOpenChange,
  onSelectProducts,
  projectId,
  excludeItems = [],
}: ProductSelectDialogProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      loadProducts();
    }
  }, [open, projectId]);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const url = new URL('/api/products', window.location.origin);
      if (projectId) {
        url.searchParams.append('project_id', projectId);
      }

      const res = await fetch(url.toString());
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  // 创建已选中产品的ID集合，支持按product_id、sku和product_name匹配
  const excludedProductIds = new Set(excludeItems?.map(item => item.product_id).filter(Boolean));
  const excludedSkus = new Set(excludeItems?.map(item => item.sku).filter(Boolean));
  const excludedNames = new Set(excludeItems?.map(item => item.product_name).filter(Boolean));

  const filteredProducts = products.filter(product => {
    // 过滤掉已选中的产品
    if (excludedProductIds.has(product.id) || 
        excludedSkus.has(product.sku) || 
        excludedNames.has(product.name)) {
      return false;
    }
    
    // 应用搜索过滤
    return product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
           product.part_number?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleToggleProduct = (productId: string) => {
    const newSelected = new Set(selectedProducts);
    if (newSelected.has(productId)) {
      newSelected.delete(productId);
    } else {
      newSelected.add(productId);
    }
    setSelectedProducts(newSelected);
  };

  const handleConfirm = () => {
    const selectedItems: RFQItem[] = products
      .filter(p => selectedProducts.has(p.id))
      .map(p => ({
        product_id: p.id,
        product_name: p.name,
        sku: p.sku,
        part_number: p.part_number || '',
        description: p.description || '',
        quantity: p.moq || 1,
        unit: p.unit || 'pcs',
      }));

    onSelectProducts(selectedItems);
    setSelectedProducts(new Set());
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Select Products from Library
          </DialogTitle>
          <DialogDescription>
            Choose products to add to your RFQ. Selected products will be added to the item list.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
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
                <p className="text-lg font-medium mb-1">No products found</p>
                <p className="text-sm">Try adjusting your search terms</p>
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
                        {product.product_categories && (
                          <span className="text-xs px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded">
                            {product.product_categories.name}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                        <span>SKU: {product.sku}</span>
                        {product.part_number && <span>P/N: {product.part_number}</span>}
                        <span>Unit: {product.unit}</span>
                        {product.moq && <span>MOQ: {product.moq}</span>}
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
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={selectedProducts.size === 0}
          >
            Add {selectedProducts.size} Product{selectedProducts.size !== 1 ? 's' : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
