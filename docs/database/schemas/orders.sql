-- =====================================================
-- Table: orders
-- Generated: 2025-12-07 21:48:55
-- =====================================================

CREATE TABLE orders (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   order_number text NOT NULL,   project_id text NOT NULL,   customer_id text NOT NULL,   customer_name text NOT NULL,   quotation_id text,   status text DEFAULT 'Confirmed'::text,   currency text DEFAULT 'CNY'::text,   exchange_rate numeric(10,4) DEFAULT 1.0,   incoterm text DEFAULT 'FOB'::text,   port_of_loading text,   port_of_destination text,   shipping_method text,   payment_term text DEFAULT 'T/T'::text,   total_amount numeric(15,2) NOT NULL,   paid_amount numeric(15,2) DEFAULT 0,   notes text,   created_by uuid NOT NULL,   order_date timestamp with time zone DEFAULT now(),   expected_delivery_date timestamp with time zone,   actual_delivery_date timestamp with time zone,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now(),   business_model text DEFAULT 'trading'::text ); 

ALTER TABLE orders ADD CONSTRAINT orders_pkey PRIMARY KEY (id);

ALTER TABLE orders ADD CONSTRAINT orders_order_number_key UNIQUE (order_number);

ALTER TABLE orders ADD CONSTRAINT orders_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id);
ALTER TABLE orders ADD CONSTRAINT orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE orders ADD CONSTRAINT orders_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id);
ALTER TABLE orders ADD CONSTRAINT orders_quotation_id_fkey FOREIGN KEY (quotation_id) REFERENCES quotations (id);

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

