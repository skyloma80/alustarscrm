-- =====================================================
-- Table: customer_contacts
-- Generated: 2025-12-07 21:48:47
-- =====================================================

CREATE TABLE customer_contacts (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   customer_id text NOT NULL,   name text NOT NULL,   position text,   department text,   email text NOT NULL,   phone text,   mobile text,   wechat text,   whatsapp text,   is_primary boolean DEFAULT false,   notes text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE customer_contacts ADD CONSTRAINT customer_contacts_pkey PRIMARY KEY (id);

ALTER TABLE customer_contacts ADD CONSTRAINT customer_contacts_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id);

CREATE INDEX idx_customer_contacts_customer_id ON public.customer_contacts USING btree (customer_id);
CREATE INDEX idx_customer_contacts_email ON public.customer_contacts USING btree (email);
CREATE INDEX idx_customer_contacts_is_primary ON public.customer_contacts USING btree (customer_id, is_primary);

