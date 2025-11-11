'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RFQItem, QuotationItem, SupplierQuotation } from '@/lib/types/rfq';
import { Plus, Trash2, Save } from 'lucide-react';

interface QuotationImportDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (quotation: SupplierQuotation) => Promise<void>;
  supplierName: string;
  rfqItems: RFQItem[];
  existingQuotation?: SupplierQuotation;
}

export function QuotationImportDialog({
  open,
  onClose,
  onSave,
  supplierName,
  rfqItems,
  existingQuotation,
}: QuotationImportDialogProps) {
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<SupplierQuotation>(() => {
    if (existingQuotation) {
      return existingQuotation;
    }
    
    // Initialize with RFQ items
    return {
      total_price: 0,
      currency: 'USD',
      lead_time_days: undefined,
      payment_terms: '',
      shipping_terms: '',
      incoterm: '',
      items: rfqItems.map((rfqItem) => ({
        product_name: rfqItem.product_name,
        sku: rfqItem.sku,
        quantity: rfqItem.quantity,
        unit: rfqItem.unit,
        unit_price: 0,
        total_price: 0,
      })),
      notes: '',
    };
  });

  const handleItemChange = (index: number, field: keyof QuotationItem, value: any) => {
    setFormData((prev) => {
      const newItems = [...prev.items];
      newItems[index] = {
        ...newItems[index],
        [field]: value,
      };

      // Recalculate total_price for the item
      if (field === 'unit_price' || field === 'quantity') {
        const item = newItems[index];
        item.total_price = item.unit_price * item.quantity;
      }

      // Recalculate total price
      const totalPrice = newItems.reduce((sum, item) => sum + item.total_price, 0);

      return {
        ...prev,
        items: newItems,
        total_price: totalPrice,
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(formData);
      onClose();
    } catch (error) {
      console.error('Error saving quotation:', error);
      alert('Failed to save quotation');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {existingQuotation ? 'Edit' : 'Import'} Quotation - {supplierName}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* General Information */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="currency">Currency *</Label>
              <Input
                id="currency"
                value={formData.currency}
                onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="lead_time_days">Lead Time (Days)</Label>
              <Input
                id="lead_time_days"
                type="number"
                value={formData.lead_time_days || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    lead_time_days: e.target.value ? parseInt(e.target.value) : undefined,
                  })
                }
              />
            </div>
            <div>
              <Label htmlFor="validity_days">Validity (Days)</Label>
              <Input
                id="validity_days"
                type="number"
                value={formData.validity_days || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    validity_days: e.target.value ? parseInt(e.target.value) : undefined,
                  })
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="payment_terms">Payment Terms</Label>
              <Input
                id="payment_terms"
                value={formData.payment_terms || ''}
                onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                placeholder="e.g., Net 30, Net 45"
              />
            </div>
            <div>
              <Label htmlFor="shipping_terms">Shipping Terms</Label>
              <Input
                id="shipping_terms"
                value={formData.shipping_terms || ''}
                onChange={(e) => setFormData({ ...formData, shipping_terms: e.target.value })}
                placeholder="e.g., FOB Shanghai, CIF Los Angeles"
              />
            </div>
          </div>

          {/* Item Details */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Quoted Items *</Label>
            <div className="space-y-4 border rounded-lg p-4 bg-slate-50 dark:bg-slate-900">
              {formData.items.map((item, index) => (
                <div key={index} className="bg-white dark:bg-slate-800 p-4 rounded-lg border">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-medium">{item.product_name}</h4>
                      {item.sku && (
                        <p className="text-sm text-slate-500">SKU: {item.sku}</p>
                      )}
                    </div>
                    <span className="text-sm text-slate-500">
                      Requested: {item.quantity} {item.unit}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div>
                      <Label htmlFor={`quantity-${index}`} className="text-xs">
                        Quantity *
                      </Label>
                      <Input
                        id={`quantity-${index}`}
                        type="number"
                        value={item.quantity}
                        onChange={(e) =>
                          handleItemChange(index, 'quantity', parseFloat(e.target.value) || 0)
                        }
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor={`unit-${index}`} className="text-xs">
                        Unit *
                      </Label>
                      <Input
                        id={`unit-${index}`}
                        value={item.unit}
                        onChange={(e) => handleItemChange(index, 'unit', e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor={`unit_price-${index}`} className="text-xs">
                        Unit Price * ({formData.currency})
                      </Label>
                      <Input
                        id={`unit_price-${index}`}
                        type="number"
                        step="0.01"
                        value={item.unit_price}
                        onChange={(e) =>
                          handleItemChange(index, 'unit_price', parseFloat(e.target.value) || 0)
                        }
                        required
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Total Price</Label>
                      <Input
                        value={item.total_price.toFixed(2)}
                        disabled
                        className="bg-slate-100 dark:bg-slate-700"
                      />
                    </div>
                  </div>

                  <div className="mt-3">
                    <Label htmlFor={`notes-${index}`} className="text-xs">
                      Notes
                    </Label>
                    <Input
                      id={`notes-${index}`}
                      value={item.notes || ''}
                      onChange={(e) => handleItemChange(index, 'notes', e.target.value)}
                      placeholder="Additional notes for this item"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Total Price */}
          <div className="bg-primary/5 p-4 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-lg font-semibold">Total Price:</span>
              <span className="text-2xl font-bold text-primary">
                {formData.currency} {formData.total_price.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Additional Notes */}
          <div>
            <Label htmlFor="notes">Additional Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              placeholder="Any additional notes or comments about this quotation..."
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>Saving...</>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Quotation
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
