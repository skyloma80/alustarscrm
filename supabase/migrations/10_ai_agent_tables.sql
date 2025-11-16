-- ==================== AI Agent系统表 ====================
-- 生成时间：2025-11-13
-- 包含：AI Agent配置、提示词模板、执行记录、使用场景表（来自014迁移）
-- 无ALTER操作，纯净建表SQL

-- ==================== AI Agent配置表 ====================

CREATE TABLE IF NOT EXISTS public.ai_agents (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL UNIQUE, -- agent名称，如 'document_analyzer'
    display_name TEXT NOT NULL, -- 显示名称，如 '文档分析助手'
    description TEXT, -- agent描述
    category TEXT NOT NULL, -- 分类：document, analysis, generation, translation等
    
    -- AI配置
    ai_provider TEXT DEFAULT 'deepseek', -- deepseek, openai, claude
    ai_model TEXT DEFAULT 'deepseek-reasoner', -- 使用的模型
    ai_temperature DECIMAL(3,2) DEFAULT 0.7, -- 温度参数
    ai_max_tokens INTEGER DEFAULT 4000, -- 最大token数
    
    -- 状态管理
    status TEXT DEFAULT 'active', -- active, inactive, testing
    version TEXT DEFAULT '1.0.0', -- agent版本
    
    -- 权限和使用
    is_public BOOLEAN DEFAULT false, -- 是否公开可用
    usage_count INTEGER DEFAULT 0, -- 使用次数统计
    
    -- 创建信息
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== Agent提示词模板表 ====================

CREATE TABLE IF NOT EXISTS public.agent_prompts (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    agent_id TEXT NOT NULL REFERENCES public.ai_agents(id) ON DELETE CASCADE,
    
    -- 提示词内容
    system_prompt TEXT NOT NULL, -- 系统提示词
    user_prompt_template TEXT NOT NULL, -- 用户提示词模板，支持变量替换
    
    -- 示例和变量
    prompt_variables JSONB DEFAULT '[]'::jsonb, -- 支持的变量列表
    example_input JSONB, -- 示例输入
    example_output JSONB, -- 示例输出
    
    -- 版本管理
    version TEXT NOT NULL DEFAULT '1.0.0',
    is_active BOOLEAN DEFAULT true, -- 是否为当前活跃版本
    
    -- 性能指标
    success_rate DECIMAL(5,2) DEFAULT 0, -- 成功率
    avg_response_time INTEGER DEFAULT 0, -- 平均响应时间(ms)
    quality_score DECIMAL(5,2) DEFAULT 0, -- 质量评分
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== Agent执行记录表 ====================

CREATE TABLE IF NOT EXISTS public.agent_executions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    agent_id TEXT NOT NULL REFERENCES public.ai_agents(id) ON DELETE CASCADE,
    prompt_id TEXT NOT NULL REFERENCES public.agent_prompts(id) ON DELETE CASCADE,
    
    -- 执行信息
    execution_context TEXT NOT NULL, -- 调用上下文，如 'project_document_analysis'
    input_data JSONB NOT NULL, -- 输入数据
    prompt_variables JSONB, -- 实际使用的变量值
    
    -- 结果数据
    ai_response JSONB, -- AI原始响应
    parsed_result JSONB, -- 解析后的结构化结果
    
    -- 性能指标
    status TEXT DEFAULT 'pending', -- pending, completed, failed
    response_time INTEGER, -- 响应时间(ms)
    token_usage JSONB, -- token使用量统计
    cost_estimate DECIMAL(10,6), -- 预估成本
    
    -- 质量评估
    quality_rating INTEGER, -- 1-5分质量评分
    feedback_notes TEXT, -- 反馈说明
    
    -- 执行信息
    executed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    executed_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    
    -- 错误信息
    error_message TEXT,
    error_code TEXT
);

-- ==================== Agent使用场景配置表 ====================

CREATE TABLE IF NOT EXISTS public.agent_use_cases (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    agent_id TEXT NOT NULL REFERENCES public.ai_agents(id) ON DELETE CASCADE,
    
    -- 使用场景信息
    use_case_name TEXT NOT NULL, -- 如 'excel_product_extraction'
    display_name TEXT NOT NULL, -- 如 'Excel产品信息提取'
    description TEXT,
    
    -- 场景配置
    input_schema JSONB NOT NULL, -- 输入数据结构定义
    output_schema JSONB NOT NULL, -- 输出数据结构定义
    validation_rules JSONB, -- 验证规则
    
    -- 触发配置
    trigger_conditions JSONB, -- 触发条件
    auto_execute BOOLEAN DEFAULT false, -- 是否自动执行
    
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==================== 索引 ====================

-- AI Agent表索引
CREATE INDEX IF NOT EXISTS idx_ai_agents_category ON public.ai_agents(category);
CREATE INDEX IF NOT EXISTS idx_ai_agents_status ON public.ai_agents(status);
CREATE INDEX IF NOT EXISTS idx_ai_agents_created_by ON public.ai_agents(created_by);
CREATE INDEX IF NOT EXISTS idx_ai_agents_usage_count ON public.ai_agents(usage_count DESC);

-- Agent提示词模板表索引
CREATE INDEX IF NOT EXISTS idx_agent_prompts_agent_id ON public.agent_prompts(agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_prompts_active ON public.agent_prompts(agent_id, is_active);
CREATE INDEX IF NOT EXISTS idx_agent_prompts_version ON public.agent_prompts(agent_id, version);

-- Agent执行记录表索引
CREATE INDEX IF NOT EXISTS idx_agent_executions_agent_id ON public.agent_executions(agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_executions_context ON public.agent_executions(execution_context);
CREATE INDEX IF NOT EXISTS idx_agent_executions_status ON public.agent_executions(status);
CREATE INDEX IF NOT EXISTS idx_agent_executions_executed_at ON public.agent_executions(executed_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_executions_executed_by ON public.agent_executions(executed_by);

-- Agent使用场景表索引
CREATE INDEX IF NOT EXISTS idx_agent_use_cases_agent_id ON public.agent_use_cases(agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_use_cases_name ON public.agent_use_cases(use_case_name);
CREATE INDEX IF NOT EXISTS idx_agent_use_cases_active ON public.agent_use_cases(is_active);

-- JSONB字段索引
CREATE INDEX IF NOT EXISTS idx_agent_prompts_variables ON public.agent_prompts USING gin(prompt_variables);
CREATE INDEX IF NOT EXISTS idx_agent_executions_input ON public.agent_executions USING gin(input_data);
CREATE INDEX IF NOT EXISTS idx_agent_executions_result ON public.agent_executions USING gin(parsed_result);

-- ==================== 表注释 ====================

COMMENT ON TABLE public.ai_agents IS 'AI Agent配置表，管理多个AI助手的配置信息';
COMMENT ON COLUMN public.ai_agents.name IS 'Agent内部名称，用于程序调用，如document_analyzer';
COMMENT ON COLUMN public.ai_agents.display_name IS '显示名称，面向用户的友好名称';
COMMENT ON COLUMN public.ai_agents.category IS 'Agent分类：document(文档处理)、analysis(分析)、generation(生成)、translation(翻译)等';
COMMENT ON COLUMN public.ai_agents.ai_provider IS 'AI服务提供商：deepseek、openai、claude等';
COMMENT ON COLUMN public.ai_agents.ai_model IS '使用的AI模型名称';
COMMENT ON COLUMN public.ai_agents.ai_temperature IS '创造性参数，0-1之间，值越高越有创意';
COMMENT ON COLUMN public.ai_agents.usage_count IS '使用次数统计，用于监控Agent活跃度';

COMMENT ON TABLE public.agent_prompts IS 'Agent提示词模板表，管理不同版本的提示词';
COMMENT ON COLUMN public.agent_prompts.system_prompt IS '系统提示词，定义Agent的角色和行为';
COMMENT ON COLUMN public.agent_prompts.user_prompt_template IS '用户提示词模板，支持变量替换，如{product_data}';
COMMENT ON COLUMN public.agent_prompts.prompt_variables IS '模板支持的变量列表，JSON数组格式';
COMMENT ON COLUMN public.agent_prompts.is_active IS '是否为当前使用的活跃版本';
COMMENT ON COLUMN public.agent_prompts.success_rate IS '执行成功率，0-100百分比';
COMMENT ON COLUMN public.agent_prompts.quality_score IS '输出质量评分，0-100分';

COMMENT ON TABLE public.agent_executions IS 'Agent执行记录表，记录每次AI调用的详细信息';
COMMENT ON COLUMN public.agent_executions.execution_context IS '执行上下文，标识调用场景，如project_document_analysis';
COMMENT ON COLUMN public.agent_executions.input_data IS '输入数据，JSONB格式';
COMMENT ON COLUMN public.agent_executions.ai_response IS 'AI原始响应，完整的AI返回内容';
COMMENT ON COLUMN public.agent_executions.parsed_result IS '解析后的结构化结果，便于程序处理';
COMMENT ON COLUMN public.agent_executions.response_time IS 'AI响应时间，毫秒单位';
COMMENT ON COLUMN public.agent_executions.token_usage IS 'Token使用统计，包含输入和输出token数量';
COMMENT ON COLUMN public.agent_executions.cost_estimate IS '预估成本，基于token使用量计算';

COMMENT ON TABLE public.agent_use_cases IS 'Agent使用场景配置表，定义Agent的具体应用场景';
COMMENT ON COLUMN public.agent_use_cases.use_case_name IS '使用场景名称，如excel_product_extraction';
COMMENT ON COLUMN public.agent_use_cases.input_schema IS '输入数据结构定义，JSON Schema格式';
COMMENT ON COLUMN public.agent_use_cases.output_schema IS '输出数据结构定义，JSON Schema格式';
COMMENT ON COLUMN public.agent_use_cases.trigger_conditions IS '自动触发条件，定义何时自动执行此场景';
COMMENT ON COLUMN public.agent_use_cases.auto_execute IS '是否支持自动执行，无需人工干预';
