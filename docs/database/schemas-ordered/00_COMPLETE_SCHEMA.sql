-- =====================================================
-- All Tables in Dependency Order
-- Generated: 2025-12-07 21:55:15
-- Total Tables: 53
-- 
-- Usage: Tables are ordered by foreign key dependencies.
-- You can execute this file directly to recreate schema.
-- =====================================================

-- =====================================================
-- Dependency Level: 3
-- =====================================================

-- Table: quotation_pricing_history (Dependency Level: 3)
CREATE TABLE quotation_pricing_history (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  product_id TEXT,
  product_name TEXT NOT NULL,
  product_sku TEXT,
  customer_id TEXT,
  customer_name TEXT NOT NULL,
  quotation_id TEXT,
  unit_price NUMERIC(15,2) NOT NULL,
  quantity INTEGER,
  currency TEXT DEFAULT 'USD'::text,
  cost_at_time NUMERIC(15,2),
  effective_cost NUMERIC(15,2),
  profit_margin NUMERIC(5,2),
  quotation_status TEXT,
  was_accepted BOOLEAN DEFAULT false,
  negotiated_price NUMERIC(15,2),
  final_order_value NUMERIC(15,2),
  quoted_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  decision_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE quotation_pricing_history ADD CONSTRAINT quotation_pricing_history_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

-- Indexes
CREATE INDEX idx_quotation_pricing_history_customer_id ON public.quotation_pricing_history USING btree (customer_id);
CREATE INDEX idx_quotation_pricing_history_product_id ON public.quotation_pricing_history USING btree (product_id);
CREATE INDEX idx_quotation_pricing_history_quotation_id ON public.quotation_pricing_history USING btree (quotation_id);
CREATE INDEX idx_quotation_pricing_history_quoted_at ON public.quotation_pricing_history USING btree (quoted_at DESC);
CREATE INDEX idx_quotation_pricing_history_was_accepted ON public.quotation_pricing_history USING btree (was_accepted);

-- Table: quotation_items (Dependency Level: 3)
CREATE TABLE quotation_items (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  quotation_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  product_name_cn TEXT,
  description TEXT,
  specs JSONB,
  quantity INTEGER NOT NULL,
  unit TEXT DEFAULT 'pcs'::text,
  unit_price NUMERIC(15,2) NOT NULL,
  total_price NUMERIC(15,2) NOT NULL,
  notes TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  ai_recommended BOOLEAN DEFAULT false,
  ai_confidence NUMERIC(5,2),
  ai_reasoning TEXT,
  cost_info JSONB DEFAULT '{}'::jsonb,
  profit_margin NUMERIC(5,2),
  price_strategy TEXT,
  sku TEXT,
  part_number TEXT
);

-- Primary Key
ALTER TABLE quotation_items ADD CONSTRAINT quotation_items_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE quotation_items ADD CONSTRAINT quotation_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE quotation_items ADD CONSTRAINT quotation_items_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

-- Indexes
CREATE INDEX idx_quotation_items_ai_recommended ON public.quotation_items USING btree (ai_recommended) WHERE (ai_recommended = true);
CREATE INDEX idx_quotation_items_price_strategy ON public.quotation_items USING btree (price_strategy);
CREATE INDEX idx_quotation_items_product_id ON public.quotation_items USING btree (product_id);
CREATE INDEX idx_quotation_items_quotation_id ON public.quotation_items USING btree (quotation_id);
CREATE INDEX idx_quotation_items_sort_order ON public.quotation_items USING btree (quotation_id, sort_order);
CREATE INDEX idx_quotation_items_sku ON public.quotation_items USING btree (sku);
CREATE INDEX idx_quotation_items_part_number ON public.quotation_items USING btree (part_number);

-- Table: quotation_drafts (Dependency Level: 3)
CREATE TABLE quotation_drafts (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  project_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  created_by UUID NOT NULL,
  draft_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  incoterm TEXT DEFAULT 'FOB'::text,
  origin_port TEXT,
  destination_port TEXT,
  cost_allocation JSONB DEFAULT '{}'::jsonb,
  pending_inquiries TEXT[] DEFAULT '{}'::text[],
  service_costs JSONB DEFAULT '{}'::jsonb,
  status TEXT DEFAULT 'editing'::text,
  converted_to_quotation_id TEXT,
  converted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  last_accessed_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_converted_to_quotation_id_fkey FOREIGN KEY (converted_to_quotation_id) REFERENCES quotations (id);
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE quotation_drafts ADD CONSTRAINT quotation_drafts_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);

-- Indexes
CREATE INDEX idx_quotation_drafts_created_by ON public.quotation_drafts USING btree (created_by);
CREATE INDEX idx_quotation_drafts_customer_id ON public.quotation_drafts USING btree (customer_id);
CREATE INDEX idx_quotation_drafts_last_accessed ON public.quotation_drafts USING btree (last_accessed_at DESC);
CREATE INDEX idx_quotation_drafts_project_id ON public.quotation_drafts USING btree (project_id);
CREATE INDEX idx_quotation_drafts_status ON public.quotation_drafts USING btree (status);

-- Table: rfq_items (Dependency Level: 3)
CREATE TABLE rfq_items (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  rfq_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  product_name_cn TEXT,
  description TEXT,
  sku TEXT,
  part_number TEXT,
  quantity INTEGER NOT NULL,
  unit TEXT DEFAULT 'PCS'::text,
  target_price NUMERIC(15,2),
  currency TEXT DEFAULT 'CNY'::text,
  required_specs JSONB,
  sort_order INTEGER DEFAULT 0,
  remarks TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE rfq_items ADD CONSTRAINT rfq_items_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE rfq_items ADD CONSTRAINT rfq_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE rfq_items ADD CONSTRAINT rfq_items_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);

-- Indexes
CREATE INDEX idx_rfq_items_product_id ON public.rfq_items USING btree (product_id);
CREATE INDEX idx_rfq_items_rfq_id ON public.rfq_items USING btree (rfq_id);
CREATE INDEX idx_rfq_items_sort_order ON public.rfq_items USING btree (rfq_id, sort_order);


-- =====================================================
-- Dependency Level: 2
-- =====================================================

-- Table: quotations (Dependency Level: 2)
CREATE TABLE quotations (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  quotation_number TEXT NOT NULL,
  project_id TEXT,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  version INTEGER DEFAULT 1,
  status TEXT DEFAULT 'Draft'::text,
  currency TEXT DEFAULT 'CNY'::text,
  exchange_rate NUMERIC(10,4) DEFAULT 1.0,
  incoterm TEXT DEFAULT 'FOB'::text,
  port_of_loading TEXT,
  port_of_destination TEXT,
  shipping_method TEXT,
  payment_term TEXT DEFAULT 'T/T'::text,
  validity_days INTEGER DEFAULT 30,
  delivery_days INTEGER DEFAULT 30,
  total_amount NUMERIC(15,2) DEFAULT 0,
  discount NUMERIC(15,2) DEFAULT 0,
  final_amount NUMERIC(15,2) DEFAULT 0,
  notes TEXT,
  terms_and_conditions TEXT,
  prepared_by UUID NOT NULL,
  approved_by UUID,
  approved_at TIMESTAMP WITH TIME ZONE,
  sent_at TIMESTAMP WITH TIME ZONE,
  expired_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  cost_breakdown JSONB DEFAULT '{}'::jsonb,
  total_weight NUMERIC(15,3),
  total_volume NUMERIC(15,3),
  pdf_file_path TEXT
);

-- Primary Key
ALTER TABLE quotations ADD CONSTRAINT quotations_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE quotations ADD CONSTRAINT quotations_quotation_number_key UNIQUE (quotation_number);

-- Foreign Keys
ALTER TABLE quotations ADD CONSTRAINT quotations_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES users (id);
ALTER TABLE quotations ADD CONSTRAINT quotations_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE quotations ADD CONSTRAINT quotations_prepared_by_fkey FOREIGN KEY (prepared_by) REFERENCES users (id);
ALTER TABLE quotations ADD CONSTRAINT quotations_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);

-- Indexes
CREATE UNIQUE INDEX quotations_quotation_number_key ON public.quotations USING btree (quotation_number);
CREATE INDEX idx_quotations_customer_id ON public.quotations USING btree (customer_id);
CREATE INDEX idx_quotations_expired_at ON public.quotations USING btree (expired_at);
CREATE INDEX idx_quotations_prepared_by ON public.quotations USING btree (prepared_by);
CREATE INDEX idx_quotations_project_id ON public.quotations USING btree (project_id);
CREATE INDEX idx_quotations_sent_at ON public.quotations USING btree (sent_at DESC);
CREATE INDEX idx_quotations_status ON public.quotations USING btree (status);
CREATE INDEX idx_quotations_version ON public.quotations USING btree (quotation_number, version);
CREATE INDEX idx_quotations_pdf_file_path ON public.quotations USING btree (pdf_file_path) WHERE (pdf_file_path IS NOT NULL);


-- =====================================================
-- Dependency Level: 4
-- =====================================================

