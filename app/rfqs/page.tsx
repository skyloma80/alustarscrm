'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Search, FileText, Calendar } from 'lucide-react';
import { RFQRecord } from '@/lib/types/rfq';

const statusColors = {
  Draft: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
  Sent: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  Responded: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  Closed: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
  Cancelled: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
};

export default function RFQsPage() {
  const router = useRouter();
  const [rfqs, setRfqs] = useState<RFQRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    loadRFQs();
  }, [statusFilter]);

  const loadRFQs = async () => {
    try {
      const url = new URL('/api/rfqs', window.location.origin);
      if (statusFilter && statusFilter !== 'all') {
        url.searchParams.append('status', statusFilter);
      }

      const res = await fetch(url.toString());
      if (res.ok) {
        const data = await res.json();
        setRfqs(data);
      }
    } catch (error) {
      console.error('Error loading RFQs:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredRFQs = rfqs.filter(rfq =>
    rfq.rfq_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (rfq as any).projects?.customer_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}/${month}/${day}`;
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Requests for Quotation</h1>
            <p className="text-sm text-slate-500 mt-1">Manage supplier quotation requests</p>
          </div>
          <Button onClick={() => router.push('/rfqs/new')}>
            <Plus className="h-4 w-4 mr-2" />
            New RFQ
          </Button>
        </div>

        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search by RFQ number or customer..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                  <SelectItem value="Sent">Sent</SelectItem>
                  <SelectItem value="Responded">Responded</SelectItem>
                  <SelectItem value="Closed">Closed</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>RFQ Number</TableHead>
                      <TableHead>Project / Customer</TableHead>
                      <TableHead>Issue Date</TableHead>
                      <TableHead>Response Deadline</TableHead>
                      <TableHead>Suppliers</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRFQs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-slate-500">
                          <FileText className="h-12 w-12 mx-auto mb-4 text-slate-300" />
                          <p className="text-lg font-medium mb-1">No RFQs found</p>
                          <p className="text-sm">Get started by creating your first RFQ</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredRFQs.map((rfq) => (
                        <TableRow
                          key={rfq.id}
                          className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                          onClick={() => router.push(`/rfqs/${rfq.id}`)}
                        >
                          <TableCell className="font-medium">{rfq.rfq_number}</TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium">{(rfq as any).projects?.name || '-'}</span>
                              <span className="text-sm text-slate-500">
                                {(rfq as any).projects?.customer_name || '-'}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-slate-400" />
                              {formatDate(rfq.issue_date)}
                            </div>
                          </TableCell>
                          <TableCell>
                            {rfq.response_deadline ? formatDate(rfq.response_deadline) : '-'}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {(rfq as any).rfq_supplier_records?.length || 0} suppliers
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={statusColors[rfq.status]}>
                              {rfq.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                router.push(`/rfqs/${rfq.id}`);
                              }}
                            >
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
