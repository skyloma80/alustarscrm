-- =====================================================
-- Table: leads
-- Generated: 2025-12-07 21:48:53
-- =====================================================

CREATE TABLE leads (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   lead_number text NOT NULL,   company_name text NOT NULL,   contact_name text NOT NULL,   email text NOT NULL,   phone text,   country text NOT NULL,   industry text,   source text DEFAULT 'Other'::text,   status text DEFAULT 'New'::text,   score integer DEFAULT 0,   notes text,   owner_id uuid NOT NULL,   converted boolean DEFAULT false,   converted_to_customer_id text,   converted_at timestamp with time zone,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE leads ADD CONSTRAINT leads_pkey PRIMARY KEY (id);

ALTER TABLE leads ADD CONSTRAINT leads_lead_number_key UNIQUE (lead_number);

ALTER TABLE leads ADD CONSTRAINT leads_converted_to_customer_id_fkey FOREIGN KEY (converted_to_customer_id) REFERENCES customers (id);
ALTER TABLE leads ADD CONSTRAINT leads_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES users (id);

CREATE UNIQUE INDEX leads_lead_number_key ON public.leads USING btree (lead_number);
CREATE INDEX idx_leads_converted ON public.leads USING btree (converted);
CREATE INDEX idx_leads_country ON public.leads USING btree (country);
CREATE INDEX idx_leads_created_at ON public.leads USING btree (created_at DESC);
CREATE INDEX idx_leads_industry ON public.leads USING btree (industry);
CREATE INDEX idx_leads_owner_id ON public.leads USING btree (owner_id);
CREATE INDEX idx_leads_status ON public.leads USING btree (status);

