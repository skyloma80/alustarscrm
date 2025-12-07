-- =====================================================
-- Table: order_cost_allocations
-- Generated: 2025-12-07 21:48:54
-- =====================================================

CREATE TABLE order_cost_allocations (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   order_id text NOT NULL,   quotation_id text,   order_item_id text,   product_id text,   product_name text NOT NULL,   sku text,   part_number text,   quantity numeric(15,3) NOT NULL,   product_cost numeric(15,2) NOT NULL,   domestic_transport_allocated numeric(15,2) DEFAULT 0,   customs_clearance_allocated numeric(15,2) DEFAULT 0,   port_charges_allocated numeric(15,2) DEFAULT 0,   inspection_allocated numeric(15,2) DEFAULT 0,   international_freight_allocated numeric(15,2) DEFAULT 0,   insurance_allocated numeric(15,2) DEFAULT 0,   import_duty_allocated numeric(15,2) DEFAULT 0,   destination_clearance_allocated numeric(15,2) DEFAULT 0,   destination_transport_allocated numeric(15,2) DEFAULT 0,   allocation_method text,   allocation_ratio numeric(10,6),   total_cost_per_unit numeric(15,2),   selling_price_per_unit numeric(15,2),   profit_margin numeric(5,2),   currency text DEFAULT 'CNY'::text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE order_cost_allocations ADD CONSTRAINT order_cost_allocations_pkey PRIMARY KEY (id);

ALTER TABLE order_cost_allocations ADD CONSTRAINT order_cost_allocations_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders (id);

CREATE INDEX idx_order_cost_allocations_order_id ON public.order_cost_allocations USING btree (order_id);
CREATE INDEX idx_order_cost_allocations_quotation_id ON public.order_cost_allocations USING btree (quotation_id);
CREATE INDEX idx_order_cost_allocations_product_id ON public.order_cost_allocations USING btree (product_id);
CREATE INDEX idx_order_cost_allocations_sku ON public.order_cost_allocations USING btree (sku);

