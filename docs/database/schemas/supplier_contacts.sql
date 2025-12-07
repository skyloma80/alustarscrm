-- =====================================================
-- Table: supplier_contacts
-- Generated: 2025-12-07 21:49:07
-- =====================================================

CREATE TABLE supplier_contacts (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   supplier_id text NOT NULL,   name text NOT NULL,   position text,   department text,   email text NOT NULL,   phone text,   mobile text,   wechat text,   whatsapp text,   is_primary boolean DEFAULT false,   notes text,   avatar_url text,   created_at timestamp with time zone DEFAULT now(),   updated_at timestamp with time zone DEFAULT now() ); 

ALTER TABLE supplier_contacts ADD CONSTRAINT supplier_contacts_pkey PRIMARY KEY (id);

ALTER TABLE supplier_contacts ADD CONSTRAINT supplier_contacts_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id);

CREATE INDEX idx_supplier_contacts_email ON public.supplier_contacts USING btree (email);
CREATE INDEX idx_supplier_contacts_is_primary ON public.supplier_contacts USING btree (supplier_id, is_primary);
CREATE INDEX idx_supplier_contacts_supplier_id ON public.supplier_contacts USING btree (supplier_id);

