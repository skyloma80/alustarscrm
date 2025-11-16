-- ==================== 文档处理系统表 ====================
-- 生成时间：2025-11-13
-- 包含：文件管理、文档处理作业、提取记录表（来自015迁移，整合文档分析功能）
-- 无ALTER操作，纯净建表SQL

-- ==================== 文件表 ====================

CREATE TABLE IF NOT EXISTS public.files (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    path TEXT NOT NULL,
    size INTEGER NOT NULL, -- 文件大小（字节）
    type TEXT NOT NULL, -- MIME类型
    tags TEXT[] DEFAULT '{}', -- 文件标签
    scope TEXT NOT NULL, -- 文件范围：project, customer, supplier, product等
    ref_id TEXT, -- 关联的记录ID
    uploaded_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    
    -- 扩展字段（来自015_unified_document_processing.sql）
    document_type TEXT DEFAULT 'general', -- general, specification, quotation, contract, etc.
    analysis_metadata JSONB DEFAULT '{}'::jsonb, -- 文档分析元数据：是否已分析、分析结果等
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 模板表 ====================

CREATE TABLE IF NOT EXISTS public.templates (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT, -- 模板分类
    status TEXT DEFAULT 'Active', -- Active, Inactive
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 文档处理作业表 ====================

CREATE TABLE IF NOT EXISTS public.document_processing_jobs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    job_number TEXT NOT NULL UNIQUE,
    
    -- 关联信息
    project_id TEXT REFERENCES public.projects(id) ON DELETE CASCADE,
    file_ids TEXT[] NOT NULL, -- 关联到files表的ID数组
    
    -- Agent配置
    agent_name TEXT NOT NULL, -- 使用的Agent名称
    agent_version TEXT DEFAULT '1.0.0',
    processing_config JSONB DEFAULT '{}'::jsonb, -- 处理配置参数
    
    -- 执行状态
    status TEXT DEFAULT 'pending', -- pending, processing, completed, failed, cancelled
    progress INTEGER DEFAULT 0, -- 0-100进度百分比
    
    -- 执行结果
    total_files_processed INTEGER DEFAULT 0,
    successful_extractions INTEGER DEFAULT 0,
    failed_extractions INTEGER DEFAULT 0,
    total_records_created INTEGER DEFAULT 0,
    total_records_updated INTEGER DEFAULT 0,
    
    -- 详细结果
    processing_summary JSONB DEFAULT '{}'::jsonb, -- 处理总结
    error_details JSONB DEFAULT '{}'::jsonb, -- 错误详情
    execution_logs TEXT[], -- 执行日志
    
    -- 执行信息
    started_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    
    -- 审计字段
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 提取记录表 ====================

CREATE TABLE IF NOT EXISTS public.extracted_records (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    job_id TEXT NOT NULL REFERENCES public.document_processing_jobs(id) ON DELETE CASCADE,
    
    -- 来源信息
    source_file_id TEXT NOT NULL REFERENCES public.files(id) ON DELETE CASCADE,
    source_location TEXT, -- 在文档中的位置（页码、工作表、行列等）
    extraction_method TEXT NOT NULL, -- agent执行方法标识
    
    -- 提取的数据
    record_type TEXT NOT NULL, -- product, supplier, contact, etc.
    raw_data JSONB NOT NULL, -- 原始提取的数据
    mapped_data JSONB, -- 映射到标准格式的数据
    
    -- 质量评估
    confidence_score DECIMAL(5,2) DEFAULT 0, -- 0-100置信度
    validation_status TEXT DEFAULT 'pending', -- pending, valid, invalid, needs_review
    validation_errors TEXT[], -- 验证错误列表
    ai_suggestions JSONB, -- AI改进建议
    
    -- 处理状态
    processing_status TEXT DEFAULT 'pending', -- pending, processed, failed, skipped
    target_table TEXT, -- 目标数据表
    target_record_id TEXT, -- 如果已插入，记录目标表的ID
    
    -- 用户反馈
    user_reviewed BOOLEAN DEFAULT false,
    user_approved BOOLEAN DEFAULT false,
    user_feedback TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- 文件表索引
CREATE INDEX IF NOT EXISTS idx_files_scope_ref_id ON public.files(scope, ref_id);
CREATE INDEX IF NOT EXISTS idx_files_document_type ON public.files(document_type);
CREATE INDEX IF NOT EXISTS idx_files_uploaded_by ON public.files(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_files_created_at ON public.files(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_files_analysis_metadata ON public.files USING gin(analysis_metadata);

-- 文档处理作业表索引
CREATE INDEX IF NOT EXISTS idx_document_processing_jobs_project_id ON public.document_processing_jobs(project_id);
CREATE INDEX IF NOT EXISTS idx_document_processing_jobs_status ON public.document_processing_jobs(status);
CREATE INDEX IF NOT EXISTS idx_document_processing_jobs_agent_name ON public.document_processing_jobs(agent_name);
CREATE INDEX IF NOT EXISTS idx_document_processing_jobs_started_by ON public.document_processing_jobs(started_by);
CREATE INDEX IF NOT EXISTS idx_document_processing_jobs_started_at ON public.document_processing_jobs(started_at DESC);

-- 提取记录表索引
CREATE INDEX IF NOT EXISTS idx_extracted_records_job_id ON public.extracted_records(job_id);
CREATE INDEX IF NOT EXISTS idx_extracted_records_source_file_id ON public.extracted_records(source_file_id);
CREATE INDEX IF NOT EXISTS idx_extracted_records_record_type ON public.extracted_records(record_type);
CREATE INDEX IF NOT EXISTS idx_extracted_records_processing_status ON public.extracted_records(processing_status);
CREATE INDEX IF NOT EXISTS idx_extracted_records_validation_status ON public.extracted_records(validation_status);
CREATE INDEX IF NOT EXISTS idx_extracted_records_user_reviewed ON public.extracted_records(user_reviewed);

-- JSONB字段索引
CREATE INDEX IF NOT EXISTS idx_document_processing_jobs_config ON public.document_processing_jobs USING gin(processing_config);
CREATE INDEX IF NOT EXISTS idx_extracted_records_raw_data ON public.extracted_records USING gin(raw_data);
CREATE INDEX IF NOT EXISTS idx_extracted_records_mapped_data ON public.extracted_records USING gin(mapped_data);

-- ==================== 表注释 ====================

COMMENT ON TABLE public.files IS '文件表，管理系统中的所有文件，支持文档分析功能';
COMMENT ON COLUMN public.files.scope IS '文件范围：project(项目)、customer(客户)、supplier(供应商)、product(产品)等';
COMMENT ON COLUMN public.files.ref_id IS '关联记录ID，根据scope确定关联的具体记录';
COMMENT ON COLUMN public.files.document_type IS '文档类型：general(通用)、specification(规格书)、quotation(报价单)、contract(合同)等';
COMMENT ON COLUMN public.files.analysis_metadata IS '文档分析元数据：是否已分析、分析结果、置信度等';

COMMENT ON TABLE public.templates IS '模板表，存储各种文档模板';

COMMENT ON TABLE public.document_processing_jobs IS '文档处理作业表，管理基于AI Agent的文档批量处理任务';
COMMENT ON COLUMN public.document_processing_jobs.job_number IS '作业编号，系统内唯一标识';
COMMENT ON COLUMN public.document_processing_jobs.file_ids IS '待处理文件ID数组';
COMMENT ON COLUMN public.document_processing_jobs.agent_name IS '使用的AI Agent名称';
COMMENT ON COLUMN public.document_processing_jobs.processing_config IS '处理配置参数，如提取规则、输出格式等';
COMMENT ON COLUMN public.document_processing_jobs.progress IS '处理进度，0-100百分比';
COMMENT ON COLUMN public.document_processing_jobs.processing_summary IS '处理总结，包含统计信息、关键发现等';
COMMENT ON COLUMN public.document_processing_jobs.execution_logs IS '执行日志数组，记录处理过程中的关键事件';

COMMENT ON TABLE public.extracted_records IS '提取记录表，存储从文档中提取的结构化数据';
COMMENT ON COLUMN public.extracted_records.source_location IS '数据在源文档中的位置，如页码、工作表名、行列号等';
COMMENT ON COLUMN public.extracted_records.record_type IS '记录类型：product(产品)、supplier(供应商)、contact(联系人)等';
COMMENT ON COLUMN public.extracted_records.raw_data IS '原始提取数据，AI直接输出的结果';
COMMENT ON COLUMN public.extracted_records.mapped_data IS '映射后的数据，转换为标准数据库格式';
COMMENT ON COLUMN public.extracted_records.confidence_score IS 'AI提取的置信度，0-100分';
COMMENT ON COLUMN public.extracted_records.validation_status IS '验证状态：pending(待验证)、valid(有效)、invalid(无效)、needs_review(需要人工审核)';
COMMENT ON COLUMN public.extracted_records.ai_suggestions IS 'AI改进建议，如数据质量提升建议、字段补充建议等';
COMMENT ON COLUMN public.extracted_records.processing_status IS '处理状态：pending(待处理)、processed(已处理)、failed(处理失败)、skipped(已跳过)';
COMMENT ON COLUMN public.extracted_records.target_table IS '目标数据表名，如products、suppliers等';
COMMENT ON COLUMN public.extracted_records.target_record_id IS '如果已成功插入目标表，记录新生成的记录ID';
