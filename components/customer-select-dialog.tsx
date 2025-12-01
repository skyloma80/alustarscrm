'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Users } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  short_name?: string;
  country?: string;
  city?: string;
  address?: string;
  email?: string;
  phone?: string;
}

interface CustomerSelectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectCustomer: (customer: Customer) => void;
  selectedCustomerId?: string;
  projectId?: string;
  title?: string;
  description?: string;
}

export function CustomerSelectDialog({
  open,
  onOpenChange,
  onSelectCustomer,
  selectedCustomerId,
  projectId,
  title = "Select Customer",
  description = "Choose a customer for this quotation. The customer information will be pre-filled.",
}: CustomerSelectDialogProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [supabase, setSupabase] = useState<any>(null);

  useEffect(() => {
    // Import supabase client dynamically
    const initSupabase = async () => {
      const { createClient } = await import('@/lib/supabase/client');
      setSupabase(createClient());
    };
    initSupabase();
  }, []);

  useEffect(() => {
    if (open && supabase) {
      loadCustomers();
    }
  }, [open, supabase, projectId]);

  const loadCustomers = async () => {
    if (!supabase) return;
    
    setLoading(true);
    
    try {
      // If projectId is provided, check for project customer first
      if (projectId) {
        const { data: project, error: projectError } = await supabase
          .from('projects')
          .select(`
            id,
            name,
            project_number,
            customer_id,
            customers:customer_id (
              id,
              name,
              short_name,
              country,
              city,
              address,
              email,
              phone
            )
          `)
          .eq('id', projectId)
          .single();

        if (project && !projectError && project.customers) {
          // Project has a customer association - pre-select it and show all customers
          const customer = project.customers;
          const { data: allCustomers, error: allError } = await supabase
            .from('customers')
            .select('id, name, short_name, country, city, address, email, phone')
            .order('name');
            
          if (!allError) {
            setCustomers(allCustomers || []);
            setSelectedCustomerIds(new Set([customer.id]));
          } else {
            setCustomers([customer]);
            setSelectedCustomerIds(new Set([customer.id]));
          }
          setLoading(false);
          return;
        }
      }

      // No project customer or no project ID - load all customers
      const { data, error } = await supabase
        .from('customers')
        .select('id, name, short_name, country, city, address, email, phone')
        .order('name');
        
      if (error) throw error;
      setCustomers(data || []);
    } catch (error) {
      console.error('Error loading customers:', error);
      // Fallback: load all customers even if there's an error
      try {
        const { data, error: fallbackError } = await supabase
          .from('customers')
          .select('id, name, short_name, country, city, address, email, phone')
          .order('name')
          .limit(100);
        
        if (!fallbackError) {
          setCustomers(data || []);
        }
      } catch (fallbackError) {
        console.error('Error loading fallback customers:', fallbackError);
        setCustomers([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (customer.short_name && customer.short_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (customer.email && customer.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleToggleCustomer = (customerId: string) => {
    const newSelected = new Set(selectedCustomerIds);
    if (newSelected.has(customerId)) {
      newSelected.delete(customerId);
    } else {
      newSelected.clear(); // Only allow single selection
      newSelected.add(customerId);
    }
    setSelectedCustomerIds(newSelected);
  };

  const handleConfirm = () => {
    const selectedCustomer = customers.find(c => selectedCustomerIds.has(c.id));
    if (selectedCustomer) {
      onSelectCustomer(selectedCustomer);
      setSelectedCustomerIds(new Set());
      onOpenChange(false);
    }
  };

  const handleCustomerClick = (customer: Customer) => {
    onSelectCustomer(customer);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            {title}
          </DialogTitle>
          <DialogDescription>
            {description}
            {projectId && " Customers associated with this project will be shown first."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search by customer name, contact person, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Customer List */}
          <div className="border rounded-lg max-h-96 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : filteredCustomers.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Users className="h-12 w-12 mx-auto mb-4 text-slate-300" />
                <p className="text-lg font-medium mb-1">No customers found</p>
                <p className="text-sm">
                  {searchTerm ? 'Try adjusting your search terms' : 'No customers available'}
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {filteredCustomers.map((customer) => (
                  <div
                    key={customer.id}
                    className="flex items-start gap-3 p-4 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    onClick={() => handleCustomerClick(customer)}
                  >
                    <Checkbox
                      checked={selectedCustomerIds.has(customer.id)}
                      onCheckedChange={() => handleToggleCustomer(customer.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <h4 className="font-medium text-sm">
                            {customer.short_name || customer.name}
                          </h4>
                          {customer.short_name && (
                            <p className="text-xs text-slate-500 mt-0.5">{customer.name}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                        {customer.email && <span>Email: {customer.email}</span>}
                        {customer.phone && <span>Phone: {customer.phone}</span>}
                      </div>
                      {customer.address && (
                        <div className="text-xs text-slate-500 mt-1">
                          <div>{customer.address}</div>
                          {customer.city && (
                            <div>
                              {customer.city}
                              {customer.country && `, ${customer.country}`}
                            </div>
                          )}
                        </div>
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
            disabled={selectedCustomerIds.size === 0}
          >
            Select Customer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}