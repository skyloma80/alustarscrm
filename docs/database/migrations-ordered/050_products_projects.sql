-- =====================================================
-- Migration: 050
-- Table: products_projects
-- Dependency Level: 5
-- Generated: 2025-12-07 22:04:27
-- =====================================================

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
