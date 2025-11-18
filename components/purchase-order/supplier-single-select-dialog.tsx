'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

export interface Supplier {
  id: string;
  name: string;
  name_cn?: string;
  supplier_number?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
}

interface SupplierSingleSelectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectSupplier: (supplier: Supplier) => void;
  selectedSupplierId?: string;
  title?: string;
  description?: string;
}

export function SupplierSingleSelectDialog({
  open,
  onOpenChange,
  onSelectSupplier,
  selectedSupplierId,
  title = "选择供应商",
  description = "为此采购订单选择一个供应商",
}: SupplierSingleSelectDialogProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(false);

  // Load suppliers
  useEffect(() => {
    const loadSuppliers = async () => {
      if (!open) return;
      
      setLoading(true);
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('suppliers')
          .select('id, name, name_cn, supplier_number, email, phone, address, city, country')
          .order('name');
        
        if (error) {
          console.error('Supabase error details:', {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code,
          });
          throw error;
        }
        setSuppliers(data || []);
      } catch (error: any) {
        console.error('Error loading suppliers:', error?.message || error);
      } finally {
        setLoading(false);
      }
    };
    
    loadSuppliers();
  }, [open]);

  // Filter suppliers based on search term
  const filteredSuppliers = suppliers.filter(supplier => 
    supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (supplier.name_cn && supplier.name_cn.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (supplier.supplier_number && supplier.supplier_number.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (supplier.email && supplier.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleSelect = (supplier: Supplier) => {
    onSelectSupplier(supplier);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索供应商名称、编号或邮箱..."
              className="pl-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Stats */}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {filteredSuppliers.length === suppliers.length
                ? `共 ${suppliers.length} 个供应商`
                : `找到 ${filteredSuppliers.length} / ${suppliers.length} 个供应商`}
            </span>
          </div>

          {/* Supplier List */}
          <ScrollArea className="h-96 rounded-md border">
            {loading ? (
              <div className="p-8 text-center text-muted-foreground">
                加载中...
              </div>
            ) : filteredSuppliers.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                {searchTerm ? '未找到匹配的供应商' : '暂无供应商'}
              </div>
            ) : (
              <div className="divide-y">
                {filteredSuppliers.map((supplier) => {
                  const isSelected = supplier.id === selectedSupplierId;
                  return (
                    <div
                      key={supplier.id}
                      className={cn(
                        'p-4 hover:bg-accent cursor-pointer transition-colors',
                        isSelected && 'bg-accent/50'
                      )}
                      onClick={() => handleSelect(supplier)}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <div className="font-medium">
                            {supplier.name_cn || supplier.name}
                            {supplier.name_cn && (
                              <span className="text-muted-foreground ml-2 text-sm font-normal">
                                {supplier.name}
                              </span>
                            )}
                          </div>
                          {isSelected && (
                            <span className="text-xs text-primary font-medium">
                              已选择
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground space-y-0.5">
                          {supplier.supplier_number && (
                            <div>编号: {supplier.supplier_number}</div>
                          )}
                          {supplier.email && (
                            <div>邮箱: {supplier.email}</div>
                          )}
                          {supplier.phone && (
                            <div>电话: {supplier.phone}</div>
                          )}
                          {(supplier.address || supplier.city || supplier.country) && (
                            <div>
                              地址: {[supplier.address, supplier.city, supplier.country].filter(Boolean).join(', ')}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              取消
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
