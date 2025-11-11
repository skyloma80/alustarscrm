'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ArrowLeft,
  Star,
  TrendingDown,
  TrendingUp,
  Clock,
  DollarSign,
  Truck,
  CreditCard,
  Package,
} from 'lucide-react';
import { RFQRecord, RFQSupplierRecordWithDetails, SupplierQuotation } from '@/lib/types/rfq';

export default function RFQComparisonPage() {
  const params = useParams();
  const router = useRouter();
  const [rfq, setRfq] = useState<RFQRecord | null>(null);
  const [supplierRecords, setSupplierRecords] = useState<RFQSupplierRecordWithDetails[]>([]);
  const [selectedRfq, setSelectedRfq] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [preferredSuppliers, setPreferredSuppliers] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (params?.id) {
      loadComparisonData();
    }
  }, [params?.id]);

  const loadComparisonData = async () => {
    try {
      const res = await fetch(`/api/rfqs/${params?.id}`);
      if (res.ok) {
        const data = await res.json();
        setRfq(data);
        setSelectedRfq(data.rfq_number);
        
        // Filter suppliers with quotations
        const recordsWithQuotations = (data.rfq_supplier_records || []).filter(
          (record: RFQSupplierRecordWithDetails) => record.quotation && record.reply_status === 'Replied'
        );
        setSupplierRecords(recordsWithQuotations);
      } else {
        router.push('/rfqs');
      }
    } catch (error) {
      console.error('Error loading comparison data:', error);
      router.push('/rfqs');
    } finally {
      setLoading(false);
    }
  };

  const togglePreferred = (supplierId: string) => {
    setPreferredSuppliers(prev => {
      const newSet = new Set(prev);
      if (newSet.has(supplierId)) {
        newSet.delete(supplierId);
      } else {
        newSet.add(supplierId);
      }
      return newSet;
    });
  };

  const getBestValue = (field: keyof SupplierQuotation, type: 'min' | 'max' = 'min') => {
    const values = supplierRecords
      .map(record => {
        const quotation = record.quotation as SupplierQuotation;
        const value = quotation?.[field];
        return typeof value === 'number' ? value : null;
      })
      .filter(v => v !== null) as number[];

    if (values.length === 0) return null;
    return type === 'min' ? Math.min(...values) : Math.max(...values);
  };

  const isBestValue = (value: any, field: keyof SupplierQuotation, type: 'min' | 'max' = 'min') => {
    const bestValue = getBestValue(field, type);
    return bestValue !== null && value === bestValue;
  };

  const formatCurrency = (amount: number | undefined, currency: string = 'USD') => {
    if (amount === undefined) return '-';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const handleSelectSupplierAndCreatePO = () => {
    // TODO: Implement PO creation
    alert('Create Purchase Order functionality - To be implemented');
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </MainLayout>
    );
  }

  if (!rfq || supplierRecords.length === 0) {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <Package className="h-16 w-16 mx-auto text-slate-300 mb-4" />
          <h2 className="text-2xl font-bold mb-2">No Quotations Yet</h2>
          <p className="text-lg text-slate-500 mb-6">
            No suppliers have submitted quotations for this RFQ.
          </p>
          <Button onClick={() => router.push(`/rfqs/${params?.id}`)}>
            Back to RFQ Details
          </Button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push(`/rfqs/${params?.id}`)}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div>
                <h1 className="text-3xl lg:text-4xl font-black tracking-tight">
                  Compare RFQ Replies
                </h1>
              </div>
            </div>
            <p className="text-slate-500 dark:text-slate-400">
              Compare supplier quotations for {rfq.rfq_number}
            </p>
          </div>

          <div className="flex w-full sm:w-auto">
            <div className="flex flex-col w-full sm:min-w-72">
              <label className="text-sm font-medium mb-2">Select RFQ</label>
              <Select value={selectedRfq} onValueChange={setSelectedRfq}>
                <SelectTrigger>
                  <SelectValue placeholder="Select RFQ" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={rfq.rfq_number}>{rfq.rfq_number}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Comparison Table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 dark:bg-slate-800/50">
                    <TableHead className="w-1/4 font-semibold">Metric</TableHead>
                    {supplierRecords.map((record) => (
                      <TableHead key={record.id} className="w-1/4">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold">
                            {record.suppliers?.name || 'Unknown Supplier'}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => togglePreferred(record.supplier_id)}
                            className={preferredSuppliers.has(record.supplier_id) 
                              ? 'text-yellow-500 hover:text-yellow-600' 
                              : 'text-slate-400 hover:text-primary'}
                          >
                            <Star
                              className="h-4 w-4 mr-1"
                              fill={preferredSuppliers.has(record.supplier_id) ? 'currentColor' : 'none'}
                            />
                            <span className="text-sm font-medium">
                              {preferredSuppliers.has(record.supplier_id) ? 'Preferred' : 'Mark'}
                            </span>
                          </Button>
                        </div>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* Total Price Row */}
                  <TableRow className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-slate-400" />
                        Total Price
                      </div>
                    </TableCell>
                    {supplierRecords.map((record) => {
                      const quotation = record.quotation as SupplierQuotation;
                      const isBest = isBestValue(quotation?.total_price, 'total_price', 'min');
                      return (
                        <TableCell
                          key={record.id}
                          className={isBest ? 'bg-green-50 dark:bg-green-900/20 font-bold' : ''}
                        >
                          {formatCurrency(quotation?.total_price, quotation?.currency)}
                          {isBest && (
                            <TrendingDown className="inline-block ml-2 h-4 w-4 text-green-600" />
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>

                  {/* Lead Time Row */}
                  <TableRow className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-slate-400" />
                        Lead Time
                      </div>
                    </TableCell>
                    {supplierRecords.map((record) => {
                      const quotation = record.quotation as SupplierQuotation;
                      const isBest = isBestValue(quotation?.lead_time_days, 'lead_time_days', 'min');
                      return (
                        <TableCell
                          key={record.id}
                          className={isBest ? 'bg-green-50 dark:bg-green-900/20 font-bold' : ''}
                        >
                          {quotation?.lead_time_days ? `${quotation.lead_time_days} days` : '-'}
                          {isBest && quotation?.lead_time_days && (
                            <TrendingDown className="inline-block ml-2 h-4 w-4 text-green-600" />
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>

                  {/* Payment Terms Row */}
                  <TableRow className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4 text-slate-400" />
                        Payment Terms
                      </div>
                    </TableCell>
                    {supplierRecords.map((record) => {
                      const quotation = record.quotation as SupplierQuotation;
                      return (
                        <TableCell key={record.id}>
                          {quotation?.payment_terms || '-'}
                        </TableCell>
                      );
                    })}
                  </TableRow>

                  {/* Shipping Terms Row */}
                  <TableRow className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Truck className="h-4 w-4 text-slate-400" />
                        Shipping Terms
                      </div>
                    </TableCell>
                    {supplierRecords.map((record) => {
                      const quotation = record.quotation as SupplierQuotation;
                      return (
                        <TableCell key={record.id}>
                          {quotation?.shipping_terms || quotation?.incoterm || '-'}
                        </TableCell>
                      );
                    })}
                  </TableRow>

                  {/* Section Header - Item Breakdown */}
                  <TableRow>
                    <TableCell
                      colSpan={supplierRecords.length + 1}
                      className="bg-slate-50 dark:bg-slate-800/50 font-semibold text-xs uppercase tracking-wider"
                    >
                      Item Breakdown
                    </TableCell>
                  </TableRow>

                  {/* Item Rows */}
                  {rfq.items.map((rfqItem, index) => (
                    <TableRow key={index} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <TableCell className="font-medium">
                        <div className="flex flex-col">
                          <span>Item {index + 1}: {rfqItem.product_name}</span>
                          <span className="text-xs text-slate-500">
                            Requested Qty: {rfqItem.quantity} {rfqItem.unit}
                          </span>
                        </div>
                      </TableCell>
                      {supplierRecords.map((record) => {
                        const quotation = record.quotation as SupplierQuotation;
                        const quotedItem = quotation?.items?.find(
                          item => item.product_name === rfqItem.product_name
                        );
                        
                        // Check if this is the best unit price for this item
                        const allUnitPrices = supplierRecords
                          .map(r => {
                            const q = r.quotation as SupplierQuotation;
                            const item = q?.items?.find(i => i.product_name === rfqItem.product_name);
                            return item?.unit_price;
                          })
                          .filter(p => p !== undefined) as number[];
                        
                        const isBestPrice = quotedItem && 
                          allUnitPrices.length > 0 && 
                          quotedItem.unit_price === Math.min(...allUnitPrices);

                        return (
                          <TableCell 
                            key={record.id}
                            className={isBestPrice ? 'bg-green-50 dark:bg-green-900/20' : ''}
                          >
                            {quotedItem ? (
                              <div className="text-sm">
                                <div className={isBestPrice ? 'font-bold' : ''}>
                                  Unit Price: {formatCurrency(quotedItem.unit_price, quotation.currency)}
                                  {isBestPrice && (
                                    <TrendingDown className="inline-block ml-1 h-3 w-3 text-green-600" />
                                  )}
                                </div>
                                <div className="text-slate-500">
                                  Qty: {quotedItem.quantity} {quotedItem.unit}
                                </div>
                                {quotedItem.notes && (
                                  <div className="text-xs text-slate-400 mt-1">{quotedItem.notes}</div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">Not quoted</span>
                            )}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Action Button */}
        <div className="flex justify-end">
          <Button
            size="lg"
            onClick={handleSelectSupplierAndCreatePO}
            className="bg-primary hover:bg-primary/90"
          >
            Select Supplier & Create PO
          </Button>
        </div>
      </div>
    </MainLayout>
  );
}
