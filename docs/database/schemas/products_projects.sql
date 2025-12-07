-- =====================================================
-- Table: products_projects
-- Generated: 2025-12-07 21:48:58
-- =====================================================

CREATE TABLE products_projects (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   product_id text NOT NULL,   project_id text NOT NULL,   added_by uuid,   added_at timestamp with time zone DEFAULT now(),   notes text,   selected_quotation_item_id text,   selected_supplier_id text,   estimated_cost numeric(15,2),   cost_source text,   cost_updated_at timestamp with time zone,   cost_currency text DEFAULT 'USD'::text,   exchange_rate numeric(10,4) DEFAULT 1.0,   cost_notes text ); 

ALTER TABLE products_projects ADD CONSTRAINT products_projects_pkey PRIMARY KEY (id);

ALTER TABLE products_projects ADD CONSTRAINT products_projects_product_id_project_id_key UNIQUE (product_id, project_id);

ALTER TABLE products_projects ADD CONSTRAINT products_projects_added_by_fkey FOREIGN KEY (added_by) REFERENCES users (id);
ALTER TABLE products_projects ADD CONSTRAINT products_projects_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE products_projects ADD CONSTRAINT products_projects_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE products_projects ADD CONSTRAINT products_projects_selected_quotation_item_id_fkey FOREIGN KEY (selected_quotation_item_id) REFERENCES rfq_quotation_items (id);
ALTER TABLE products_projects ADD CONSTRAINT products_projects_selected_supplier_id_fkey FOREIGN KEY (selected_supplier_id) REFERENCES suppliers (id);

CREATE UNIQUE INDEX products_projects_product_id_project_id_key ON public.products_projects USING btree (product_id, project_id);
CREATE INDEX idx_products_projects_added_by ON public.products_projects USING btree (added_by);
CREATE INDEX idx_products_projects_cost_source ON public.products_projects USING btree (cost_source);
CREATE INDEX idx_products_projects_estimated_cost ON public.products_projects USING btree (estimated_cost) WHERE (estimated_cost IS NOT NULL);
CREATE INDEX idx_products_projects_product_id ON public.products_projects USING btree (product_id);
CREATE INDEX idx_products_projects_project_id ON public.products_projects USING btree (project_id);
CREATE INDEX idx_products_projects_quotation_item ON public.products_projects USING btree (selected_quotation_item_id) WHERE (selected_quotation_item_id IS NOT NULL);
CREATE INDEX idx_products_projects_supplier ON public.products_projects USING btree (selected_supplier_id) WHERE (selected_supplier_id IS NOT NULL);

