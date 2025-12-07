-- =====================================================
-- Migration: 012
-- Table: order_document_requirements
-- Dependency Level: 0
-- Generated: 2025-12-07 22:04:27
-- =====================================================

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
