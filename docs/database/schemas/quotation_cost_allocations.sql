-- =====================================================
-- Table: quotation_cost_allocations
-- Generated: 2025-12-07 21:49:00
-- =====================================================

CREATE TABLE quotation_cost_allocations (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   quotation_id text,   quotation_draft_id text,   quotation_item_id text,   product_id text,   product_name text NOT NULL,   quantity integer NOT NULL,   product_cost numeric(15,2) NOT NULL,   domestic_transport_allocated numeric(15,2) DEFAULT 0,   customs_clearance_allocated numeric(15,2) DEFAULT 0,   port_charges_allocated numeric(15,2) DEFAULT 0,   inspection_allocated numeric(15,2) DEFAULT 0,   international_freight_allocated numeric(15,2) DEFAULT 0,   insurance_allocated numeric(15,2) DEFAULT 0,   import_duty_allocated numeric(15,2) DEFAULT 0,   destination_clearance_allocated numeric(15,2) DEFAULT 0,   destination_transport_allocated numeric(15,2) DEFAULT 0,   allocation_method text,   allocation_ratio numeric(10,6),   total_cost_per_unit numeric(15,2),   selling_price_per_unit numeric(15,2),   profit_margin numeric(5,2),   created_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_pkey PRIMARY KEY (id);

ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id);
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_quotation_draft_id_fkey FOREIGN KEY (quotation_draft_id) REFERENCES quotation_drafts (id);
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);
ALTER TABLE quotation_cost_allocations ADD CONSTRAINT quotation_cost_allocations_quotation_item_id_fkey FOREIGN KEY (quotation_item_id) REFERENCES quotation_items (id);

CREATE INDEX idx_quotation_cost_allocations_draft_id ON public.quotation_cost_allocations USING btree (quotation_draft_id);
CREATE INDEX idx_quotation_cost_allocations_item_id ON public.quotation_cost_allocations USING btree (quotation_item_id);
CREATE INDEX idx_quotation_cost_allocations_quotation_id ON public.quotation_cost_allocations USING btree (quotation_id);