-- Table: quotation_service_inquiries (Dependency Level: 4)
CREATE TABLE quotation_service_inquiries (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  quotation_draft_id TEXT NOT NULL,
  service_type TEXT NOT NULL,
  provider_id TEXT,
  provider_name TEXT,
  provider_contact TEXT,
  inquiry_details JSONB NOT NULL,
  status TEXT DEFAULT 'pending'::text,
  quoted_amount NUMERIC(15,2),
  quoted_currency TEXT DEFAULT 'USD'::text,
  quote_details JSONB,
  quote_valid_until TIMESTAMP WITH TIME ZONE,
  quote_received_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE quotation_service_inquiries ADD CONSTRAINT quotation_service_inquiries_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE quotation_service_inquiries ADD CONSTRAINT quotation_service_inquiries_quotation_draft_id_fkey FOREIGN KEY (quotation_draft_id) REFERENCES quotation_drafts (id);

-- Indexes
CREATE INDEX idx_quotation_service_inquiries_draft_id ON public.quotation_service_inquiries USING btree (quotation_draft_id);
CREATE INDEX idx_quotation_service_inquiries_provider ON public.quotation_service_inquiries USING btree (provider_id);
CREATE INDEX idx_quotation_service_inquiries_status ON public.quotation_service_inquiries USING btree (status);
CREATE INDEX idx_quotation_service_inquiries_type ON public.quotation_service_inquiries USING btree (service_type);

-- Table: quotation_cost_allocations (Dependency Level: 4)
CREATE TABLE quotation_cost_allocations (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  quotation_id TEXT,
  quotation_draft_id TEXT,
  quotation_item_id TEXT,
  product_id TEXT,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  product_cost NUMERIC(15,2) NOT NULL,
  domestic_transport_allocated NUMERIC(15,2) DEFAULT 0,
  customs_clearance_allocated NUMERIC(15,2) DEFAULT 0,
  port_charges_allocated NUMERIC(15,2) DEFAULT 0,
  inspection_allocated NUMERIC(15,2) DEFAULT 0,
  international_freight_allocated NUMERIC(15,2) DEFAULT 0,
  insurance_allocated NUMERIC(15,2) DEFAULT 0,
  import_duty_allocated NUMERIC(15,2) DEFAULT 0,
  destination_clearance_allocated NUMERIC(15,2) DEFAULT 0,
  destination_transport_allocated NUMERIC(15,2) DEFAULT 0,
  allocation_method TEXT,
  allocation_ratio NUMERIC(10,6),
  total_cost_per_unit NUMERIC(15,2),
  selling_price_per_unit NUMERIC(15,2),
  profit_margin NUMERIC(5,2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_quotation_draft_id_fkey FOREIGN KEY (quotation_draft_id) REFERENCES quotation_drafts (id);
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_quotation_item_id_fkey FOREIGN KEY (quotation_item_id) REFERENCES quotation_items (id);

-- Indexes
CREATE INDEX idx_quotation_cost_allocations_draft_id ON public.quotation_cost_allocations USING btree (quotation_draft_id);
CREATE INDEX idx_quotation_cost_allocations_item_id ON public.quotation_cost_allocations USING btree (quotation_item_id);
CREATE INDEX idx_quotation_cost_allocations_quotation_id ON public.quotation_cost_allocations USING btree (quotation_id);


-- =====================================================
-- Dependency Level: 5
-- =====================================================

-- Table: purchase_order_items (Dependency Level: 5)
CREATE TABLE purchase_order_items (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  purchase_order_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  sku TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit TEXT DEFAULT 'pcs'::text,
  unit_cost NUMERIC(15,2) NOT NULL,
  total NUMERIC(15,2) NOT NULL,
  notes TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  part_number TEXT
);

-- Primary Key
ALTER TABLE purchase_order_items ADD CONSTRAINT purchase_order_items_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE purchase_order_items ADD CONSTRAINT purchase_order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE purchase_order_items ADD CONSTRAINT purchase_order_items_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders (id);

-- Indexes
CREATE INDEX idx_purchase_order_items_product_id ON public.purchase_order_items USING btree (product_id);
CREATE INDEX idx_purchase_order_items_purchase_order_id ON public.purchase_order_items USING btree (purchase_order_id);
CREATE INDEX idx_purchase_order_items_sort_order ON public.purchase_order_items USING btree (purchase_order_id, sort_order);
CREATE INDEX idx_purchase_order_items_part_number ON public.purchase_order_items USING btree (part_number) WHERE (part_number IS NOT NULL);


-- =====================================================
-- Dependency Level: 1
-- =====================================================

-- Table: projects (Dependency Level: 1)
CREATE TABLE projects (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  project_number TEXT NOT NULL,
  name TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  type TEXT DEFAULT 'Standard'::text,
  status TEXT DEFAULT 'Lead'::text,
  stage TEXT DEFAULT 'Inquiry'::text,
  priority TEXT DEFAULT 'Normal'::text,
  incoterm TEXT DEFAULT 'FOB'::text,
  port_of_loading TEXT,
  port_of_destination TEXT,
  currency TEXT DEFAULT 'CNY'::text,
  exchange_rate NUMERIC(10,4) DEFAULT 1.0,
  estimated_value NUMERIC(15,2) DEFAULT 0,
  probability INTEGER DEFAULT 0,
  tags TEXT[] DEFAULT '{}'::text[],
  notes TEXT,
  owner_id UUID NOT NULL,
  created_by UUID NOT NULL,
  expected_close_date TIMESTAMP WITH TIME ZONE,
  closed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE projects ADD CONSTRAINT projects_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE projects ADD CONSTRAINT projects_project_number_key UNIQUE (project_number);

-- Foreign Keys
ALTER TABLE projects ADD CONSTRAINT projects_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE projects ADD CONSTRAINT projects_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE projects ADD CONSTRAINT projects_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX projects_project_number_key ON public.projects USING btree (project_number);
CREATE INDEX idx_projects_created_at ON public.projects USING btree (created_at DESC);
CREATE INDEX idx_projects_created_by ON public.projects USING btree (created_by);
CREATE INDEX idx_projects_customer_id ON public.projects USING btree (customer_id);
CREATE INDEX idx_projects_estimated_value ON public.projects USING btree (estimated_value DESC);
CREATE INDEX idx_projects_expected_close_date ON public.projects USING btree (expected_close_date);
CREATE INDEX idx_projects_owner_id ON public.projects USING btree (owner_id);
CREATE INDEX idx_projects_priority ON public.projects USING btree (priority);
CREATE INDEX idx_projects_probability ON public.projects USING btree (probability DESC);
CREATE INDEX idx_projects_stage ON public.projects USING btree (stage);
CREATE INDEX idx_projects_status ON public.projects USING btree (status);
CREATE INDEX idx_projects_type ON public.projects USING btree (type);
CREATE INDEX idx_projects_name_trgm ON public.projects USING gin (name gin_trgm_ops);
CREATE INDEX idx_projects_customer_name_trgm ON public.projects USING gin (customer_name gin_trgm_ops);
CREATE INDEX idx_projects_project_number_trgm ON public.projects USING gin (project_number gin_trgm_ops);
CREATE INDEX idx_projects_status_created_at ON public.projects USING btree (status, created_at DESC);
CREATE INDEX idx_projects_stage_created_at ON public.projects USING btree (stage, created_at DESC);


-- =====================================================
-- Dependency Level: 5
-- =====================================================

-- Table: products_projects (Dependency Level: 5)
CREATE TABLE products_projects (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  product_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  added_by UUID,
  added_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  notes TEXT,
  selected_quotation_item_id TEXT,
  selected_supplier_id TEXT,
  estimated_cost NUMERIC(15,2),
  cost_source TEXT,
  cost_updated_at TIMESTAMP WITH TIME ZONE,
  cost_currency TEXT DEFAULT 'USD'::text,
  exchange_rate NUMERIC(10,4) DEFAULT 1.0,
  cost_notes TEXT
);

-- Primary Key
ALTER TABLE products_projects ADD CONSTRAINT products_projects_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE products_projects ADD CONSTRAINT products_projects_product_id_project_id_key UNIQUE (product_id, project_id);

-- Foreign Keys
ALTER TABLE products_projects ADD CONSTRAINT products_projects_added_by_fkey FOREIGN KEY (added_by) REFERENCES users (id);
ALTER TABLE products_projects ADD CONSTRAINT products_projects_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE products_projects ADD CONSTRAINT products_projects_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE products_projects ADD CONSTRAINT products_projects_selected_quotation_item_id_fkey FOREIGN KEY (selected_quotation_item_id) REFERENCES rfq_quotation_items (id);
ALTER TABLE products_projects ADD CONSTRAINT products_projects_selected_supplier_id_fkey FOREIGN KEY (selected_supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE UNIQUE INDEX products_projects_product_id_project_id_key ON public.products_projects USING btree (product_id, project_id);
CREATE INDEX idx_products_projects_added_by ON public.products_projects USING btree (added_by);
CREATE INDEX idx_products_projects_cost_source ON public.products_projects USING btree (cost_source);
CREATE INDEX idx_products_projects_estimated_cost ON public.products_projects USING btree (estimated_cost) WHERE (estimated_cost IS NOT NULL);
CREATE INDEX idx_products_projects_product_id ON public.products_projects USING btree (product_id);
CREATE INDEX idx_products_projects_project_id ON public.products_projects USING btree (project_id);
CREATE INDEX idx_products_projects_quotation_item ON public.products_projects USING btree (selected_quotation_item_id) WHERE (selected_quotation_item_id IS NOT NULL);
CREATE INDEX idx_products_projects_supplier ON public.products_projects USING btree (selected_supplier_id) WHERE (selected_supplier_id IS NOT NULL);


-- =====================================================
-- Dependency Level: 3
-- =====================================================

-- Table: quotation_ai_insights (Dependency Level: 3)
CREATE TABLE quotation_ai_insights (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  quotation_id TEXT NOT NULL,
  recommended_products JSONB DEFAULT '[]'::jsonb,
  pricing_suggestions JSONB DEFAULT '[]'::jsonb,
  profit_analysis JSONB DEFAULT '{}'::jsonb,
  competitive_analysis JSONB DEFAULT '{}'::jsonb,
  generated_content JSONB DEFAULT '{}'::jsonb,
  scenarios JSONB DEFAULT '[]'::jsonb,
  ai_model_used TEXT,
  confidence_score NUMERIC(5,2),
  analysis_version TEXT DEFAULT '1.0'::text,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE quotation_ai_insights ADD CONSTRAINT quotation_ai_insights_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE quotation_ai_insights ADD CONSTRAINT quotation_ai_insights_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

-- Indexes
CREATE INDEX idx_quotation_ai_insights_quotation_id ON public.quotation_ai_insights USING btree (quotation_id);


-- =====================================================
-- Dependency Level: 4
-- =====================================================

-- Table: purchase_orders (Dependency Level: 4)
CREATE TABLE purchase_orders (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  po_number TEXT NOT NULL,
  rfq_id TEXT,
  project_id TEXT,
  supplier_id TEXT NOT NULL,
  order_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expected_delivery_date TIMESTAMP WITH TIME ZONE,
  buyer_details JSONB,
  supplier_name TEXT NOT NULL,
  supplier_address JSONB,
  supplier_contact TEXT,
  subtotal NUMERIC(15,2) DEFAULT 0,
  tax_rate NUMERIC(5,2) DEFAULT 0,
  tax_amount NUMERIC(15,2) DEFAULT 0,
  grand_total NUMERIC(15,2) DEFAULT 0,
  status TEXT DEFAULT 'Draft'::text,
  notes TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  purpose TEXT DEFAULT 'finished_goods'::text,
  currency TEXT DEFAULT 'CNY'::text,
  paid_amount NUMERIC(15,2) DEFAULT 0,
  payment_terms TEXT,
  payment_due_date DATE,
  sales_order_id TEXT
);

-- Primary Key
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_po_number_key UNIQUE (po_number);

-- Foreign Keys
ALTER TABLE purchase_orders ADD CONSTRAINT fk_purchase_orders_sales_order FOREIGN KEY (sales_order_id) REFERENCES orders (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE UNIQUE INDEX purchase_orders_po_number_key ON public.purchase_orders USING btree (po_number);
CREATE INDEX idx_purchase_orders_created_by ON public.purchase_orders USING btree (created_by);
CREATE INDEX idx_purchase_orders_expected_delivery_date ON public.purchase_orders USING btree (expected_delivery_date);
CREATE INDEX idx_purchase_orders_order_date ON public.purchase_orders USING btree (order_date DESC);
CREATE INDEX idx_purchase_orders_po_number ON public.purchase_orders USING btree (po_number);
CREATE INDEX idx_purchase_orders_project_id ON public.purchase_orders USING btree (project_id);
CREATE INDEX idx_purchase_orders_status ON public.purchase_orders USING btree (status);
CREATE INDEX idx_purchase_orders_supplier_id ON public.purchase_orders USING btree (supplier_id);
CREATE INDEX idx_purchase_orders_rfq_id ON public.purchase_orders USING btree (rfq_id);
CREATE INDEX idx_purchase_orders_currency ON public.purchase_orders USING btree (currency);
CREATE INDEX idx_purchase_orders_sales_order_id ON public.purchase_orders USING btree (sales_order_id);


-- =====================================================
-- Dependency Level: 5
-- =====================================================

-- Table: purchase_order_payments (Dependency Level: 5)
CREATE TABLE purchase_order_payments (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  purchase_order_id TEXT NOT NULL,
  payment_type TEXT NOT NULL,
  amount NUMERIC(15,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'CNY'::text,
  payment_date DATE NOT NULL,
  payment_method TEXT,
  bank_name TEXT,
  account_number TEXT,
  transaction_reference TEXT,
  receipt_file_id TEXT,
  receipt_file_path TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending'::text,
  verified_by UUID,
  verified_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Primary Key
ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders (id);
ALTER TABLE purchase_order_payments ADD CONSTRAINT purchase_order_payments_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES users (id);

-- Indexes
CREATE INDEX idx_po_payments_po_id ON public.purchase_order_payments USING btree (purchase_order_id);
CREATE INDEX idx_po_payments_payment_date ON public.purchase_order_payments USING btree (payment_date);
CREATE INDEX idx_po_payments_verification_status ON public.purchase_order_payments USING btree (verification_status);
CREATE INDEX idx_po_payments_created_at ON public.purchase_order_payments USING btree (created_at);


-- =====================================================
-- Dependency Level: 1
-- =====================================================

-- Table: supplier_contacts (Dependency Level: 1)
CREATE TABLE supplier_contacts (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  supplier_id TEXT NOT NULL,
  name TEXT NOT NULL,
  position TEXT,
  department TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  mobile TEXT,
  wechat TEXT,
  whatsapp TEXT,
  is_primary BOOLEAN DEFAULT false,
  notes TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE supplier_contacts ADD CONSTRAINT supplier_contacts_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE supplier_contacts ADD CONSTRAINT supplier_contacts_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE INDEX idx_supplier_contacts_email ON public.supplier_contacts USING btree (email);
CREATE INDEX idx_supplier_contacts_is_primary ON public.supplier_contacts USING btree (supplier_id, is_primary);
CREATE INDEX idx_supplier_contacts_supplier_id ON public.supplier_contacts USING btree (supplier_id);

-- Table: supplier_bank_accounts (Dependency Level: 1)
CREATE TABLE supplier_bank_accounts (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  supplier_id TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  account_holder_name TEXT,
  swift_code TEXT,
  iban TEXT,
  currency TEXT DEFAULT 'USD'::text,
  is_primary BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE supplier_bank_accounts ADD CONSTRAINT supplier_bank_accounts_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE supplier_bank_accounts ADD CONSTRAINT supplier_bank_accounts_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE INDEX idx_supplier_bank_accounts_is_primary ON public.supplier_bank_accounts USING btree (supplier_id, is_primary) WHERE (is_primary = true);
CREATE INDEX idx_supplier_bank_accounts_supplier_id ON public.supplier_bank_accounts USING btree (supplier_id);


-- =====================================================
-- Dependency Level: 0
-- =====================================================

-- Table: shipping_lines (Dependency Level: 0)
CREATE TABLE shipping_lines (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  name_cn TEXT NOT NULL,
  type TEXT NOT NULL,
  website TEXT,
  contact TEXT,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE shipping_lines ADD CONSTRAINT shipping_lines_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE shipping_lines ADD CONSTRAINT shipping_lines_code_key UNIQUE (code);

-- Indexes
CREATE UNIQUE INDEX shipping_lines_code_key ON public.shipping_lines USING btree (code);

-- Table: user_settings (Dependency Level: 0)
CREATE TABLE user_settings (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  user_id UUID NOT NULL,
  smtp_host TEXT,
  smtp_port INTEGER,
  smtp_user TEXT,
  smtp_pass TEXT,
  smtp_from TEXT,
  smtp_secure BOOLEAN DEFAULT false,
  rfq_email_company_name TEXT,
  rfq_email_subject TEXT,
  rfq_email_greeting TEXT,
  rfq_email_intro TEXT,
  rfq_email_closing TEXT,
  rfq_email_signature TEXT,
  rfq_email_footer TEXT,
  language TEXT DEFAULT 'zh'::text,
  timezone TEXT DEFAULT 'Asia/Shanghai'::text,
  currency TEXT DEFAULT 'CNY'::text,
  theme TEXT DEFAULT 'light'::text,
  email_notifications BOOLEAN DEFAULT true,
  push_notifications BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  inquiry_email_company_name TEXT,
  inquiry_email_greeting TEXT,
  inquiry_email_closing TEXT,
  inquiry_email_signature TEXT,
  inquiry_email_footer TEXT,
  quotation_email_subject TEXT,
  quotation_email_greeting TEXT,
  quotation_email_intro TEXT,
  quotation_email_payment_terms TEXT,
  quotation_email_validity TEXT,
  quotation_email_closing TEXT,
  quotation_email_signature TEXT,
  quotation_email_footer TEXT,
  order_email_subject TEXT,
  order_email_greeting TEXT,
  order_email_confirmation TEXT,
  order_email_delivery_note TEXT,
  order_email_notes TEXT,
  order_email_signature TEXT,
  shipment_email_subject TEXT,
  shipment_email_greeting TEXT,
  shipment_email_tracking_info TEXT,
  shipment_email_signature TEXT,
  payment_email_subject TEXT,
  payment_email_greeting TEXT,
  payment_email_reminder TEXT,
  payment_email_bank_info TEXT,
  payment_email_signature TEXT
);

-- Primary Key
ALTER TABLE user_settings ADD CONSTRAINT user_settings_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE user_settings ADD CONSTRAINT user_settings_user_id_key UNIQUE (user_id);

-- Foreign Keys
ALTER TABLE user_settings ADD CONSTRAINT user_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX user_settings_user_id_key ON public.user_settings USING btree (user_id);

-- Table: templates (Dependency Level: 0)
CREATE TABLE templates (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  status TEXT DEFAULT 'Active'::text,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE templates ADD CONSTRAINT templates_pkey PRIMARY KEY (id);

-- Table: suppliers (Dependency Level: 0)
CREATE TABLE suppliers (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  supplier_number TEXT NOT NULL,
  name TEXT NOT NULL,
  name_cn TEXT,
  type TEXT DEFAULT 'Manufacturer'::text,
  country TEXT NOT NULL,
  city TEXT,
  address TEXT,
  website TEXT,
  tax_id TEXT,
  rating INTEGER DEFAULT 0,
  payment_term TEXT DEFAULT 'T/T'::text,
  currency TEXT DEFAULT 'CNY'::text,
  email TEXT,
  phone TEXT,
  tags TEXT[] DEFAULT '{}'::text[],
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  business_registration_no TEXT,
  industry TEXT,
  review_count INTEGER DEFAULT 0,
  billing_address JSONB,
  shipping_address JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  short_name TEXT
);

-- Primary Key
ALTER TABLE suppliers ADD CONSTRAINT suppliers_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE suppliers ADD CONSTRAINT suppliers_supplier_number_key UNIQUE (supplier_number);

-- Indexes
CREATE UNIQUE INDEX suppliers_supplier_number_key ON public.suppliers USING btree (supplier_number);
CREATE INDEX idx_suppliers_country ON public.suppliers USING btree (country);
CREATE INDEX idx_suppliers_created_at ON public.suppliers USING btree (created_at DESC);
CREATE INDEX idx_suppliers_industry ON public.suppliers USING btree (industry);
CREATE INDEX idx_suppliers_is_active ON public.suppliers USING btree (is_active);
CREATE INDEX idx_suppliers_rating ON public.suppliers USING btree (rating);
CREATE INDEX idx_suppliers_type ON public.suppliers USING btree (type);
CREATE INDEX idx_suppliers_short_name ON public.suppliers USING btree (short_name);


-- =====================================================
-- Dependency Level: 4
-- =====================================================

-- Table: shipments (Dependency Level: 4)
CREATE TABLE shipments (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  order_id TEXT NOT NULL,
  shipment_number TEXT NOT NULL,
  batch_number INTEGER NOT NULL,
  items JSONB NOT NULL,
  shipment_date DATE,
  estimated_delivery_date DATE,
  actual_delivery_date DATE,
  transport_mode TEXT,
  carrier TEXT,
  vessel_name TEXT,
  voyage_number TEXT,
  container_number TEXT,
  container_type TEXT,
  seal_number TEXT,
  flight_number TEXT,
  awb_number TEXT,
  port_of_loading TEXT,
  port_of_discharge TEXT,
  bl_number TEXT,
  bl_type TEXT,
  bl_date DATE,
  freight_forwarder TEXT,
  booking_number TEXT,
  etd DATE,
  atd DATE,
  eta DATE,
  ata DATE,
  status TEXT NOT NULL DEFAULT 'preparing'::text,
  tracking_url TEXT,
  loading_photos JSONB,
  notes TEXT,
  created_by TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Primary Key
ALTER TABLE shipments ADD CONSTRAINT shipments_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE shipments ADD CONSTRAINT shipments_shipment_number_key UNIQUE (shipment_number);

-- Foreign Keys
ALTER TABLE shipments ADD CONSTRAINT shipments_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);

-- Indexes
CREATE UNIQUE INDEX shipments_shipment_number_key ON public.shipments USING btree (shipment_number);
CREATE INDEX idx_shipments_order_id ON public.shipments USING btree (order_id);
CREATE INDEX idx_shipments_shipment_number ON public.shipments USING btree (shipment_number);
CREATE INDEX idx_shipments_status ON public.shipments USING btree (status);
CREATE INDEX idx_shipments_shipment_date ON public.shipments USING btree (shipment_date);
CREATE UNIQUE INDEX idx_shipments_order_batch ON public.shipments USING btree (order_id, batch_number);


-- =====================================================
-- Dependency Level: 3
-- =====================================================

-- Table: rfq_quotations (Dependency Level: 3)
CREATE TABLE rfq_quotations (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  supplier_id TEXT NOT NULL,
  quotation_number TEXT,
  quoted_by TEXT,
  quoted_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  currency TEXT DEFAULT 'CNY'::text,
  incoterm TEXT,
  payment_terms TEXT,
  delivery_terms TEXT,
  lead_time_days INTEGER,
  valid_from DATE DEFAULT CURRENT_DATE,
  valid_until DATE,
  total_amount NUMERIC(15,2),
  status TEXT DEFAULT 'received'::text,
  quality_score NUMERIC(3,2),
  price_score NUMERIC(3,2),
  delivery_score NUMERIC(3,2),
  overall_score NUMERIC(3,2),
  notes TEXT,
  ai_analysis JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  rfq_id TEXT NOT NULL
);

-- Primary Key
ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_rfq_new_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_quotations ADD CONSTRAINT rfq_quotations_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE INDEX idx_rfq_quotations_quoted_at ON public.rfq_quotations USING btree (quoted_at DESC);
CREATE INDEX idx_rfq_quotations_rfq_id ON public.rfq_quotations USING btree (rfq_id);
CREATE INDEX idx_rfq_quotations_status ON public.rfq_quotations USING btree (status);
CREATE INDEX idx_rfq_quotations_supplier_id ON public.rfq_quotations USING btree (supplier_id);


-- =====================================================
-- Dependency Level: 4
-- =====================================================

-- Table: rfq_quotation_items (Dependency Level: 4)
CREATE TABLE rfq_quotation_items (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  quotation_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  product_description TEXT,
  specifications TEXT,
  quantity INTEGER NOT NULL,
  unit TEXT DEFAULT 'pcs'::text,
  unit_price NUMERIC(15,2) NOT NULL,
  total_price NUMERIC(15,2) NOT NULL,
  moq INTEGER,
  lead_time_days INTEGER,
  origin_country TEXT,
  is_selected BOOLEAN DEFAULT false,
  selection_reason TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE rfq_quotation_items ADD CONSTRAINT rfq_quotation_items_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE rfq_quotation_items ADD CONSTRAINT rfq_quotation_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE rfq_quotation_items ADD CONSTRAINT rfq_quotation_items_rfq_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES rfq_quotations (id);

-- Indexes
CREATE INDEX idx_rfq_quotation_items_product_id ON public.rfq_quotation_items USING btree (product_id);
CREATE INDEX idx_rfq_quotation_items_quotation_id ON public.rfq_quotation_items USING btree (quotation_id);
CREATE INDEX idx_rfq_quotation_items_selected ON public.rfq_quotation_items USING btree (is_selected) WHERE (is_selected = true);


-- =====================================================
-- Dependency Level: 5
-- =====================================================

-- Table: rfq_product_selections (Dependency Level: 5)
CREATE TABLE rfq_product_selections (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  rfq_id TEXT NOT NULL,
  product_id TEXT,
  selected_quotation_id TEXT NOT NULL,
  selected_quotation_item_id TEXT NOT NULL,
  selected_supplier_id TEXT NOT NULL,
  unit_price NUMERIC(15,2) NOT NULL,
  currency TEXT DEFAULT 'USD'::text,
  selection_reason TEXT,
  selection_notes TEXT,
  selected_by UUID NOT NULL,
  selected_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  rfq_item_id TEXT
);

-- Primary Key
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_rfq_item_id_fkey FOREIGN KEY (rfq_item_id) REFERENCES rfq_items (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_selected_by_fkey FOREIGN KEY (selected_by) REFERENCES users (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_selected_quotation_id_fkey FOREIGN KEY (selected_quotation_id) REFERENCES rfq_quotations (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_selected_quotation_item_id_fkey FOREIGN KEY (selected_quotation_item_id) REFERENCES rfq_quotation_items (id);
ALTER TABLE rfq_product_selections ADD CONSTRAINT rfq_product_selections_selected_supplier_id_fkey FOREIGN KEY (selected_supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE INDEX idx_rfq_product_selections_product ON public.rfq_product_selections USING btree (product_id);
CREATE INDEX idx_rfq_product_selections_rfq ON public.rfq_product_selections USING btree (rfq_id);
CREATE INDEX idx_rfq_product_selections_rfq_item ON public.rfq_product_selections USING btree (rfq_item_id);
CREATE INDEX idx_rfq_product_selections_supplier ON public.rfq_product_selections USING btree (selected_supplier_id);
CREATE UNIQUE INDEX idx_rfq_selections_unique ON public.rfq_product_selections USING btree (rfq_id, COALESCE(rfq_item_id, product_id));


-- =====================================================
-- Dependency Level: 0
-- =====================================================

-- Table: service_inquiry_records (Dependency Level: 0)
CREATE TABLE service_inquiry_records (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  inquiry_number VARCHAR(50) NOT NULL,
  project_id UUID,
  cost_budget_id UUID,
  cost_item_id UUID,
  service_category VARCHAR(50) NOT NULL,
  provider_type VARCHAR(50) NOT NULL,
  provider_id UUID NOT NULL,
  provider_name VARCHAR(200),
  contact_person VARCHAR(100),
  inquiry_type VARCHAR(100) NOT NULL,
  inquiry_details JSONB NOT NULL,
  contact_method VARCHAR(50),
  recipient_email VARCHAR(200),
  recipient_phone VARCHAR(50),
  recipient_wechat VARCHAR(100),
  email_subject VARCHAR(500),
  email_body TEXT,
  status VARCHAR(50) DEFAULT 'DRAFT'::character varying,
  sent_at TIMESTAMP WITH TIME ZONE,
  response_at TIMESTAMP WITH TIME ZONE,
  follow_up_at TIMESTAMP WITH TIME ZONE,
  quoted_amount NUMERIC(15,2),
  quoted_currency VARCHAR(10) DEFAULT 'CNY'::character varying,
  quoted_amount_cny NUMERIC(15,2),
  exchange_rate NUMERIC(10,4),
  validity_period INTEGER,
  payment_terms TEXT,
  lead_time INTEGER,
  special_terms TEXT,
  is_best_offer BOOLEAN DEFAULT false,
  comparison_notes TEXT,
  notes TEXT,
  attachments TEXT[] DEFAULT '{}'::text[],
  internal_notes TEXT,
  metadata JSONB,
  created_by UUID,
  updated_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE service_inquiry_records ADD CONSTRAINT service_inquiry_records_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE service_inquiry_records ADD CONSTRAINT service_inquiry_records_inquiry_number_key UNIQUE (inquiry_number);

-- Indexes
CREATE UNIQUE INDEX service_inquiry_records_inquiry_number_key ON public.service_inquiry_records USING btree (inquiry_number);
CREATE INDEX idx_service_inquiry_category ON public.service_inquiry_records USING btree (service_category);
CREATE INDEX idx_service_inquiry_cost_budget ON public.service_inquiry_records USING btree (cost_budget_id);
CREATE INDEX idx_service_inquiry_cost_item ON public.service_inquiry_records USING btree (cost_item_id);
CREATE INDEX idx_service_inquiry_number ON public.service_inquiry_records USING btree (inquiry_number);
CREATE INDEX idx_service_inquiry_project ON public.service_inquiry_records USING btree (project_id);
CREATE INDEX idx_service_inquiry_provider ON public.service_inquiry_records USING btree (provider_type, provider_id);
CREATE INDEX idx_service_inquiry_sent_at ON public.service_inquiry_records USING btree (sent_at DESC);
CREATE INDEX idx_service_inquiry_status ON public.service_inquiry_records USING btree (status);


-- =====================================================
-- Dependency Level: 2
-- =====================================================

-- Table: rfqs (Dependency Level: 2)
CREATE TABLE rfqs (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  rfq_number TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  project_id TEXT,
  customer_id TEXT,
  currency TEXT DEFAULT 'CNY'::text,
  incoterm TEXT,
  payment_terms TEXT,
  expected_delivery_date DATE,
  status TEXT DEFAULT 'draft'::text,
  ai_analysis JSONB,
  ai_analyzed_at TIMESTAMP WITH TIME ZONE,
  agent_config JSONB,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  attachments TEXT[] DEFAULT '{}'::text[],
  issue_date DATE,
  response_deadline DATE,
  required_by_date DATE,
  special_instructions TEXT,
  port_of_loading TEXT,
  port_of_destination TEXT,
  sent_at TIMESTAMP WITH TIME ZONE
);

-- Primary Key
ALTER TABLE rfqs ADD CONSTRAINT rfqs_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE rfqs ADD CONSTRAINT rfqs_rfq_number_key UNIQUE (rfq_number);

-- Foreign Keys
ALTER TABLE rfqs ADD CONSTRAINT rfqs_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE rfqs ADD CONSTRAINT rfqs_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE rfqs ADD CONSTRAINT rfqs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);

-- Indexes
CREATE UNIQUE INDEX rfqs_rfq_number_key ON public.rfqs USING btree (rfq_number);
CREATE INDEX idx_rfqs_created_at ON public.rfqs USING btree (created_at DESC);
CREATE INDEX idx_rfqs_customer_id ON public.rfqs USING btree (customer_id);
CREATE INDEX idx_rfqs_project_id ON public.rfqs USING btree (project_id);
CREATE INDEX idx_rfqs_rfq_number ON public.rfqs USING btree (rfq_number);
CREATE INDEX idx_rfqs_status ON public.rfqs USING btree (status);


-- =====================================================
-- Dependency Level: 3
-- =====================================================

-- Table: rfq_suppliers (Dependency Level: 3)
CREATE TABLE rfq_suppliers (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  rfq_id TEXT NOT NULL,
  supplier_id TEXT NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE,
  sent_to_email TEXT,
  send_status TEXT DEFAULT 'pending'::text,
  replied_at TIMESTAMP WITH TIME ZONE,
  reply_status TEXT DEFAULT 'pending'::text,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_rfq_id_supplier_id_key UNIQUE (rfq_id, supplier_id);

-- Foreign Keys
ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_rfq_id_fkey FOREIGN KEY (rfq_id) REFERENCES rfqs (id);
ALTER TABLE rfq_suppliers ADD CONSTRAINT rfq_suppliers_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE UNIQUE INDEX rfq_suppliers_rfq_id_supplier_id_key ON public.rfq_suppliers USING btree (rfq_id, supplier_id);
CREATE INDEX idx_rfq_suppliers_reply_status ON public.rfq_suppliers USING btree (reply_status);
CREATE INDEX idx_rfq_suppliers_rfq_id ON public.rfq_suppliers USING btree (rfq_id);
CREATE INDEX idx_rfq_suppliers_send_status ON public.rfq_suppliers USING btree (send_status);
CREATE INDEX idx_rfq_suppliers_sent_at ON public.rfq_suppliers USING btree (sent_at DESC);
CREATE INDEX idx_rfq_suppliers_supplier_id ON public.rfq_suppliers USING btree (supplier_id);


-- =====================================================
-- Dependency Level: 2
-- =====================================================

-- Table: products (Dependency Level: 2)
CREATE TABLE products (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  sku TEXT NOT NULL,
  part_number TEXT,
  name TEXT NOT NULL,
  name_cn TEXT,
  description TEXT,
  description_cn TEXT,
  category_id TEXT,
  project_id TEXT,
  supplier_id TEXT,
  specs JSONB,
  unit TEXT DEFAULT 'pcs'::text,
  moq INTEGER DEFAULT 1,
  price_with_tax NUMERIC(15,2),
  price_without_tax NUMERIC(15,2),
  tax_refund_rate NUMERIC(5,2),
  currency TEXT DEFAULT 'CNY'::text,
  packaging_info TEXT,
  weight NUMERIC(15,3),
  volume NUMERIC(15,3),
  images TEXT[] DEFAULT '{}'::text[],
  attachments TEXT[] DEFAULT '{}'::text[],
  hs_code TEXT,
  tags TEXT[] DEFAULT '{}'::text[],
  status TEXT DEFAULT 'Active'::text,
  notes TEXT,
  ai_status TEXT DEFAULT 'none'::text,
  ai_result JSONB DEFAULT '{}'::jsonb,
  excel_sheets JSONB DEFAULT '{}'::jsonb,
  excel_rows INTEGER,
  excel_columns INTEGER,
  excel_has_headers BOOLEAN,
  extraction_metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE products ADD CONSTRAINT products_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE products ADD CONSTRAINT products_sku_key UNIQUE (sku);

-- Foreign Keys
ALTER TABLE products ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES product_categories (id);
ALTER TABLE products ADD CONSTRAINT products_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE products ADD CONSTRAINT products_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE UNIQUE INDEX products_sku_key ON public.products USING btree (sku);
CREATE INDEX idx_products_ai_result ON public.products USING gin (ai_result);
CREATE INDEX idx_products_ai_status ON public.products USING btree (ai_status);
CREATE INDEX idx_products_category_id ON public.products USING btree (category_id);
CREATE INDEX idx_products_created_at ON public.products USING btree (created_at DESC);
CREATE INDEX idx_products_excel_sheets ON public.products USING gin (excel_sheets);
CREATE INDEX idx_products_extraction_metadata ON public.products USING gin (extraction_metadata);
CREATE INDEX idx_products_hs_code ON public.products USING btree (hs_code);
CREATE INDEX idx_products_project_id ON public.products USING btree (project_id);
CREATE INDEX idx_products_sku ON public.products USING btree (sku);
CREATE INDEX idx_products_specs ON public.products USING gin (specs);
CREATE INDEX idx_products_status ON public.products USING btree (status);
CREATE INDEX idx_products_supplier_id ON public.products USING btree (supplier_id);


-- =====================================================
-- Dependency Level: 0
-- =====================================================

-- Table: files (Dependency Level: 0)
CREATE TABLE files (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  size INTEGER NOT NULL,
  type TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}'::text[],
  scope TEXT NOT NULL,
  ref_id TEXT,
  uploaded_by UUID NOT NULL,
  document_type TEXT DEFAULT 'general'::text,
  analysis_metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by UUID,
  category TEXT
);

-- Primary Key
ALTER TABLE files ADD CONSTRAINT files_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE files ADD CONSTRAINT files_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE files ADD CONSTRAINT files_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES users (id);

-- Indexes
CREATE INDEX idx_files_analysis_metadata ON public.files USING gin (analysis_metadata);
CREATE INDEX idx_files_created_at ON public.files USING btree (created_at DESC);
CREATE INDEX idx_files_document_type ON public.files USING btree (document_type);
CREATE INDEX idx_files_scope_ref_id ON public.files USING btree (scope, ref_id);
CREATE INDEX idx_files_uploaded_by ON public.files USING btree (uploaded_by);
CREATE INDEX idx_files_created_by ON public.files USING btree (created_by);
CREATE INDEX idx_files_category ON public.files USING btree (category);
CREATE INDEX idx_files_scope_category ON public.files USING btree (scope, category);


-- =====================================================
-- Dependency Level: 3
-- =====================================================

-- Table: extracted_records (Dependency Level: 3)
CREATE TABLE extracted_records (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  job_id TEXT NOT NULL,
  source_file_id TEXT NOT NULL,
  source_location TEXT,
  extraction_method TEXT NOT NULL,
  record_type TEXT NOT NULL,
  raw_data JSONB NOT NULL,
  mapped_data JSONB,
  confidence_score NUMERIC(5,2) DEFAULT 0,
  validation_status TEXT DEFAULT 'pending'::text,
  validation_errors TEXT[],
  ai_suggestions JSONB,
  processing_status TEXT DEFAULT 'pending'::text,
  target_table TEXT,
  target_record_id TEXT,
  user_reviewed BOOLEAN DEFAULT false,
  user_approved BOOLEAN DEFAULT false,
  user_feedback TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE extracted_records ADD CONSTRAINT extracted_records_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE extracted_records ADD CONSTRAINT extracted_records_job_id_fkey FOREIGN KEY (job_id) REFERENCES document_processing_jobs (id);
ALTER TABLE extracted_records ADD CONSTRAINT extracted_records_source_file_id_fkey FOREIGN KEY (source_file_id) REFERENCES files (id);

-- Indexes
CREATE INDEX idx_extracted_records_job_id ON public.extracted_records USING btree (job_id);
CREATE INDEX idx_extracted_records_mapped_data ON public.extracted_records USING gin (mapped_data);
CREATE INDEX idx_extracted_records_processing_status ON public.extracted_records USING btree (processing_status);
CREATE INDEX idx_extracted_records_raw_data ON public.extracted_records USING gin (raw_data);
CREATE INDEX idx_extracted_records_record_type ON public.extracted_records USING btree (record_type);
CREATE INDEX idx_extracted_records_source_file_id ON public.extracted_records USING btree (source_file_id);
CREATE INDEX idx_extracted_records_user_reviewed ON public.extracted_records USING btree (user_reviewed);
CREATE INDEX idx_extracted_records_validation_status ON public.extracted_records USING btree (validation_status);


-- =====================================================
-- Dependency Level: 2
-- =====================================================

-- Table: document_processing_jobs (Dependency Level: 2)
CREATE TABLE document_processing_jobs (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  job_number TEXT NOT NULL,
  project_id TEXT,
  file_ids TEXT[] NOT NULL,
  agent_name TEXT NOT NULL,
  agent_version TEXT DEFAULT '1.0.0'::text,
  processing_config JSONB DEFAULT '{}'::jsonb,
  status TEXT DEFAULT 'pending'::text,
  progress INTEGER DEFAULT 0,
  total_files_processed INTEGER DEFAULT 0,
  successful_extractions INTEGER DEFAULT 0,
  failed_extractions INTEGER DEFAULT 0,
  total_records_created INTEGER DEFAULT 0,
  total_records_updated INTEGER DEFAULT 0,
  processing_summary JSONB DEFAULT '{}'::jsonb,
  error_details JSONB DEFAULT '{}'::jsonb,
  execution_logs TEXT[],
  started_by UUID NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_job_number_key UNIQUE (job_number);

-- Foreign Keys
ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE document_processing_jobs ADD CONSTRAINT document_processing_jobs_started_by_fkey FOREIGN KEY (started_by) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX document_processing_jobs_job_number_key ON public.document_processing_jobs USING btree (job_number);
CREATE INDEX idx_document_processing_jobs_agent_name ON public.document_processing_jobs USING btree (agent_name);
CREATE INDEX idx_document_processing_jobs_config ON public.document_processing_jobs USING gin (processing_config);
CREATE INDEX idx_document_processing_jobs_project_id ON public.document_processing_jobs USING btree (project_id);
CREATE INDEX idx_document_processing_jobs_started_at ON public.document_processing_jobs USING btree (started_at DESC);
CREATE INDEX idx_document_processing_jobs_started_by ON public.document_processing_jobs USING btree (started_by);
CREATE INDEX idx_document_processing_jobs_status ON public.document_processing_jobs USING btree (status);


-- =====================================================
-- Dependency Level: 0
-- =====================================================

-- Table: inspection_agencies (Dependency Level: 0)
CREATE TABLE inspection_agencies (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  agency_name VARCHAR(200) NOT NULL,
  agency_code VARCHAR(50),
  short_name VARCHAR(100),
  contact_person VARCHAR(100),
  contact_title VARCHAR(50),
  email VARCHAR(200),
  phone VARCHAR(50),
  mobile VARCHAR(50),
  wechat_id VARCHAR(100),
  address TEXT,
  website VARCHAR(200),
  certifications TEXT[] DEFAULT '{}'::text[],
  license_number VARCHAR(100),
  license_expire_date DATE,
  inspection_types TEXT[] DEFAULT '{}'::text[],
  industry_focus TEXT[] DEFAULT '{}'::text[],
  test_capabilities TEXT[] DEFAULT '{}'::text[],
  service_countries TEXT[] DEFAULT '{}'::text[],
  service_cities TEXT[] DEFAULT '{}'::text[],
  has_lab BOOLEAN DEFAULT false,
  lab_locations TEXT[] DEFAULT '{}'::text[],
  lab_certifications TEXT[] DEFAULT '{}'::text[],
  rating NUMERIC(3,2),
  review_count INTEGER DEFAULT 0,
  total_inspections INTEGER DEFAULT 0,
  pass_rate NUMERIC(5,2),
  typical_cost_range VARCHAR(100),
  payment_terms TEXT,
  status VARCHAR(50) DEFAULT 'ACTIVE'::character varying,
  is_preferred BOOLEAN DEFAULT false,
  notes TEXT,
  tags TEXT[] DEFAULT '{}'::text[],
  metadata JSONB,
  created_by UUID,
  updated_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE inspection_agencies ADD CONSTRAINT inspection_agencies_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE inspection_agencies ADD CONSTRAINT inspection_agencies_agency_code_key UNIQUE (agency_code);

-- Indexes
CREATE UNIQUE INDEX inspection_agencies_agency_code_key ON public.inspection_agencies USING btree (agency_code);
CREATE INDEX idx_inspection_agencies_industry ON public.inspection_agencies USING gin (industry_focus);
CREATE INDEX idx_inspection_agencies_preferred ON public.inspection_agencies USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_inspection_agencies_rating ON public.inspection_agencies USING btree (rating DESC);
CREATE INDEX idx_inspection_agencies_status ON public.inspection_agencies USING btree (status);
CREATE INDEX idx_inspection_agencies_types ON public.inspection_agencies USING gin (inspection_types);

-- Table: incoterm_cost_templates (Dependency Level: 0)
CREATE TABLE incoterm_cost_templates (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  incoterm_code TEXT NOT NULL,
  cost_items JSONB NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE incoterm_cost_templates ADD CONSTRAINT incoterm_cost_templates_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE incoterm_cost_templates ADD CONSTRAINT incoterm_cost_templates_code_key UNIQUE (incoterm_code);

-- Indexes
CREATE UNIQUE INDEX incoterm_cost_templates_code_key ON public.incoterm_cost_templates USING btree (incoterm_code);

-- Table: freight_forwarders (Dependency Level: 0)
CREATE TABLE freight_forwarders (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  company_name VARCHAR(200) NOT NULL,
  company_code VARCHAR(50),
  short_name VARCHAR(100),
  contact_person VARCHAR(100),
  contact_title VARCHAR(50),
  email VARCHAR(200),
  phone VARCHAR(50),
  mobile VARCHAR(50),
  wechat_id VARCHAR(100),
  address TEXT,
  website VARCHAR(200),
  license_number VARCHAR(100),
  nvocc_license VARCHAR(100),
  iata_code VARCHAR(50),
  fmc_license VARCHAR(100),
  transport_modes TEXT[] DEFAULT '{}'::text[],
  shipping_lines TEXT[] DEFAULT '{}'::text[],
  airlines TEXT[] DEFAULT '{}'::text[],
  service_routes TEXT[] DEFAULT '{}'::text[],
  main_ports TEXT[] DEFAULT '{}'::text[],
  has_port_agent BOOLEAN DEFAULT false,
  has_customs_clearance BOOLEAN DEFAULT false,
  has_warehouse BOOLEAN DEFAULT false,
  warehouse_locations TEXT[] DEFAULT '{}'::text[],
  has_trucking BOOLEAN DEFAULT false,
  has_insurance BOOLEAN DEFAULT false,
  has_consolidation BOOLEAN DEFAULT false,
  tracking_system_url VARCHAR(200),
  has_api BOOLEAN DEFAULT false,
  rating NUMERIC(3,2),
  review_count INTEGER DEFAULT 0,
  total_shipments INTEGER DEFAULT 0,
  on_time_rate NUMERIC(5,2),
  payment_terms TEXT,
  credit_limit NUMERIC(15,2),
  status VARCHAR(50) DEFAULT 'ACTIVE'::character varying,
  is_preferred BOOLEAN DEFAULT false,
  notes TEXT,
  tags TEXT[] DEFAULT '{}'::text[],
  metadata JSONB,
  created_by UUID,
  updated_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE freight_forwarders ADD CONSTRAINT freight_forwarders_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE freight_forwarders ADD CONSTRAINT freight_forwarders_company_code_key UNIQUE (company_code);

-- Indexes
CREATE UNIQUE INDEX freight_forwarders_company_code_key ON public.freight_forwarders USING btree (company_code);
CREATE INDEX idx_freight_forwarders_modes ON public.freight_forwarders USING gin (transport_modes);
CREATE INDEX idx_freight_forwarders_preferred ON public.freight_forwarders USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_freight_forwarders_rating ON public.freight_forwarders USING btree (rating DESC);
CREATE INDEX idx_freight_forwarders_routes ON public.freight_forwarders USING gin (service_routes);
CREATE INDEX idx_freight_forwarders_status ON public.freight_forwarders USING btree (status);


-- =====================================================
-- Dependency Level: 5
-- =====================================================

-- Table: customs_clearance (Dependency Level: 5)
CREATE TABLE customs_clearance (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  shipment_id TEXT NOT NULL,
  customs_declaration_number TEXT,
  customs_date DATE,
  customs_office TEXT,
  customs_broker TEXT,
  commercial_invoice_number TEXT,
  status TEXT NOT NULL DEFAULT 'preparing'::text,
  submitted_at TIMESTAMP WITH TIME ZONE,
  cleared_at TIMESTAMP WITH TIME ZONE,
  documents JSONB,
  notes TEXT,
  created_by TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Primary Key
ALTER TABLE customs_clearance ADD CONSTRAINT customs_clearance_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE customs_clearance ADD CONSTRAINT customs_clearance_shipment_id_fkey FOREIGN KEY (shipment_id) REFERENCES shipments (id);

-- Indexes
CREATE INDEX idx_customs_clearance_shipment_id ON public.customs_clearance USING btree (shipment_id);
CREATE INDEX idx_customs_clearance_status ON public.customs_clearance USING btree (status);
CREATE INDEX idx_customs_clearance_customs_date ON public.customs_clearance USING btree (customs_date);
CREATE UNIQUE INDEX idx_customs_clearance_shipment ON public.customs_clearance USING btree (shipment_id);


-- =====================================================
-- Dependency Level: 0
-- =====================================================

-- Table: certifications (Dependency Level: 0)
CREATE TABLE certifications (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  name_cn TEXT NOT NULL,
  issuer TEXT,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE certifications ADD CONSTRAINT certifications_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE certifications ADD CONSTRAINT certifications_code_key UNIQUE (code);

-- Indexes
CREATE UNIQUE INDEX certifications_code_key ON public.certifications USING btree (code);

-- Table: audit_logs (Dependency Level: 0)
CREATE TABLE audit_logs (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  action TEXT NOT NULL,
  old_data JSONB,
  new_data JSONB,
  changed_fields TEXT[],
  user_id UUID,
  user_email TEXT,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id);

-- Indexes
CREATE INDEX idx_audit_logs_action ON public.audit_logs USING btree (action);
CREATE INDEX idx_audit_logs_created_at ON public.audit_logs USING btree (created_at DESC);
CREATE INDEX idx_audit_logs_record_id ON public.audit_logs USING btree (record_id);
CREATE INDEX idx_audit_logs_table_name ON public.audit_logs USING btree (table_name);
CREATE INDEX idx_audit_logs_user_id ON public.audit_logs USING btree (user_id);

-- Table: app_config (Dependency Level: 0)
CREATE TABLE app_config (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  config_key VARCHAR(100) NOT NULL,
  config_name VARCHAR(200) NOT NULL,
  config_description TEXT,
  config_value JSONB NOT NULL,
  config_type VARCHAR(50) NOT NULL,
  config_group VARCHAR(50),
  is_active BOOLEAN DEFAULT true,
  is_required BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_by UUID
);

-- Primary Key
ALTER TABLE app_config ADD CONSTRAINT app_config_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE app_config ADD CONSTRAINT app_config_config_key_key UNIQUE (config_key);

-- Foreign Keys
ALTER TABLE app_config ADD CONSTRAINT app_config_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX app_config_config_key_key ON public.app_config USING btree (config_key);
CREATE INDEX idx_app_config_key ON public.app_config USING btree (config_key);
CREATE INDEX idx_app_config_type ON public.app_config USING btree (config_type);
CREATE INDEX idx_app_config_active ON public.app_config USING btree (is_active);

-- Table: customs_brokers (Dependency Level: 0)
CREATE TABLE customs_brokers (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  broker_name VARCHAR(200) NOT NULL,
  broker_code VARCHAR(50),
  short_name VARCHAR(100),
  contact_person VARCHAR(100),
  contact_title VARCHAR(50),
  email VARCHAR(200),
  phone VARCHAR(50),
  mobile VARCHAR(50),
  wechat_id VARCHAR(100),
  address TEXT,
  website VARCHAR(200),
  customs_code VARCHAR(100),
  license_number VARCHAR(100),
  license_expire_date DATE,
  aeo_certification VARCHAR(50),
  service_ports TEXT[] DEFAULT '{}'::text[],
  service_types TEXT[] DEFAULT '{}'::text[],
  licensed_products TEXT[] DEFAULT '{}'::text[],
  special_capabilities TEXT[] DEFAULT '{}'::text[],
  has_inspection_service BOOLEAN DEFAULT false,
  has_fumigation_service BOOLEAN DEFAULT false,
  has_eport BOOLEAN DEFAULT false,
  has_customs_system BOOLEAN DEFAULT false,
  rating NUMERIC(3,2),
  review_count INTEGER DEFAULT 0,
  total_declarations INTEGER DEFAULT 0,
  clearance_time_avg INTEGER,
  typical_fee_range VARCHAR(100),
  payment_terms TEXT,
  status VARCHAR(50) DEFAULT 'ACTIVE'::character varying,
  is_preferred BOOLEAN DEFAULT false,
  notes TEXT,
  tags TEXT[] DEFAULT '{}'::text[],
  metadata JSONB,
  created_by UUID,
  updated_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE customs_brokers ADD CONSTRAINT customs_brokers_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE customs_brokers ADD CONSTRAINT customs_brokers_broker_code_key UNIQUE (broker_code);

-- Indexes
CREATE UNIQUE INDEX customs_brokers_broker_code_key ON public.customs_brokers USING btree (broker_code);
CREATE INDEX idx_customs_brokers_ports ON public.customs_brokers USING gin (service_ports);
CREATE INDEX idx_customs_brokers_preferred ON public.customs_brokers USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_customs_brokers_rating ON public.customs_brokers USING btree (rating DESC);
CREATE INDEX idx_customs_brokers_status ON public.customs_brokers USING btree (status);

-- Table: customers (Dependency Level: 0)
CREATE TABLE customers (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  customer_number TEXT NOT NULL,
  name TEXT NOT NULL,
  name_cn TEXT,
  type TEXT DEFAULT 'Prospect'::text,
  industry TEXT,
  country TEXT NOT NULL,
  city TEXT,
  address TEXT,
  website TEXT,
  tax_id TEXT,
  rating INTEGER DEFAULT 0,
  credit_limit NUMERIC(15,2) DEFAULT 0,
  payment_term TEXT DEFAULT 'T/T'::text,
  currency TEXT DEFAULT 'CNY'::text,
  email TEXT,
  phone TEXT,
  tags TEXT[] DEFAULT '{}'::text[],
  source TEXT DEFAULT 'Other'::text,
  notes TEXT,
  owner_id UUID,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  short_name TEXT
);

-- Primary Key
ALTER TABLE customers ADD CONSTRAINT customers_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE customers ADD CONSTRAINT customers_customer_number_key UNIQUE (customer_number);

-- Foreign Keys
ALTER TABLE customers ADD CONSTRAINT customers_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE customers ADD CONSTRAINT customers_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX customers_customer_number_key ON public.customers USING btree (customer_number);
CREATE INDEX idx_customers_country ON public.customers USING btree (country);
CREATE INDEX idx_customers_created_at ON public.customers USING btree (created_at DESC);
CREATE INDEX idx_customers_industry ON public.customers USING btree (industry);
CREATE INDEX idx_customers_owner_id ON public.customers USING btree (owner_id);
CREATE INDEX idx_customers_rating ON public.customers USING btree (rating);
CREATE INDEX idx_customers_type ON public.customers USING btree (type);
CREATE INDEX idx_customers_short_name ON public.customers USING btree (short_name);


-- =====================================================
-- Dependency Level: 1
-- =====================================================

-- Table: customer_contacts (Dependency Level: 1)
CREATE TABLE customer_contacts (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  customer_id TEXT NOT NULL,
  name TEXT NOT NULL,
  position TEXT,
  department TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  mobile TEXT,
  wechat TEXT,
  whatsapp TEXT,
  is_primary BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE customer_contacts ADD CONSTRAINT customer_contacts_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE customer_contacts ADD CONSTRAINT customer_contacts_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);

-- Indexes
CREATE INDEX idx_customer_contacts_customer_id ON public.customer_contacts USING btree (customer_id);
CREATE INDEX idx_customer_contacts_email ON public.customer_contacts USING btree (email);
CREATE INDEX idx_customer_contacts_is_primary ON public.customer_contacts USING btree (customer_id, is_primary);


-- =====================================================
-- Dependency Level: 0
-- =====================================================

-- Table: payment_terms (Dependency Level: 0)
CREATE TABLE payment_terms (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  name_cn TEXT NOT NULL,
  type TEXT NOT NULL,
  days INTEGER,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE payment_terms ADD CONSTRAINT payment_terms_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE payment_terms ADD CONSTRAINT payment_terms_code_key UNIQUE (code);

-- Indexes
CREATE UNIQUE INDEX payment_terms_code_key ON public.payment_terms USING btree (code);


-- =====================================================
-- Dependency Level: 3
-- =====================================================

-- Table: orders (Dependency Level: 3)
CREATE TABLE orders (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  order_number TEXT NOT NULL,
  project_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  quotation_id TEXT,
  status TEXT DEFAULT 'Confirmed'::text,
  currency TEXT DEFAULT 'CNY'::text,
  exchange_rate NUMERIC(10,4) DEFAULT 1.0,
  incoterm TEXT DEFAULT 'FOB'::text,
  port_of_loading TEXT,
  port_of_destination TEXT,
  shipping_method TEXT,
  payment_term TEXT DEFAULT 'T/T'::text,
  total_amount NUMERIC(15,2) NOT NULL,
  paid_amount NUMERIC(15,2) DEFAULT 0,
  notes TEXT,
  created_by UUID NOT NULL,
  order_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expected_delivery_date TIMESTAMP WITH TIME ZONE,
  actual_delivery_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  business_model TEXT DEFAULT 'trading'::text
);

-- Primary Key
ALTER TABLE orders ADD CONSTRAINT orders_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE orders ADD CONSTRAINT orders_order_number_key UNIQUE (order_number);

-- Foreign Keys
ALTER TABLE orders ADD CONSTRAINT orders_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE orders ADD CONSTRAINT orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE orders ADD CONSTRAINT orders_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE orders ADD CONSTRAINT orders_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

-- Indexes
CREATE UNIQUE INDEX orders_order_number_key ON public.orders USING btree (order_number);
CREATE INDEX idx_orders_created_by ON public.orders USING btree (created_by);
CREATE INDEX idx_orders_customer_id ON public.orders USING btree (customer_id);
CREATE INDEX idx_orders_expected_delivery_date ON public.orders USING btree (expected_delivery_date);
CREATE INDEX idx_orders_order_date ON public.orders USING btree (order_date DESC);
CREATE INDEX idx_orders_project_id ON public.orders USING btree (project_id);
CREATE INDEX idx_orders_quotation_id ON public.orders USING btree (quotation_id);
CREATE INDEX idx_orders_status ON public.orders USING btree (status);
CREATE INDEX idx_orders_incoterm ON public.orders USING btree (incoterm);
CREATE INDEX idx_orders_payment_term ON public.orders USING btree (payment_term);


-- =====================================================
-- Dependency Level: 4
-- =====================================================

-- Table: order_payments (Dependency Level: 4)
CREATE TABLE order_payments (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  order_id TEXT NOT NULL,
  payment_type TEXT NOT NULL,
  amount NUMERIC(15,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD'::text,
  payment_date DATE NOT NULL,
  payment_method TEXT,
  bank_reference TEXT,
  receiving_bank TEXT,
  receipt_files JSONB,
  verification_status TEXT NOT NULL DEFAULT 'pending'::text,
  verified_by TEXT,
  verified_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_by TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Primary Key
ALTER TABLE order_payments ADD CONSTRAINT order_payments_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE order_payments ADD CONSTRAINT order_payments_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);

-- Indexes
CREATE INDEX idx_order_payments_order_id ON public.order_payments USING btree (order_id);
CREATE INDEX idx_order_payments_payment_date ON public.order_payments USING btree (payment_date);
CREATE INDEX idx_order_payments_verification_status ON public.order_payments USING btree (verification_status);


-- =====================================================
-- Dependency Level: 5
-- =====================================================

-- Table: product_cost_history (Dependency Level: 5)
CREATE TABLE product_cost_history (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  product_id TEXT,
  supplier_id TEXT,
  purchase_order_id TEXT,
  purchase_order_item_id TEXT,
  unit_cost NUMERIC(15,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'CNY'::text,
  quantity INTEGER NOT NULL,
  total_cost NUMERIC(15,2) NOT NULL,
  tax_included BOOLEAN DEFAULT true,
  tax_rate NUMERIC(5,2),
  cost_without_tax NUMERIC(15,2),
  order_date TIMESTAMP WITH TIME ZONE NOT NULL,
  incoterm TEXT,
  lead_time_days INTEGER,
  is_active BOOLEAN DEFAULT true,
  notes TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  product_sku TEXT,
  product_name TEXT
);

-- Primary Key
ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders (id);
ALTER TABLE product_cost_history ADD CONSTRAINT product_cost_history_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

-- Indexes
CREATE INDEX idx_product_cost_history_supplier_product ON public.product_cost_history USING btree (supplier_id, product_id);
CREATE INDEX idx_product_cost_history_order_date ON public.product_cost_history USING btree (order_date DESC);
CREATE INDEX idx_product_cost_history_purchase_order ON public.product_cost_history USING btree (purchase_order_id);
CREATE UNIQUE INDEX idx_product_cost_history_sku_active_unique ON public.product_cost_history USING btree (product_sku) WHERE ((is_active = true) AND (product_sku IS NOT NULL));
CREATE INDEX idx_product_cost_history_sku_active ON public.product_cost_history USING btree (product_sku, is_active, order_date DESC) WHERE (is_active = true);
CREATE INDEX idx_product_cost_history_sku ON public.product_cost_history USING btree (product_sku);
CREATE INDEX idx_product_cost_history_supplier_sku ON public.product_cost_history USING btree (supplier_id, product_sku, order_date DESC);


-- =====================================================
-- Dependency Level: 0
-- =====================================================

-- Table: product_categories (Dependency Level: 0)
CREATE TABLE product_categories (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  name TEXT NOT NULL,
  name_cn TEXT,
  description TEXT,
  parent_id TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE product_categories ADD CONSTRAINT product_categories_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE product_categories ADD CONSTRAINT product_categories_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES product_categories (id);

-- Indexes
CREATE INDEX idx_product_categories_is_active ON public.product_categories USING btree (is_active);
CREATE INDEX idx_product_categories_parent_id ON public.product_categories USING btree (parent_id);
CREATE INDEX idx_product_categories_sort_order ON public.product_categories USING btree (sort_order);

-- Table: ports (Dependency Level: 0)
CREATE TABLE ports (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  name_cn TEXT NOT NULL,
  country TEXT NOT NULL,
  country_cn TEXT NOT NULL,
  city TEXT,
  type TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE ports ADD CONSTRAINT ports_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE ports ADD CONSTRAINT ports_code_key UNIQUE (code);

-- Indexes
CREATE UNIQUE INDEX ports_code_key ON public.ports USING btree (code);


-- =====================================================
-- Dependency Level: 4
-- =====================================================

-- Table: order_items (Dependency Level: 4)
CREATE TABLE order_items (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  order_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  description TEXT,
  quantity NUMERIC(15,3) NOT NULL,
  unit TEXT DEFAULT 'pcs'::text,
  unit_price NUMERIC(15,2) NOT NULL,
  subtotal NUMERIC(15,2) NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  product_name_cn TEXT,
  sku TEXT,
  part_number TEXT,
  currency TEXT DEFAULT 'CNY'::text,
  sort_order INTEGER DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE order_items ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE order_items ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);
ALTER TABLE order_items ADD CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);

-- Indexes
CREATE INDEX idx_order_items_order_id ON public.order_items USING btree (order_id);
CREATE INDEX idx_order_items_product_id ON public.order_items USING btree (product_id);
CREATE INDEX idx_order_items_sku ON public.order_items USING btree (sku);


-- =====================================================
-- Dependency Level: 1
-- =====================================================

-- Table: leads (Dependency Level: 1)
CREATE TABLE leads (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  lead_number TEXT NOT NULL,
  company_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  country TEXT NOT NULL,
  industry TEXT,
  source TEXT DEFAULT 'Other'::text,
  status TEXT DEFAULT 'New'::text,
  score INTEGER DEFAULT 0,
  notes TEXT,
  owner_id UUID NOT NULL,
  converted BOOLEAN DEFAULT false,
  converted_to_customer_id TEXT,
  converted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE leads ADD CONSTRAINT leads_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE leads ADD CONSTRAINT leads_lead_number_key UNIQUE (lead_number);

-- Foreign Keys
ALTER TABLE leads ADD CONSTRAINT leads_converted_to_customer_id_fkey FOREIGN KEY (converted_to_customer_id) REFERENCES customers (id);
ALTER TABLE leads ADD CONSTRAINT leads_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES users (id);

-- Indexes
CREATE UNIQUE INDEX leads_lead_number_key ON public.leads USING btree (lead_number);
CREATE INDEX idx_leads_converted ON public.leads USING btree (converted);
CREATE INDEX idx_leads_country ON public.leads USING btree (country);
CREATE INDEX idx_leads_created_at ON public.leads USING btree (created_at DESC);
CREATE INDEX idx_leads_industry ON public.leads USING btree (industry);
CREATE INDEX idx_leads_owner_id ON public.leads USING btree (owner_id);
CREATE INDEX idx_leads_status ON public.leads USING btree (status);


-- =====================================================
-- Dependency Level: 5
-- =====================================================

-- Table: invoices (Dependency Level: 5)
CREATE TABLE invoices (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  invoice_type TEXT NOT NULL,
  invoice_number TEXT NOT NULL,
  order_id TEXT NOT NULL,
  shipment_id TEXT,
  invoice_date DATE NOT NULL,
  due_date DATE,
  customer_info JSONB NOT NULL,
  items JSONB NOT NULL,
  subtotal NUMERIC(15,2) NOT NULL,
  tax_amount NUMERIC(15,2) DEFAULT 0,
  total_amount NUMERIC(15,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD'::text,
  payment_terms TEXT,
  incoterm TEXT,
  delivery_terms TEXT,
  status TEXT NOT NULL DEFAULT 'draft'::text,
  file_path TEXT,
  notes TEXT,
  created_by TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  additional_charges JSONB,
  additional_amount NUMERIC(15,2) DEFAULT 0,
  document_path TEXT,
  document_url TEXT
);

-- Primary Key
ALTER TABLE invoices ADD CONSTRAINT invoices_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE invoices ADD CONSTRAINT invoices_invoice_number_key UNIQUE (invoice_number);

-- Foreign Keys
ALTER TABLE invoices ADD CONSTRAINT invoices_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);
ALTER TABLE invoices ADD CONSTRAINT invoices_shipment_id_fkey FOREIGN KEY (shipment_id) REFERENCES shipments (id);

-- Indexes
CREATE UNIQUE INDEX invoices_invoice_number_key ON public.invoices USING btree (invoice_number);
CREATE INDEX idx_invoices_order_id ON public.invoices USING btree (order_id);
CREATE INDEX idx_invoices_shipment_id ON public.invoices USING btree (shipment_id);
CREATE INDEX idx_invoices_invoice_type ON public.invoices USING btree (invoice_type);
CREATE INDEX idx_invoices_invoice_number ON public.invoices USING btree (invoice_number);
CREATE INDEX idx_invoices_invoice_date ON public.invoices USING btree (invoice_date);


-- =====================================================
-- Dependency Level: 0
-- =====================================================

-- Table: insurance_companies (Dependency Level: 0)
CREATE TABLE insurance_companies (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  company_name VARCHAR(200) NOT NULL,
  company_code VARCHAR(50),
  short_name VARCHAR(100),
  contact_person VARCHAR(100),
  contact_title VARCHAR(50),
  email VARCHAR(200),
  phone VARCHAR(50),
  mobile VARCHAR(50),
  wechat_id VARCHAR(100),
  address TEXT,
  website VARCHAR(200),
  license_number VARCHAR(100),
  registration_capital NUMERIC(15,2),
  solvency_ratio NUMERIC(5,2),
  insurance_types TEXT[] DEFAULT '{}'::text[],
  coverage_types TEXT[] DEFAULT '{}'::text[],
  coverage_areas TEXT[] DEFAULT '{}'::text[],
  max_coverage_amount NUMERIC(15,2),
  min_premium NUMERIC(10,2),
  typical_premium_rate VARCHAR(50),
  claim_settlement_period INTEGER,
  claim_settlement_rate NUMERIC(5,2),
  rating NUMERIC(3,2),
  review_count INTEGER DEFAULT 0,
  total_policies INTEGER DEFAULT 0,
  payment_terms TEXT,
  status VARCHAR(50) DEFAULT 'ACTIVE'::character varying,
  is_preferred BOOLEAN DEFAULT false,
  notes TEXT,
  tags TEXT[] DEFAULT '{}'::text[],
  metadata JSONB,
  created_by UUID,
  updated_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE insurance_companies ADD CONSTRAINT insurance_companies_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE insurance_companies ADD CONSTRAINT insurance_companies_company_code_key UNIQUE (company_code);

-- Indexes
CREATE UNIQUE INDEX insurance_companies_company_code_key ON public.insurance_companies USING btree (company_code);
CREATE INDEX idx_insurance_companies_preferred ON public.insurance_companies USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_insurance_companies_rating ON public.insurance_companies USING btree (rating DESC);
CREATE INDEX idx_insurance_companies_status ON public.insurance_companies USING btree (status);
CREATE INDEX idx_insurance_companies_types ON public.insurance_companies USING gin (insurance_types);

-- Table: order_document_requirements (Dependency Level: 0)
CREATE TABLE order_document_requirements (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  order_status TEXT NOT NULL,
  document_type TEXT NOT NULL,
  document_name TEXT NOT NULL,
  is_required BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Primary Key
ALTER TABLE order_document_requirements ADD CONSTRAINT order_document_requirements_pkey PRIMARY KEY (id);

-- Indexes
CREATE UNIQUE INDEX idx_order_doc_req_unique ON public.order_document_requirements USING btree (order_status, document_type);


-- =====================================================
-- Dependency Level: 4
-- =====================================================

-- Table: order_cost_allocations (Dependency Level: 4)
CREATE TABLE order_cost_allocations (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  order_id TEXT NOT NULL,
  quotation_id TEXT,
  order_item_id TEXT,
  product_id TEXT,
  product_name TEXT NOT NULL,
  sku TEXT,
  part_number TEXT,
  quantity NUMERIC(15,3) NOT NULL,
  product_cost NUMERIC(15,2) NOT NULL,
  domestic_transport_allocated NUMERIC(15,2) DEFAULT 0,
  customs_clearance_allocated NUMERIC(15,2) DEFAULT 0,
  port_charges_allocated NUMERIC(15,2) DEFAULT 0,
  inspection_allocated NUMERIC(15,2) DEFAULT 0,
  international_freight_allocated NUMERIC(15,2) DEFAULT 0,
  insurance_allocated NUMERIC(15,2) DEFAULT 0,
  import_duty_allocated NUMERIC(15,2) DEFAULT 0,
  destination_clearance_allocated NUMERIC(15,2) DEFAULT 0,
  destination_transport_allocated NUMERIC(15,2) DEFAULT 0,
  allocation_method TEXT,
  allocation_ratio NUMERIC(10,6),
  total_cost_per_unit NUMERIC(15,2),
  selling_price_per_unit NUMERIC(15,2),
  profit_margin NUMERIC(5,2),
  currency TEXT DEFAULT 'CNY'::text,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE order_cost_allocations ADD CONSTRAINT order_cost_allocations_pkey PRIMARY KEY (id);

-- Foreign Keys
ALTER TABLE order_cost_allocations ADD CONSTRAINT order_cost_allocations_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);

-- Indexes
CREATE INDEX idx_order_cost_allocations_order_id ON public.order_cost_allocations USING btree (order_id);
CREATE INDEX idx_order_cost_allocations_quotation_id ON public.order_cost_allocations USING btree (quotation_id);
CREATE INDEX idx_order_cost_allocations_product_id ON public.order_cost_allocations USING btree (product_id);
CREATE INDEX idx_order_cost_allocations_sku ON public.order_cost_allocations USING btree (sku);


-- =====================================================
-- Dependency Level: 0
-- =====================================================

-- Table: logistics_providers (Dependency Level: 0)
CREATE TABLE logistics_providers (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  company_name VARCHAR(200) NOT NULL,
  company_code VARCHAR(50),
  short_name VARCHAR(100),
  contact_person VARCHAR(100),
  contact_title VARCHAR(50),
  email VARCHAR(200),
  phone VARCHAR(50),
  mobile VARCHAR(50),
  wechat_id VARCHAR(100),
  address TEXT,
  website VARCHAR(200),
  service_types TEXT[] DEFAULT '{}'::text[],
  service_areas TEXT[] DEFAULT '{}'::text[],
  transport_modes TEXT[] DEFAULT '{}'::text[],
  has_own_fleet BOOLEAN DEFAULT false,
  vehicle_types TEXT[] DEFAULT '{}'::text[],
  special_vehicles TEXT[] DEFAULT '{}'::text[],
  has_warehouse BOOLEAN DEFAULT false,
  warehouse_area NUMERIC(10,2),
  warehouse_locations TEXT[] DEFAULT '{}'::text[],
  rating NUMERIC(3,2),
  review_count INTEGER DEFAULT 0,
  total_orders INTEGER DEFAULT 0,
  on_time_rate NUMERIC(5,2),
  payment_terms TEXT,
  credit_limit NUMERIC(15,2),
  status VARCHAR(50) DEFAULT 'ACTIVE'::character varying,
  is_preferred BOOLEAN DEFAULT false,
  notes TEXT,
  tags TEXT[] DEFAULT '{}'::text[],
  metadata JSONB,
  created_by UUID,
  updated_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Primary Key
ALTER TABLE logistics_providers ADD CONSTRAINT logistics_providers_pkey PRIMARY KEY (id);

-- Unique Constraints
ALTER TABLE logistics_providers ADD CONSTRAINT logistics_providers_company_code_key UNIQUE (company_code);

-- Indexes
CREATE UNIQUE INDEX logistics_providers_company_code_key ON public.logistics_providers USING btree (company_code);
CREATE INDEX idx_logistics_providers_preferred ON public.logistics_providers USING btree (is_preferred) WHERE (is_preferred = true);
CREATE INDEX idx_logistics_providers_rating ON public.logistics_providers USING btree (rating DESC);
CREATE INDEX idx_logistics_providers_service_types ON public.logistics_providers USING gin (service_types);
CREATE INDEX idx_logistics_providers_status ON public.logistics_providers USING btree (status);


