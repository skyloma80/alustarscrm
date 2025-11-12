'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

export interface Supplier {
  id: string;
  name: string;
  name_cn?: string;
  supplier_number: string;
  email?: string;
}

interface SupplierSelectDialogProps {
  suppliers: Supplier[];
  selectedSupplierIds: string[];
  onSelect: (supplierIds: string[]) => void;
  children: React.ReactNode;
  disabled?: boolean;
}

export function SupplierSelectDialog({
  suppliers,
  selectedSupplierIds,
  onSelect,
  children,
  disabled = false,
}: SupplierSelectDialogProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>([]);

  // Initialize selected suppliers
  useEffect(() => {
    setSelectedSuppliers(selectedSupplierIds);
  }, [selectedSupplierIds, open]);

  const filteredSuppliers = suppliers.filter(supplier => 
    supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (supplier.name_cn && supplier.name_cn.toLowerCase().includes(searchTerm.toLowerCase())) ||
    supplier.supplier_number.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleSupplier = (supplierId: string) => {
    setSelectedSuppliers(prev =>
      prev.includes(supplierId)
        ? prev.filter(id => id !== supplierId)
        : [...prev, supplierId]
    );
  };

  const handleSave = () => {
    onSelect(selectedSuppliers);
    setOpen(false);
  };

  const selectedCount = selectedSuppliers.length;
  const totalCount = suppliers.length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Select Suppliers</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name or code..."
              className="pl-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{selectedCount} selected</span>
            <span>{filteredSuppliers.length} of {totalCount} suppliers</span>
          </div>

          <ScrollArea className="h-96 rounded-md border">
            <div className="divide-y">
              {filteredSuppliers.map((supplier) => {
                const isSelected = selectedSuppliers.includes(supplier.id);
                return (
                  <div 
                    key={supplier.id}
                    className={cn(
                      'flex items-center p-4 hover:bg-accent cursor-pointer',
                      isSelected && 'bg-accent/50'
                    )}
                    onClick={() => toggleSupplier(supplier.id)}
                  >
                    <div className={cn(
                      'flex items-center justify-center h-5 w-5 rounded-sm border mr-3',
                      isSelected 
                        ? 'bg-primary border-primary text-primary-foreground' 
                        : 'border-muted'
                    )}>
                      {isSelected && <Check className="h-3.5 w-3.5" />}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium">
                        {supplier.name_cn || supplier.name}
                        {supplier.name_cn && (
                          <span className="text-muted-foreground ml-2 text-sm">
                            {supplier.name}
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {supplier.supplier_number}
                        {supplier.email && ` • ${supplier.email}`}
                      </div>
                    </div>
                  </div>
                );
              })}
              {filteredSuppliers.length === 0 && (
                <div className="p-4 text-center text-muted-foreground">
                  No suppliers found
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="flex justify-end gap-3 pt-2">
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button onClick={handleSave}>
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
