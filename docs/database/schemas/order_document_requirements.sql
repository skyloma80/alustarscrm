-- =====================================================
-- Table: order_document_requirements
-- Generated: 2025-12-07 21:48:54
-- =====================================================

CREATE TABLE order_document_requirements (   id text NOT NULL DEFAULT (gen_random_uuid())::text,   order_status text NOT NULL,   document_type text NOT NULL,   document_name text NOT NULL,   is_required boolean NOT NULL DEFAULT false,   sort_order integer DEFAULT 0,   description text,   created_at timestamp with time zone NOT NULL DEFAULT now() ); 

ALTER TABLE order_document_requirements ADD CONSTRAINT order_document_requirements_pkey PRIMARY KEY (id);

CREATE UNIQUE INDEX idx_order_doc_req_unique ON public.order_document_requirements USING btree (order_status, document_type);

