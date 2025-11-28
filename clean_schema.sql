


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE EXTENSION IF NOT EXISTS "pg_net" WITH SCHEMA "extensions";






COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE OR REPLACE FUNCTION "public"."calculate_cost_allocation"("p_quotation_draft_id" "text", "p_allocation_method" "text" DEFAULT 'by_value'::"text") RETURNS TABLE("product_id" "text", "product_name" "text", "quantity" integer, "allocation_ratio" numeric, "total_cost" numeric)
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    v_draft RECORD;
    v_total_quantity INTEGER;
    v_total_weight DECIMAL(15,3);
    v_total_volume DECIMAL(15,3);
    v_total_value DECIMAL(15,2);
BEGIN
    -- 获取草稿信息
    SELECT * INTO v_draft FROM quotation_drafts WHERE id = p_quotation_draft_id;
    
    -- 根据分摊方式计算
    IF p_allocation_method = 'by_quantity' THEN
        -- 按数量分摊
        SELECT SUM((item->>'quantity')::INTEGER) INTO v_total_quantity
        FROM jsonb_array_elements(v_draft.draft_data->'items') item;
        
        RETURN QUERY
        SELECT 
            item->>'product_id',
            item->>'product_name',
            (item->>'quantity')::INTEGER,
            (item->>'quantity')::INTEGER::DECIMAL / v_total_quantity,
            0::DECIMAL(15,2)  -- 待计算
        FROM jsonb_array_elements(v_draft.draft_data->'items') item;
        
    -- 其他分摊方式类似实现...
    END IF;
END;
$$;


ALTER FUNCTION "public"."calculate_cost_allocation"("p_quotation_draft_id" "text", "p_allocation_method" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."generate_inquiry_number"("service_cat" character varying) RETURNS character varying
    LANGUAGE "plpgsql"
    AS $_$
DECLARE
    prefix VARCHAR(10);
    year_month VARCHAR(6);
    seq_num INTEGER;
    new_number VARCHAR(50);
BEGIN
    -- 根据服务类别生成前缀
    prefix := CASE service_cat
        WHEN 'LOGISTICS' THEN 'INQ-LOG'
        WHEN 'INSPECTION' THEN 'INQ-INS'
        WHEN 'INSURANCE' THEN 'INQ-INR'
        WHEN 'CUSTOMS' THEN 'INQ-CUS'
        WHEN 'FREIGHT' THEN 'INQ-FRT'
        ELSE 'INQ-SRV'
    END;
    
    -- 获取当前年月
    year_month := TO_CHAR(NOW(), 'YYYYMM');
    
    -- 获取当月序号
    SELECT COALESCE(MAX(CAST(SUBSTRING(inquiry_number FROM '[0-9]+$') AS INTEGER)), 0) + 1
    INTO seq_num
    FROM service_inquiry_records
    WHERE inquiry_number LIKE prefix || '-' || year_month || '%';
    
    -- 生成编号: INQ-LOG-202411-00001
    new_number := prefix || '-' || year_month || '-' || LPAD(seq_num::TEXT, 5, '0');
    
    RETURN new_number;
END;
$_$;


ALTER FUNCTION "public"."generate_inquiry_number"("service_cat" character varying) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_document_url"("file_path" "text") RETURNS "text"
    LANGUAGE "sql" SECURITY DEFINER
    AS $$
  SELECT 
    CASE 
      WHEN file_path IS NULL OR file_path = '' THEN NULL
      ELSE 'storage/v1/object/public/documents/' || file_path
    END;
$$;


ALTER FUNCTION "public"."get_document_url"("file_path" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_document_url"("file_path" "text") IS '获取文档的访问URL';



CREATE OR REPLACE FUNCTION "public"."get_lowest_quotation"("rfq_id_param" "text") RETURNS TABLE("supplier_id" "text", "supplier_name" "text", "total_price" numeric, "currency" "text")
    LANGUAGE "plpgsql" STABLE
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rsr.supplier_id,
    s.name as supplier_name,
    (rsr.quotation->>'total_price')::NUMERIC as total_price,
    rsr.quotation->>'currency' as currency
  FROM public.rfq_supplier_records rsr
  JOIN public.suppliers s ON s.id = rsr.supplier_id
  WHERE rsr.rfq_id = rfq_id_param
    AND rsr.quotation IS NOT NULL
    AND rsr.reply_status = 'Replied'
  ORDER BY (rsr.quotation->>'total_price')::NUMERIC ASC
  LIMIT 1;
END;
$$;


ALTER FUNCTION "public"."get_lowest_quotation"("rfq_id_param" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_product_acceptance_rate"("p_product_id" "text", "p_customer_id" "text" DEFAULT NULL::"text") RETURNS numeric
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    total_quotes INTEGER;
    accepted_quotes INTEGER;
    acceptance_rate DECIMAL(5,2);
BEGIN
    -- 计算总报价次数和接受次数
    SELECT 
        COUNT(*),
        COUNT(*) FILTER (WHERE was_accepted = true)
    INTO total_quotes, accepted_quotes
    FROM quotation_pricing_history
    WHERE product_id = p_product_id
      AND (p_customer_id IS NULL OR customer_id = p_customer_id);
    
    -- 计算接受率
    IF total_quotes > 0 THEN
        acceptance_rate := (accepted_quotes::DECIMAL / total_quotes::DECIMAL) * 100;
    ELSE
        acceptance_rate := 0;
    END IF;
    
    RETURN acceptance_rate;
END;
$$;


ALTER FUNCTION "public"."get_product_acceptance_rate"("p_product_id" "text", "p_customer_id" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_product_avg_price"("p_product_id" "text", "p_days" integer DEFAULT 180) RETURNS numeric
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    avg_price DECIMAL(15,2);
BEGIN
    SELECT AVG(unit_price)
    INTO avg_price
    FROM quotation_pricing_history
    WHERE product_id = p_product_id
      AND quoted_at >= NOW() - INTERVAL '1 day' * p_days;
    
    RETURN COALESCE(avg_price, 0);
END;
$$;


ALTER FUNCTION "public"."get_product_avg_price"("p_product_id" "text", "p_days" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_product_price_trend"("p_product_id" "text", "p_days" integer DEFAULT 180) RETURNS TABLE("month" "text", "avg_price" numeric, "min_price" numeric, "max_price" numeric, "quote_count" integer)
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    RETURN QUERY
    SELECT 
        TO_CHAR(DATE_TRUNC('month', quoted_at), 'YYYY-MM') as month,
        AVG(unit_price)::DECIMAL(15,2) as avg_price,
        MIN(unit_price)::DECIMAL(15,2) as min_price,
        MAX(unit_price)::DECIMAL(15,2) as max_price,
        COUNT(*)::INTEGER as quote_count
    FROM quotation_pricing_history
    WHERE product_id = p_product_id
      AND quoted_at >= NOW() - INTERVAL '1 day' * p_days
    GROUP BY DATE_TRUNC('month', quoted_at)
    ORDER BY month DESC;
END;
$$;


ALTER FUNCTION "public"."get_product_price_trend"("p_product_id" "text", "p_days" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_product_projects"("product_uuid" "text") RETURNS "text"[]
    LANGUAGE "plpgsql" STABLE
    AS $$
BEGIN
  RETURN ARRAY(
    SELECT project_id 
    FROM public.products_projects 
    WHERE product_id = product_uuid
  );
END;
$$;


ALTER FUNCTION "public"."get_product_projects"("product_uuid" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_project_products"("project_uuid" "text") RETURNS "text"[]
    LANGUAGE "plpgsql" STABLE
    AS $$
BEGIN
  RETURN ARRAY(
    SELECT product_id 
    FROM public.products_projects 
    WHERE project_id = project_uuid
  );
END;
$$;


ALTER FUNCTION "public"."get_project_products"("project_uuid" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_rfq_price_stats"("rfq_id_param" "text") RETURNS TABLE("min_price" numeric, "avg_price" numeric, "max_price" numeric, "currency" "text")
    LANGUAGE "plpgsql" STABLE
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    MIN(total_amount) as min_price,
    AVG(total_amount) as avg_price,
    MAX(total_amount) as max_price,
    MAX(currency) as currency
  FROM public.rfq_quotations
  WHERE rfq_id = rfq_id_param
    AND status IN ('submitted', 'accepted');
END;
$$;


ALTER FUNCTION "public"."get_rfq_price_stats"("rfq_id_param" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_rfq_price_stats"("rfq_id_param" "text") IS '获取RFQ的价格统计（使用新的rfq_quotations表）';



CREATE OR REPLACE FUNCTION "public"."get_rfq_quotation_stats"("rfq_id_param" "text") RETURNS TABLE("total_suppliers" integer, "replied_count" integer, "avg_price" numeric, "min_price" numeric, "max_price" numeric, "currency" "text")
    LANGUAGE "plpgsql" STABLE
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::INTEGER as total_suppliers,
    COUNT(CASE WHEN reply_status = 'Replied' AND quotation IS NOT NULL THEN 1 END)::INTEGER as replied_count,
    AVG(CASE WHEN reply_status = 'Replied' AND quotation IS NOT NULL 
        THEN (quotation->>'total_price')::NUMERIC 
        END) as avg_price,
    MIN(CASE WHEN reply_status = 'Replied' AND quotation IS NOT NULL 
        THEN (quotation->>'total_price')::NUMERIC 
        END) as min_price,
    MAX(CASE WHEN reply_status = 'Replied' AND quotation IS NOT NULL 
        THEN (quotation->>'total_price')::NUMERIC 
        END) as max_price,
    MAX(quotation->>'currency') as currency
  FROM public.rfq_supplier_records
  WHERE rfq_id = rfq_id_param;
END;
$$;


ALTER FUNCTION "public"."get_rfq_quotation_stats"("rfq_id_param" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_rfq_quotation_summary"("rfq_id_param" "text") RETURNS TABLE("supplier_id" "text", "supplier_name" "text", "total_amount" numeric, "currency" "text")
    LANGUAGE "plpgsql" STABLE
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    q.supplier_id,
    s.name as supplier_name,
    q.total_amount,
    q.currency
  FROM public.rfq_quotations q
  JOIN public.suppliers s ON s.id = q.supplier_id
  WHERE q.rfq_id = rfq_id_param
    AND q.status IN ('submitted', 'accepted')
  ORDER BY q.total_amount ASC;
END;
$$;


ALTER FUNCTION "public"."get_rfq_quotation_summary"("rfq_id_param" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_rfq_quotation_summary"("rfq_id_param" "text") IS '获取RFQ的报价汇总（使用新的rfq_quotations表）';



CREATE OR REPLACE FUNCTION "public"."handle_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."has_quotations"("rfq_id_param" "text") RETURNS boolean
    LANGUAGE "plpgsql" STABLE
    AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.rfq_quotations 
    WHERE rfq_id = rfq_id_param 
      AND status IN ('submitted', 'accepted')
  );
END;
$$;


ALTER FUNCTION "public"."has_quotations"("rfq_id_param" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."has_quotations"("rfq_id_param" "text") IS '检查指定RFQ是否有已提交的报价（使用新的rfq_quotations表）';



CREATE OR REPLACE FUNCTION "public"."is_product_in_project"("product_uuid" "text", "project_uuid" "text") RETURNS boolean
    LANGUAGE "plpgsql" STABLE
    AS $$
BEGIN
  RETURN EXISTS(
    SELECT 1 
    FROM public.products_projects 
    WHERE product_id = product_uuid AND project_id = project_uuid
  );
END;
$$;


ALTER FUNCTION "public"."is_product_in_project"("product_uuid" "text", "project_uuid" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."rfq_has_quotations"("rfq_id_param" "text") RETURNS boolean
    LANGUAGE "plpgsql" STABLE
    AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.rfq_supplier_records 
    WHERE rfq_id = rfq_id_param 
      AND quotation IS NOT NULL 
      AND reply_status = 'Replied'
  );
END;
$$;


ALTER FUNCTION "public"."rfq_has_quotations"("rfq_id_param" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_cost_from_rfq_selection"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    v_project_id TEXT;
    v_supplier_name TEXT;
    v_rfq_number TEXT;
BEGIN
    -- 获取项目ID和供应商名称（从新表 rfqs）
    SELECT rfq.project_id, rfq.rfq_number, s.name
    INTO v_project_id, v_rfq_number, v_supplier_name
    FROM rfqs rfq
    LEFT JOIN suppliers s ON NEW.selected_supplier_id = s.id
    WHERE rfq.id = NEW.rfq_id;

    -- 如果产品已关联到项目，更新成本信息
    IF v_project_id IS NOT NULL AND NEW.product_id IS NOT NULL THEN
        -- 更新或插入 products_projects 记录
        INSERT INTO products_projects (
            product_id,
            project_id,
            selected_quotation_item_id,
            selected_supplier_id,
            estimated_cost,
            cost_source,
            cost_updated_at,
            cost_notes
        ) VALUES (
            NEW.product_id,
            v_project_id,
            NEW.selected_quotation_item_id,
            NEW.selected_supplier_id,
            NEW.unit_price,
            'rfq_quotation',
            NOW(),
            format('从RFQ %s 的供应商 %s 报价中选择', v_rfq_number, v_supplier_name)
        )
        ON CONFLICT (product_id, project_id)
        DO UPDATE SET
            selected_quotation_item_id = NEW.selected_quotation_item_id,
            selected_supplier_id = NEW.selected_supplier_id,
            estimated_cost = NEW.unit_price,
            cost_source = 'rfq_quotation',
            cost_updated_at = NOW(),
            cost_notes = format('从RFQ %s 的供应商 %s 报价中选择', v_rfq_number, v_supplier_name);
    END IF;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."sync_cost_from_rfq_selection"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."sync_cost_from_rfq_selection"() IS '同步RFQ产品选择到项目产品成本（使用新的rfqs表）';



CREATE OR REPLACE FUNCTION "public"."update_quotation_ai_insights_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_quotation_ai_insights_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_quotation_draft_timestamp"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_quotation_draft_timestamp"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_rfq_quotations_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_rfq_quotations_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_rfq_suppliers_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_rfq_suppliers_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_rfqs_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_rfqs_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at_column"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."agent_executions" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "agent_id" "text" NOT NULL,
    "prompt_id" "text" NOT NULL,
    "execution_context" "text" NOT NULL,
    "input_data" "jsonb" NOT NULL,
    "prompt_variables" "jsonb",
    "ai_response" "jsonb",
    "parsed_result" "jsonb",
    "status" "text" DEFAULT 'pending'::"text",
    "response_time" integer,
    "token_usage" "jsonb",
    "cost_estimate" numeric(10,6),
    "quality_rating" integer,
    "feedback_notes" "text",
    "executed_by" "uuid",
    "executed_at" timestamp with time zone DEFAULT "now"(),
    "completed_at" timestamp with time zone,
    "error_message" "text",
    "error_code" "text"
);


ALTER TABLE "public"."agent_executions" OWNER TO "postgres";


COMMENT ON TABLE "public"."agent_executions" IS 'Agent执行记录表，记录每次AI调用的详细信息';



COMMENT ON COLUMN "public"."agent_executions"."execution_context" IS '执行上下文，标识调用场景，如project_document_analysis';



COMMENT ON COLUMN "public"."agent_executions"."input_data" IS '输入数据，JSONB格式';



COMMENT ON COLUMN "public"."agent_executions"."ai_response" IS 'AI原始响应，完整的AI返回内容';



COMMENT ON COLUMN "public"."agent_executions"."parsed_result" IS '解析后的结构化结果，便于程序处理';



COMMENT ON COLUMN "public"."agent_executions"."response_time" IS 'AI响应时间，毫秒单位';



COMMENT ON COLUMN "public"."agent_executions"."token_usage" IS 'Token使用统计，包含输入和输出token数量';



COMMENT ON COLUMN "public"."agent_executions"."cost_estimate" IS '预估成本，基于token使用量计算';



CREATE TABLE IF NOT EXISTS "public"."agent_prompts" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "agent_id" "text" NOT NULL,
    "system_prompt" "text" NOT NULL,
    "user_prompt_template" "text" NOT NULL,
    "prompt_variables" "jsonb" DEFAULT '[]'::"jsonb",
    "example_input" "jsonb",
    "example_output" "jsonb",
    "version" "text" DEFAULT '1.0.0'::"text" NOT NULL,
    "is_active" boolean DEFAULT true,
    "success_rate" numeric(5,2) DEFAULT 0,
    "avg_response_time" integer DEFAULT 0,
    "quality_score" numeric(5,2) DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."agent_prompts" OWNER TO "postgres";


COMMENT ON TABLE "public"."agent_prompts" IS 'Agent提示词模板表，管理不同版本的提示词';



COMMENT ON COLUMN "public"."agent_prompts"."system_prompt" IS '系统提示词，定义Agent的角色和行为';



COMMENT ON COLUMN "public"."agent_prompts"."user_prompt_template" IS '用户提示词模板，支持变量替换，如{product_data}';



COMMENT ON COLUMN "public"."agent_prompts"."prompt_variables" IS '模板支持的变量列表，JSON数组格式';



COMMENT ON COLUMN "public"."agent_prompts"."is_active" IS '是否为当前使用的活跃版本';



COMMENT ON COLUMN "public"."agent_prompts"."success_rate" IS '执行成功率，0-100百分比';



COMMENT ON COLUMN "public"."agent_prompts"."quality_score" IS '输出质量评分，0-100分';



CREATE TABLE IF NOT EXISTS "public"."agent_use_cases" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "agent_id" "text" NOT NULL,
    "use_case_name" "text" NOT NULL,
    "display_name" "text" NOT NULL,
    "description" "text",
    "input_schema" "jsonb" NOT NULL,
    "output_schema" "jsonb" NOT NULL,
    "validation_rules" "jsonb",
    "trigger_conditions" "jsonb",
    "auto_execute" boolean DEFAULT false,
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."agent_use_cases" OWNER TO "postgres";


COMMENT ON TABLE "public"."agent_use_cases" IS 'Agent使用场景配置表，定义Agent的具体应用场景';



COMMENT ON COLUMN "public"."agent_use_cases"."use_case_name" IS '使用场景名称，如excel_product_extraction';



COMMENT ON COLUMN "public"."agent_use_cases"."input_schema" IS '输入数据结构定义，JSON Schema格式';



COMMENT ON COLUMN "public"."agent_use_cases"."output_schema" IS '输出数据结构定义，JSON Schema格式';



COMMENT ON COLUMN "public"."agent_use_cases"."trigger_conditions" IS '自动触发条件，定义何时自动执行此场景';



COMMENT ON COLUMN "public"."agent_use_cases"."auto_execute" IS '是否支持自动执行，无需人工干预';



CREATE TABLE IF NOT EXISTS "public"."ai_agents" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "name" "text" NOT NULL,
    "display_name" "text" NOT NULL,
    "description" "text",
    "category" "text" NOT NULL,
    "ai_provider" "text" DEFAULT 'deepseek'::"text",
    "ai_model" "text" DEFAULT 'deepseek-reasoner'::"text",
    "ai_temperature" numeric(3,2) DEFAULT 0.7,
    "ai_max_tokens" integer DEFAULT 4000,
    "status" "text" DEFAULT 'active'::"text",
    "version" "text" DEFAULT '1.0.0'::"text",
    "is_public" boolean DEFAULT false,
    "usage_count" integer DEFAULT 0,
    "created_by" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."ai_agents" OWNER TO "postgres";


COMMENT ON TABLE "public"."ai_agents" IS 'AI Agent配置表，管理多个AI助手的配置信息';



COMMENT ON COLUMN "public"."ai_agents"."name" IS 'Agent内部名称，用于程序调用，如document_analyzer';



COMMENT ON COLUMN "public"."ai_agents"."display_name" IS '显示名称，面向用户的友好名称';



COMMENT ON COLUMN "public"."ai_agents"."category" IS 'Agent分类：document(文档处理)、analysis(分析)、generation(生成)、translation(翻译)等';



COMMENT ON COLUMN "public"."ai_agents"."ai_provider" IS 'AI服务提供商：deepseek、openai、claude等';



COMMENT ON COLUMN "public"."ai_agents"."ai_model" IS '使用的AI模型名称';



COMMENT ON COLUMN "public"."ai_agents"."ai_temperature" IS '创造性参数，0-1之间，值越高越有创意';



COMMENT ON COLUMN "public"."ai_agents"."usage_count" IS '使用次数统计，用于监控Agent活跃度';



CREATE TABLE IF NOT EXISTS "public"."audit_logs" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "table_name" "text" NOT NULL,
    "record_id" "text" NOT NULL,
    "action" "text" NOT NULL,
    "old_data" "jsonb",
    "new_data" "jsonb",
    "changed_fields" "text"[],
    "user_id" "uuid",
    "user_email" "text",
    "ip_address" "text",
    "user_agent" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "audit_logs_action_check" CHECK (("action" = ANY (ARRAY['INSERT'::"text", 'UPDATE'::"text", 'DELETE'::"text"])))
);


ALTER TABLE "public"."audit_logs" OWNER TO "postgres";


COMMENT ON TABLE "public"."audit_logs" IS '审计日志表，记录所有配置表的修改操作';



CREATE TABLE IF NOT EXISTS "public"."certifications" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text" NOT NULL,
    "issuer" "text",
    "description" "text",
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."certifications" OWNER TO "postgres";


COMMENT ON TABLE "public"."certifications" IS '证书认证类型表，如CE、ISO等';



CREATE TABLE IF NOT EXISTS "public"."container_types" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text" NOT NULL,
    "size" "text",
    "capacity" "text",
    "description" "text",
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."container_types" OWNER TO "postgres";


COMMENT ON TABLE "public"."container_types" IS '集装箱类型表，包含20GP、40GP、40HQ等';



CREATE TABLE IF NOT EXISTS "public"."customer_contacts" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "customer_id" "text" NOT NULL,
    "name" "text" NOT NULL,
    "position" "text",
    "department" "text",
    "email" "text" NOT NULL,
    "phone" "text",
    "mobile" "text",
    "wechat" "text",
    "whatsapp" "text",
    "is_primary" boolean DEFAULT false,
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."customer_contacts" OWNER TO "postgres";


COMMENT ON TABLE "public"."customer_contacts" IS '客户联系人表，管理客户的多个联系人';



COMMENT ON COLUMN "public"."customer_contacts"."is_primary" IS '是否为主要联系人，用于默认通信';



CREATE TABLE IF NOT EXISTS "public"."customers" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "customer_number" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text",
    "type" "text" DEFAULT 'Prospect'::"text",
    "industry" "text",
    "country" "text" NOT NULL,
    "city" "text",
    "address" "text",
    "website" "text",
    "tax_id" "text",
    "rating" integer DEFAULT 0,
    "credit_limit" numeric(15,2) DEFAULT 0,
    "payment_term" "text" DEFAULT 'T/T'::"text",
    "currency" "text" DEFAULT 'USD'::"text",
    "email" "text",
    "phone" "text",
    "tags" "text"[] DEFAULT '{}'::"text"[],
    "source" "text" DEFAULT 'Other'::"text",
    "notes" "text",
    "owner_id" "uuid",
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."customers" OWNER TO "postgres";


COMMENT ON TABLE "public"."customers" IS '客户表，存储客户基本信息和商务条件';



COMMENT ON COLUMN "public"."customers"."type" IS '客户类型：Prospect(潜在客户)、Customer(正式客户)、Key_Account(重点客户)';



COMMENT ON COLUMN "public"."customers"."rating" IS '客户评级，1-5分制';



COMMENT ON COLUMN "public"."customers"."credit_limit" IS '信用额度，控制应收账款风险';



CREATE TABLE IF NOT EXISTS "public"."customs_brokers" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "broker_name" character varying(200) NOT NULL,
    "broker_code" character varying(50),
    "short_name" character varying(100),
    "contact_person" character varying(100),
    "contact_title" character varying(50),
    "email" character varying(200),
    "phone" character varying(50),
    "mobile" character varying(50),
    "wechat_id" character varying(100),
    "address" "text",
    "website" character varying(200),
    "customs_code" character varying(100),
    "license_number" character varying(100),
    "license_expire_date" "date",
    "aeo_certification" character varying(50),
    "service_ports" "text"[] DEFAULT '{}'::"text"[],
    "service_types" "text"[] DEFAULT '{}'::"text"[],
    "licensed_products" "text"[] DEFAULT '{}'::"text"[],
    "special_capabilities" "text"[] DEFAULT '{}'::"text"[],
    "has_inspection_service" boolean DEFAULT false,
    "has_fumigation_service" boolean DEFAULT false,
    "has_eport" boolean DEFAULT false,
    "has_customs_system" boolean DEFAULT false,
    "rating" numeric(3,2),
    "review_count" integer DEFAULT 0,
    "total_declarations" integer DEFAULT 0,
    "clearance_time_avg" integer,
    "typical_fee_range" character varying(100),
    "payment_terms" "text",
    "status" character varying(50) DEFAULT 'ACTIVE'::character varying,
    "is_preferred" boolean DEFAULT false,
    "notes" "text",
    "tags" "text"[] DEFAULT '{}'::"text"[],
    "metadata" "jsonb",
    "created_by" "uuid",
    "updated_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "customs_brokers_rating_check" CHECK ((("rating" >= (0)::numeric) AND ("rating" <= (5)::numeric))),
    CONSTRAINT "customs_brokers_status_check" CHECK ((("status")::"text" = ANY ((ARRAY['ACTIVE'::character varying, 'INACTIVE'::character varying, 'SUSPENDED'::character varying])::"text"[])))
);


ALTER TABLE "public"."customs_brokers" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."customs_documents" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text" NOT NULL,
    "required" boolean DEFAULT false,
    "description" "text",
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."customs_documents" OWNER TO "postgres";


COMMENT ON TABLE "public"."customs_documents" IS '报关文件类型表，定义进出口所需文件';



CREATE TABLE IF NOT EXISTS "public"."document_processing_jobs" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "job_number" "text" NOT NULL,
    "project_id" "text",
    "file_ids" "text"[] NOT NULL,
    "agent_name" "text" NOT NULL,
    "agent_version" "text" DEFAULT '1.0.0'::"text",
    "processing_config" "jsonb" DEFAULT '{}'::"jsonb",
    "status" "text" DEFAULT 'pending'::"text",
    "progress" integer DEFAULT 0,
    "total_files_processed" integer DEFAULT 0,
    "successful_extractions" integer DEFAULT 0,
    "failed_extractions" integer DEFAULT 0,
    "total_records_created" integer DEFAULT 0,
    "total_records_updated" integer DEFAULT 0,
    "processing_summary" "jsonb" DEFAULT '{}'::"jsonb",
    "error_details" "jsonb" DEFAULT '{}'::"jsonb",
    "execution_logs" "text"[],
    "started_by" "uuid" NOT NULL,
    "started_at" timestamp with time zone DEFAULT "now"(),
    "completed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."document_processing_jobs" OWNER TO "postgres";


COMMENT ON TABLE "public"."document_processing_jobs" IS '文档处理作业表，管理基于AI Agent的文档批量处理任务';



COMMENT ON COLUMN "public"."document_processing_jobs"."job_number" IS '作业编号，系统内唯一标识';



COMMENT ON COLUMN "public"."document_processing_jobs"."file_ids" IS '待处理文件ID数组';



COMMENT ON COLUMN "public"."document_processing_jobs"."agent_name" IS '使用的AI Agent名称';



COMMENT ON COLUMN "public"."document_processing_jobs"."processing_config" IS '处理配置参数，如提取规则、输出格式等';



COMMENT ON COLUMN "public"."document_processing_jobs"."progress" IS '处理进度，0-100百分比';



COMMENT ON COLUMN "public"."document_processing_jobs"."processing_summary" IS '处理总结，包含统计信息、关键发现等';



COMMENT ON COLUMN "public"."document_processing_jobs"."execution_logs" IS '执行日志数组，记录处理过程中的关键事件';



CREATE TABLE IF NOT EXISTS "public"."extracted_records" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "job_id" "text" NOT NULL,
    "source_file_id" "text" NOT NULL,
    "source_location" "text",
    "extraction_method" "text" NOT NULL,
    "record_type" "text" NOT NULL,
    "raw_data" "jsonb" NOT NULL,
    "mapped_data" "jsonb",
    "confidence_score" numeric(5,2) DEFAULT 0,
    "validation_status" "text" DEFAULT 'pending'::"text",
    "validation_errors" "text"[],
    "ai_suggestions" "jsonb",
    "processing_status" "text" DEFAULT 'pending'::"text",
    "target_table" "text",
    "target_record_id" "text",
    "user_reviewed" boolean DEFAULT false,
    "user_approved" boolean DEFAULT false,
    "user_feedback" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."extracted_records" OWNER TO "postgres";


COMMENT ON TABLE "public"."extracted_records" IS '提取记录表，存储从文档中提取的结构化数据';



COMMENT ON COLUMN "public"."extracted_records"."source_location" IS '数据在源文档中的位置，如页码、工作表名、行列号等';



COMMENT ON COLUMN "public"."extracted_records"."record_type" IS '记录类型：product(产品)、supplier(供应商)、contact(联系人)等';



COMMENT ON COLUMN "public"."extracted_records"."raw_data" IS '原始提取数据，AI直接输出的结果';



COMMENT ON COLUMN "public"."extracted_records"."mapped_data" IS '映射后的数据，转换为标准数据库格式';



COMMENT ON COLUMN "public"."extracted_records"."confidence_score" IS 'AI提取的置信度，0-100分';



COMMENT ON COLUMN "public"."extracted_records"."validation_status" IS '验证状态：pending(待验证)、valid(有效)、invalid(无效)、needs_review(需要人工审核)';



COMMENT ON COLUMN "public"."extracted_records"."ai_suggestions" IS 'AI改进建议，如数据质量提升建议、字段补充建议等';



COMMENT ON COLUMN "public"."extracted_records"."processing_status" IS '处理状态：pending(待处理)、processed(已处理)、failed(处理失败)、skipped(已跳过)';



COMMENT ON COLUMN "public"."extracted_records"."target_table" IS '目标数据表名，如products、suppliers等';



COMMENT ON COLUMN "public"."extracted_records"."target_record_id" IS '如果已成功插入目标表，记录新生成的记录ID';



CREATE TABLE IF NOT EXISTS "public"."files" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "name" "text" NOT NULL,
    "path" "text" NOT NULL,
    "size" integer NOT NULL,
    "type" "text" NOT NULL,
    "tags" "text"[] DEFAULT '{}'::"text"[],
    "scope" "text" NOT NULL,
    "ref_id" "text",
    "uploaded_by" "uuid" NOT NULL,
    "document_type" "text" DEFAULT 'general'::"text",
    "analysis_metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."files" OWNER TO "postgres";


COMMENT ON TABLE "public"."files" IS '文件表，管理系统中的所有文件，支持文档分析功能';



COMMENT ON COLUMN "public"."files"."scope" IS '文件范围：project(项目)、customer(客户)、supplier(供应商)、product(产品)等';



COMMENT ON COLUMN "public"."files"."ref_id" IS '关联记录ID，根据scope确定关联的具体记录';



COMMENT ON COLUMN "public"."files"."document_type" IS '文档类型：general(通用)、specification(规格书)、quotation(报价单)、contract(合同)等';



COMMENT ON COLUMN "public"."files"."analysis_metadata" IS '文档分析元数据：是否已分析、分析结果、置信度等';



CREATE TABLE IF NOT EXISTS "public"."freight_forwarders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "company_name" character varying(200) NOT NULL,
    "company_code" character varying(50),
    "short_name" character varying(100),
    "contact_person" character varying(100),
    "contact_title" character varying(50),
    "email" character varying(200),
    "phone" character varying(50),
    "mobile" character varying(50),
    "wechat_id" character varying(100),
    "address" "text",
    "website" character varying(200),
    "license_number" character varying(100),
    "nvocc_license" character varying(100),
    "iata_code" character varying(50),
    "fmc_license" character varying(100),
    "transport_modes" "text"[] DEFAULT '{}'::"text"[],
    "shipping_lines" "text"[] DEFAULT '{}'::"text"[],
    "airlines" "text"[] DEFAULT '{}'::"text"[],
    "service_routes" "text"[] DEFAULT '{}'::"text"[],
    "main_ports" "text"[] DEFAULT '{}'::"text"[],
    "has_port_agent" boolean DEFAULT false,
    "has_customs_clearance" boolean DEFAULT false,
    "has_warehouse" boolean DEFAULT false,
    "warehouse_locations" "text"[] DEFAULT '{}'::"text"[],
    "has_trucking" boolean DEFAULT false,
    "has_insurance" boolean DEFAULT false,
    "has_consolidation" boolean DEFAULT false,
    "tracking_system_url" character varying(200),
    "has_api" boolean DEFAULT false,
    "rating" numeric(3,2),
    "review_count" integer DEFAULT 0,
    "total_shipments" integer DEFAULT 0,
    "on_time_rate" numeric(5,2),
    "payment_terms" "text",
    "credit_limit" numeric(15,2),
    "status" character varying(50) DEFAULT 'ACTIVE'::character varying,
    "is_preferred" boolean DEFAULT false,
    "notes" "text",
    "tags" "text"[] DEFAULT '{}'::"text"[],
    "metadata" "jsonb",
    "created_by" "uuid",
    "updated_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "freight_forwarders_rating_check" CHECK ((("rating" >= (0)::numeric) AND ("rating" <= (5)::numeric))),
    CONSTRAINT "freight_forwarders_status_check" CHECK ((("status")::"text" = ANY ((ARRAY['ACTIVE'::character varying, 'INACTIVE'::character varying, 'SUSPENDED'::character varying])::"text"[])))
);


ALTER TABLE "public"."freight_forwarders" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."incoterms" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text" NOT NULL,
    "description" "text",
    "version" "text" DEFAULT '2020'::"text",
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."incoterms" OWNER TO "postgres";


COMMENT ON TABLE "public"."incoterms" IS '国际贸易术语表（Incoterms 2020）';



CREATE TABLE IF NOT EXISTS "public"."inspection_agencies" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "agency_name" character varying(200) NOT NULL,
    "agency_code" character varying(50),
    "short_name" character varying(100),
    "contact_person" character varying(100),
    "contact_title" character varying(50),
    "email" character varying(200),
    "phone" character varying(50),
    "mobile" character varying(50),
    "wechat_id" character varying(100),
    "address" "text",
    "website" character varying(200),
    "certifications" "text"[] DEFAULT '{}'::"text"[],
    "license_number" character varying(100),
    "license_expire_date" "date",
    "inspection_types" "text"[] DEFAULT '{}'::"text"[],
    "industry_focus" "text"[] DEFAULT '{}'::"text"[],
    "test_capabilities" "text"[] DEFAULT '{}'::"text"[],
    "service_countries" "text"[] DEFAULT '{}'::"text"[],
    "service_cities" "text"[] DEFAULT '{}'::"text"[],
    "has_lab" boolean DEFAULT false,
    "lab_locations" "text"[] DEFAULT '{}'::"text"[],
    "lab_certifications" "text"[] DEFAULT '{}'::"text"[],
    "rating" numeric(3,2),
    "review_count" integer DEFAULT 0,
    "total_inspections" integer DEFAULT 0,
    "pass_rate" numeric(5,2),
    "typical_cost_range" character varying(100),
    "payment_terms" "text",
    "status" character varying(50) DEFAULT 'ACTIVE'::character varying,
    "is_preferred" boolean DEFAULT false,
    "notes" "text",
    "tags" "text"[] DEFAULT '{}'::"text"[],
    "metadata" "jsonb",
    "created_by" "uuid",
    "updated_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "inspection_agencies_rating_check" CHECK ((("rating" >= (0)::numeric) AND ("rating" <= (5)::numeric))),
    CONSTRAINT "inspection_agencies_status_check" CHECK ((("status")::"text" = ANY ((ARRAY['ACTIVE'::character varying, 'INACTIVE'::character varying, 'SUSPENDED'::character varying])::"text"[])))
);


ALTER TABLE "public"."inspection_agencies" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."insurance_companies" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "company_name" character varying(200) NOT NULL,
    "company_code" character varying(50),
    "short_name" character varying(100),
    "contact_person" character varying(100),
    "contact_title" character varying(50),
    "email" character varying(200),
    "phone" character varying(50),
    "mobile" character varying(50),
    "wechat_id" character varying(100),
    "address" "text",
    "website" character varying(200),
    "license_number" character varying(100),
    "registration_capital" numeric(15,2),
    "solvency_ratio" numeric(5,2),
    "insurance_types" "text"[] DEFAULT '{}'::"text"[],
    "coverage_types" "text"[] DEFAULT '{}'::"text"[],
    "coverage_areas" "text"[] DEFAULT '{}'::"text"[],
    "max_coverage_amount" numeric(15,2),
    "min_premium" numeric(10,2),
    "typical_premium_rate" character varying(50),
    "claim_settlement_period" integer,
    "claim_settlement_rate" numeric(5,2),
    "rating" numeric(3,2),
    "review_count" integer DEFAULT 0,
    "total_policies" integer DEFAULT 0,
    "payment_terms" "text",
    "status" character varying(50) DEFAULT 'ACTIVE'::character varying,
    "is_preferred" boolean DEFAULT false,
    "notes" "text",
    "tags" "text"[] DEFAULT '{}'::"text"[],
    "metadata" "jsonb",
    "created_by" "uuid",
    "updated_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "insurance_companies_rating_check" CHECK ((("rating" >= (0)::numeric) AND ("rating" <= (5)::numeric))),
    CONSTRAINT "insurance_companies_status_check" CHECK ((("status")::"text" = ANY ((ARRAY['ACTIVE'::character varying, 'INACTIVE'::character varying, 'SUSPENDED'::character varying])::"text"[])))
);


ALTER TABLE "public"."insurance_companies" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."insurance_types" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text" NOT NULL,
    "coverage" "text",
    "description" "text",
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."insurance_types" OWNER TO "postgres";


COMMENT ON TABLE "public"."insurance_types" IS '保险类型表，定义货物保险种类';



CREATE TABLE IF NOT EXISTS "public"."leads" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "lead_number" "text" NOT NULL,
    "company_name" "text" NOT NULL,
    "contact_name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "phone" "text",
    "country" "text" NOT NULL,
    "industry" "text",
    "source" "text" DEFAULT 'Other'::"text",
    "status" "text" DEFAULT 'New'::"text",
    "score" integer DEFAULT 0,
    "notes" "text",
    "owner_id" "uuid" NOT NULL,
    "converted" boolean DEFAULT false,
    "converted_to_customer_id" "text",
    "converted_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."leads" OWNER TO "postgres";


COMMENT ON TABLE "public"."leads" IS '销售线索表，管理潜在客户信息和转化跟踪';



COMMENT ON COLUMN "public"."leads"."score" IS '线索评分，用于评估成交可能性';



COMMENT ON COLUMN "public"."leads"."converted" IS '是否已转化为正式客户';



CREATE TABLE IF NOT EXISTS "public"."logistics_providers" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "company_name" character varying(200) NOT NULL,
    "company_code" character varying(50),
    "short_name" character varying(100),
    "contact_person" character varying(100),
    "contact_title" character varying(50),
    "email" character varying(200),
    "phone" character varying(50),
    "mobile" character varying(50),
    "wechat_id" character varying(100),
    "address" "text",
    "website" character varying(200),
    "service_types" "text"[] DEFAULT '{}'::"text"[],
    "service_areas" "text"[] DEFAULT '{}'::"text"[],
    "transport_modes" "text"[] DEFAULT '{}'::"text"[],
    "has_own_fleet" boolean DEFAULT false,
    "vehicle_types" "text"[] DEFAULT '{}'::"text"[],
    "special_vehicles" "text"[] DEFAULT '{}'::"text"[],
    "has_warehouse" boolean DEFAULT false,
    "warehouse_area" numeric(10,2),
    "warehouse_locations" "text"[] DEFAULT '{}'::"text"[],
    "rating" numeric(3,2),
    "review_count" integer DEFAULT 0,
    "total_orders" integer DEFAULT 0,
    "on_time_rate" numeric(5,2),
    "payment_terms" "text",
    "credit_limit" numeric(15,2),
    "status" character varying(50) DEFAULT 'ACTIVE'::character varying,
    "is_preferred" boolean DEFAULT false,
    "notes" "text",
    "tags" "text"[] DEFAULT '{}'::"text"[],
    "metadata" "jsonb",
    "created_by" "uuid",
    "updated_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "logistics_providers_rating_check" CHECK ((("rating" >= (0)::numeric) AND ("rating" <= (5)::numeric))),
    CONSTRAINT "logistics_providers_status_check" CHECK ((("status")::"text" = ANY ((ARRAY['ACTIVE'::character varying, 'INACTIVE'::character varying, 'SUSPENDED'::character varying])::"text"[])))
);


ALTER TABLE "public"."logistics_providers" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."order_items" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "order_id" "text" NOT NULL,
    "product_id" "text",
    "product_name" "text" NOT NULL,
    "description" "text",
    "quantity" integer NOT NULL,
    "unit" "text" DEFAULT 'pcs'::"text",
    "unit_price" numeric(15,2) NOT NULL,
    "total_price" numeric(15,2) NOT NULL,
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."order_items" OWNER TO "postgres";


COMMENT ON TABLE "public"."order_items" IS '销售订单项目明细表';



CREATE TABLE IF NOT EXISTS "public"."orders" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "order_number" "text" NOT NULL,
    "project_id" "text" NOT NULL,
    "customer_id" "text" NOT NULL,
    "customer_name" "text" NOT NULL,
    "quotation_id" "text",
    "status" "text" DEFAULT 'Confirmed'::"text",
    "currency" "text" DEFAULT 'USD'::"text",
    "exchange_rate" numeric(10,4) DEFAULT 1.0,
    "incoterm" "text" DEFAULT 'FOB'::"text",
    "port_of_loading" "text",
    "port_of_destination" "text",
    "shipping_method" "text",
    "payment_term" "text" DEFAULT 'T/T'::"text",
    "total_amount" numeric(15,2) NOT NULL,
    "paid_amount" numeric(15,2) DEFAULT 0,
    "notes" "text",
    "created_by" "uuid" NOT NULL,
    "order_date" timestamp with time zone DEFAULT "now"(),
    "expected_delivery_date" timestamp with time zone,
    "actual_delivery_date" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."orders" OWNER TO "postgres";


COMMENT ON TABLE "public"."orders" IS '销售订单表，管理客户订单';



COMMENT ON COLUMN "public"."orders"."status" IS '订单状态：Confirmed(确认)、Processing(处理中)、Shipped(已发货)、Delivered(已交付)、Completed(已完成)、Cancelled(已取消)';



COMMENT ON COLUMN "public"."orders"."paid_amount" IS '已收款金额，用于跟踪付款进度';



COMMENT ON COLUMN "public"."orders"."order_date" IS '订单确认日期';



COMMENT ON COLUMN "public"."orders"."expected_delivery_date" IS '承诺交货日期';



COMMENT ON COLUMN "public"."orders"."actual_delivery_date" IS '实际交货日期';



CREATE TABLE IF NOT EXISTS "public"."packing_types" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text" NOT NULL,
    "description" "text",
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."packing_types" OWNER TO "postgres";


COMMENT ON TABLE "public"."packing_types" IS '包装类型表，定义各种包装方式';



CREATE TABLE IF NOT EXISTS "public"."payment_terms" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text" NOT NULL,
    "type" "text" NOT NULL,
    "days" integer,
    "description" "text",
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."payment_terms" OWNER TO "postgres";


COMMENT ON TABLE "public"."payment_terms" IS '付款条件表，包含T/T、L/C、D/P等付款方式';



CREATE TABLE IF NOT EXISTS "public"."ports" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text" NOT NULL,
    "country" "text" NOT NULL,
    "country_cn" "text" NOT NULL,
    "city" "text",
    "type" "text" NOT NULL,
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "description" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."ports" OWNER TO "postgres";


COMMENT ON TABLE "public"."ports" IS '港口信息表，包含海港、空港、陆港等';



CREATE TABLE IF NOT EXISTS "public"."product_categories" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text",
    "description" "text",
    "parent_id" "text",
    "sort_order" integer DEFAULT 0,
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."product_categories" OWNER TO "postgres";


COMMENT ON TABLE "public"."product_categories" IS '产品分类表，支持多级分类结构';



COMMENT ON COLUMN "public"."product_categories"."parent_id" IS '父分类ID，支持分类层级结构';



COMMENT ON COLUMN "public"."product_categories"."sort_order" IS '排序顺序，用于分类显示排序';



CREATE TABLE IF NOT EXISTS "public"."products" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "sku" "text" NOT NULL,
    "part_number" "text",
    "name" "text" NOT NULL,
    "name_cn" "text",
    "description" "text",
    "description_cn" "text",
    "category_id" "text",
    "project_id" "text",
    "supplier_id" "text",
    "specs" "jsonb",
    "unit" "text" DEFAULT 'pcs'::"text",
    "moq" integer DEFAULT 1,
    "price_with_tax" numeric(15,2),
    "price_without_tax" numeric(15,2),
    "tax_refund_rate" numeric(5,2),
    "currency" "text" DEFAULT 'USD'::"text",
    "packaging_info" "text",
    "weight" numeric(15,3),
    "volume" numeric(15,3),
    "images" "text"[] DEFAULT '{}'::"text"[],
    "attachments" "text"[] DEFAULT '{}'::"text"[],
    "hs_code" "text",
    "tags" "text"[] DEFAULT '{}'::"text"[],
    "status" "text" DEFAULT 'Active'::"text",
    "notes" "text",
    "ai_status" "text" DEFAULT 'none'::"text",
    "ai_result" "jsonb" DEFAULT '{}'::"jsonb",
    "excel_sheets" "jsonb" DEFAULT '{}'::"jsonb",
    "excel_rows" integer,
    "excel_columns" integer,
    "excel_has_headers" boolean,
    "extraction_metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."products" OWNER TO "postgres";


COMMENT ON TABLE "public"."products" IS '产品表，包含完整的产品信息和AI智能处理能力';



COMMENT ON COLUMN "public"."products"."sku" IS '产品SKU，系统内唯一标识';



COMMENT ON COLUMN "public"."products"."part_number" IS '零件号或型号，供应商提供的产品编号';



COMMENT ON COLUMN "public"."products"."specs" IS '产品规格参数，JSON格式存储';



COMMENT ON COLUMN "public"."products"."moq" IS '最小订货量（Minimum Order Quantity）';



COMMENT ON COLUMN "public"."products"."tax_refund_rate" IS '出口退税率，百分比';



COMMENT ON COLUMN "public"."products"."hs_code" IS '海关商品编码，用于报关';



COMMENT ON COLUMN "public"."products"."ai_status" IS 'AI处理状态：none(未处理)、pending(待处理)、processing(处理中)、completed(已完成)、failed(处理失败)';



COMMENT ON COLUMN "public"."products"."ai_result" IS 'AI分析结果，包含数据质量评估、业务洞察等，JSON格式';



COMMENT ON COLUMN "public"."products"."excel_sheets" IS 'Excel工作表信息，记录来源Excel的结构信息';



COMMENT ON COLUMN "public"."products"."excel_rows" IS 'Excel表格行数';



COMMENT ON COLUMN "public"."products"."excel_columns" IS 'Excel表格列数';



COMMENT ON COLUMN "public"."products"."excel_has_headers" IS '是否包含表头，用于数据解析';



COMMENT ON COLUMN "public"."products"."extraction_metadata" IS '文档提取元数据，包含提取方法、来源文档、置信度等信息';



CREATE TABLE IF NOT EXISTS "public"."quotation_pricing_history" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "product_id" "text",
    "product_name" "text" NOT NULL,
    "product_sku" "text",
    "customer_id" "text",
    "customer_name" "text" NOT NULL,
    "quotation_id" "text",
    "unit_price" numeric(15,2) NOT NULL,
    "quantity" integer,
    "currency" "text" DEFAULT 'USD'::"text",
    "cost_at_time" numeric(15,2),
    "effective_cost" numeric(15,2),
    "profit_margin" numeric(5,2),
    "quotation_status" "text",
    "was_accepted" boolean DEFAULT false,
    "negotiated_price" numeric(15,2),
    "final_order_value" numeric(15,2),
    "quoted_at" timestamp with time zone DEFAULT "now"(),
    "decision_date" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."quotation_pricing_history" OWNER TO "postgres";


COMMENT ON TABLE "public"."quotation_pricing_history" IS '产品报价历史表，用于价格趋势分析和智能定价';



COMMENT ON COLUMN "public"."quotation_pricing_history"."effective_cost" IS '有效成本 = 不含税成本 * (1 - 退税率)';



COMMENT ON COLUMN "public"."quotation_pricing_history"."was_accepted" IS '报价是否被客户接受，用于计算接受率';



CREATE OR REPLACE VIEW "public"."product_quotation_stats" AS
 SELECT "p"."id" AS "product_id",
    "p"."sku",
    "p"."name" AS "product_name",
    "count"("qph"."id") AS "total_quotes",
    "count"("qph"."id") FILTER (WHERE ("qph"."was_accepted" = true)) AS "accepted_quotes",
    "round"(((("count"("qph"."id") FILTER (WHERE ("qph"."was_accepted" = true)))::numeric / (NULLIF("count"("qph"."id"), 0))::numeric) * (100)::numeric), 2) AS "acceptance_rate",
    ("avg"("qph"."unit_price"))::numeric(15,2) AS "avg_quoted_price",
    ("min"("qph"."unit_price"))::numeric(15,2) AS "min_quoted_price",
    ("max"("qph"."unit_price"))::numeric(15,2) AS "max_quoted_price",
    ("avg"("qph"."profit_margin"))::numeric(5,2) AS "avg_profit_margin",
    "max"("qph"."quoted_at") AS "last_quoted_at"
   FROM ("public"."products" "p"
     LEFT JOIN "public"."quotation_pricing_history" "qph" ON (("p"."id" = "qph"."product_id")))
  GROUP BY "p"."id", "p"."sku", "p"."name";


ALTER VIEW "public"."product_quotation_stats" OWNER TO "postgres";


COMMENT ON VIEW "public"."product_quotation_stats" IS '产品报价统计视图，提供快速查询产品报价表现';



CREATE TABLE IF NOT EXISTS "public"."products_projects" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "product_id" "text" NOT NULL,
    "project_id" "text" NOT NULL,
    "added_by" "uuid",
    "added_at" timestamp with time zone DEFAULT "now"(),
    "notes" "text",
    "selected_quotation_item_id" "text",
    "selected_supplier_id" "text",
    "estimated_cost" numeric(15,2),
    "cost_source" "text",
    "cost_updated_at" timestamp with time zone,
    "cost_currency" "text" DEFAULT 'USD'::"text",
    "exchange_rate" numeric(10,4) DEFAULT 1.0,
    "cost_notes" "text",
    CONSTRAINT "products_projects_cost_source_check" CHECK (("cost_source" = ANY (ARRAY['rfq_quotation'::"text", 'manual'::"text", 'historical'::"text"])))
);


ALTER TABLE "public"."products_projects" OWNER TO "postgres";


COMMENT ON TABLE "public"."products_projects" IS '产品项目多对多关联表，一个产品可以属于多个项目';



COMMENT ON COLUMN "public"."products_projects"."added_by" IS '添加此关联的用户';



COMMENT ON COLUMN "public"."products_projects"."added_at" IS '添加时间';



COMMENT ON COLUMN "public"."products_projects"."notes" IS '关联备注（可选）';



COMMENT ON COLUMN "public"."products_projects"."selected_quotation_item_id" IS '选定的RFQ报价项ID（到产品级别，支持混合采购）';



COMMENT ON COLUMN "public"."products_projects"."selected_supplier_id" IS '该产品选定的供应商ID';



COMMENT ON COLUMN "public"."products_projects"."estimated_cost" IS '从RFQ供应商报价项同步的预估成本';



COMMENT ON COLUMN "public"."products_projects"."cost_source" IS '成本来源：rfq_quotation(RFQ报价), manual(手动输入), historical(历史数据)';



COMMENT ON COLUMN "public"."products_projects"."cost_updated_at" IS '成本更新时间';



CREATE TABLE IF NOT EXISTS "public"."projects" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "project_number" "text" NOT NULL,
    "name" "text" NOT NULL,
    "customer_id" "text" NOT NULL,
    "customer_name" "text" NOT NULL,
    "type" "text" DEFAULT 'Standard'::"text",
    "status" "text" DEFAULT 'Lead'::"text",
    "stage" "text" DEFAULT 'Inquiry'::"text",
    "priority" "text" DEFAULT 'Normal'::"text",
    "incoterm" "text" DEFAULT 'FOB'::"text",
    "port_of_loading" "text",
    "port_of_destination" "text",
    "currency" "text" DEFAULT 'USD'::"text",
    "exchange_rate" numeric(10,4) DEFAULT 1.0,
    "estimated_value" numeric(15,2) DEFAULT 0,
    "probability" integer DEFAULT 0,
    "tags" "text"[] DEFAULT '{}'::"text"[],
    "notes" "text",
    "owner_id" "uuid" NOT NULL,
    "created_by" "uuid" NOT NULL,
    "expected_close_date" timestamp with time zone,
    "closed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."projects" OWNER TO "postgres";


COMMENT ON TABLE "public"."projects" IS '项目表，管理销售项目全生命周期';



COMMENT ON COLUMN "public"."projects"."project_number" IS '项目编号，系统内唯一标识';



COMMENT ON COLUMN "public"."projects"."type" IS '项目类型：Standard(标准)、Rush(紧急)、Custom(定制)等';



COMMENT ON COLUMN "public"."projects"."status" IS '项目状态：Lead(线索)、Active(进行中)、Won(成功)、Lost(失败)、Cancelled(取消)';



COMMENT ON COLUMN "public"."projects"."stage" IS '项目阶段：Inquiry(询价)、Quotation(报价)、Negotiation(谈判)、Order(订单)、Delivery(交付)、Completed(完成)';



COMMENT ON COLUMN "public"."projects"."priority" IS '优先级：Low(低)、Normal(普通)、High(高)、Urgent(紧急)';



COMMENT ON COLUMN "public"."projects"."incoterm" IS '贸易术语，如FOB、CIF等';



COMMENT ON COLUMN "public"."projects"."estimated_value" IS '项目预估价值';



COMMENT ON COLUMN "public"."projects"."probability" IS '成交概率，0-100百分比';



COMMENT ON COLUMN "public"."projects"."owner_id" IS '项目负责人，通常是销售人员';



COMMENT ON COLUMN "public"."projects"."expected_close_date" IS '预期成交日期';



COMMENT ON COLUMN "public"."projects"."closed_at" IS '实际成交或关闭日期';



CREATE TABLE IF NOT EXISTS "public"."purchase_order_items" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "purchase_order_id" "text" NOT NULL,
    "product_id" "text",
    "product_name" "text" NOT NULL,
    "sku" "text",
    "quantity" integer DEFAULT 1 NOT NULL,
    "unit" "text" DEFAULT 'pcs'::"text",
    "unit_cost" numeric(15,2) NOT NULL,
    "total" numeric(15,2) NOT NULL,
    "notes" "text",
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."purchase_order_items" OWNER TO "postgres";


COMMENT ON TABLE "public"."purchase_order_items" IS '采购订单明细表';



COMMENT ON COLUMN "public"."purchase_order_items"."sort_order" IS '项目排序，控制订单中的显示顺序';



CREATE TABLE IF NOT EXISTS "public"."purchase_orders" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "po_number" "text" NOT NULL,
    "project_id" "text",
    "supplier_id" "text" NOT NULL,
    "order_date" timestamp with time zone DEFAULT "now"(),
    "expected_delivery_date" timestamp with time zone,
    "buyer_details" "jsonb",
    "supplier_name" "text" NOT NULL,
    "supplier_address" "jsonb",
    "supplier_contact" "text",
    "subtotal" numeric(15,2) DEFAULT 0,
    "tax_rate" numeric(5,2) DEFAULT 0,
    "tax_amount" numeric(15,2) DEFAULT 0,
    "grand_total" numeric(15,2) DEFAULT 0,
    "status" "text" DEFAULT 'Draft'::"text",
    "notes" "text",
    "created_by" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."purchase_orders" OWNER TO "postgres";


COMMENT ON TABLE "public"."purchase_orders" IS '采购订单表，管理向供应商的采购订单';



COMMENT ON COLUMN "public"."purchase_orders"."po_number" IS '采购订单号，格式：PO-YYYY-XXXXX';



COMMENT ON COLUMN "public"."purchase_orders"."buyer_details" IS '买方信息 (JSON格式: {name, address, city, state, postal_code, country, contact})';



COMMENT ON COLUMN "public"."purchase_orders"."supplier_address" IS '供应商地址 (JSON格式: {address, city, state, postal_code, country})';



COMMENT ON COLUMN "public"."purchase_orders"."tax_rate" IS '税率百分比，如 10 表示 10%';



COMMENT ON COLUMN "public"."purchase_orders"."status" IS '订单状态：Draft(草稿)、Sent(已发送)、Confirmed(已确认)、Processing(处理中)、Shipped(已发货)、Delivered(已交付)、Completed(已完成)、Cancelled(已取消)';



CREATE TABLE IF NOT EXISTS "public"."quotation_ai_insights" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "quotation_id" "text" NOT NULL,
    "recommended_products" "jsonb" DEFAULT '[]'::"jsonb",
    "pricing_suggestions" "jsonb" DEFAULT '[]'::"jsonb",
    "profit_analysis" "jsonb" DEFAULT '{}'::"jsonb",
    "competitive_analysis" "jsonb" DEFAULT '{}'::"jsonb",
    "generated_content" "jsonb" DEFAULT '{}'::"jsonb",
    "scenarios" "jsonb" DEFAULT '[]'::"jsonb",
    "ai_model_used" "text",
    "confidence_score" numeric(5,2),
    "analysis_version" "text" DEFAULT '1.0'::"text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."quotation_ai_insights" OWNER TO "postgres";


COMMENT ON TABLE "public"."quotation_ai_insights" IS 'AI分析结果存储表，包含推荐、定价、利润和竞争力分析';



COMMENT ON COLUMN "public"."quotation_ai_insights"."recommended_products" IS '推荐产品列表，包含推荐理由和置信度';



COMMENT ON COLUMN "public"."quotation_ai_insights"."pricing_suggestions" IS '智能定价建议，包含三档价格策略';



COMMENT ON COLUMN "public"."quotation_ai_insights"."profit_analysis" IS '利润分析结果，包含单项和整体利润率';



COMMENT ON COLUMN "public"."quotation_ai_insights"."competitive_analysis" IS '竞争力分析，对比历史数据和市场定位';



CREATE TABLE IF NOT EXISTS "public"."quotation_cost_allocations" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "quotation_id" "text",
    "quotation_draft_id" "text",
    "quotation_item_id" "text",
    "product_id" "text",
    "product_name" "text" NOT NULL,
    "quantity" integer NOT NULL,
    "product_cost" numeric(15,2) NOT NULL,
    "domestic_transport_allocated" numeric(15,2) DEFAULT 0,
    "customs_clearance_allocated" numeric(15,2) DEFAULT 0,
    "port_charges_allocated" numeric(15,2) DEFAULT 0,
    "inspection_allocated" numeric(15,2) DEFAULT 0,
    "international_freight_allocated" numeric(15,2) DEFAULT 0,
    "insurance_allocated" numeric(15,2) DEFAULT 0,
    "import_duty_allocated" numeric(15,2) DEFAULT 0,
    "destination_clearance_allocated" numeric(15,2) DEFAULT 0,
    "destination_transport_allocated" numeric(15,2) DEFAULT 0,
    "allocation_method" "text",
    "allocation_ratio" numeric(10,6),
    "total_cost_per_unit" numeric(15,2),
    "selling_price_per_unit" numeric(15,2),
    "profit_margin" numeric(5,2),
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "quotation_cost_allocations_allocation_method_check" CHECK (("allocation_method" = ANY (ARRAY['by_quantity'::"text", 'by_weight'::"text", 'by_volume'::"text", 'by_value'::"text"])))
);


ALTER TABLE "public"."quotation_cost_allocations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."quotation_drafts" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "project_id" "text" NOT NULL,
    "customer_id" "text" NOT NULL,
    "created_by" "uuid" NOT NULL,
    "draft_data" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "incoterm" "text" DEFAULT 'FOB'::"text",
    "origin_port" "text",
    "destination_port" "text",
    "cost_allocation" "jsonb" DEFAULT '{}'::"jsonb",
    "pending_inquiries" "text"[] DEFAULT '{}'::"text"[],
    "service_costs" "jsonb" DEFAULT '{}'::"jsonb",
    "status" "text" DEFAULT 'editing'::"text",
    "converted_to_quotation_id" "text",
    "converted_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "last_accessed_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "quotation_drafts_status_check" CHECK (("status" = ANY (ARRAY['editing'::"text", 'waiting_quotes'::"text", 'ready'::"text", 'converted'::"text", 'abandoned'::"text"])))
);


ALTER TABLE "public"."quotation_drafts" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."quotation_drafts_summary" AS
 SELECT "qd"."id",
    "qd"."project_id",
    "p"."name" AS "project_name",
    "p"."project_number",
    "qd"."customer_id",
    "c"."name" AS "customer_name",
    "qd"."incoterm",
    "qd"."status",
    "qd"."created_by",
    "u"."email" AS "creator_email",
    "jsonb_array_length"(COALESCE(("qd"."draft_data" -> 'items'::"text"), '[]'::"jsonb")) AS "items_count",
    "array_length"("qd"."pending_inquiries", 1) AS "pending_inquiries_count",
    "qd"."created_at",
    "qd"."updated_at",
    "qd"."last_accessed_at",
    "qd"."converted_at",
    "qd"."converted_to_quotation_id"
   FROM ((("public"."quotation_drafts" "qd"
     LEFT JOIN "public"."projects" "p" ON (("qd"."project_id" = "p"."id")))
     LEFT JOIN "public"."customers" "c" ON (("qd"."customer_id" = "c"."id")))
     LEFT JOIN "auth"."users" "u" ON (("qd"."created_by" = "u"."id")));


ALTER VIEW "public"."quotation_drafts_summary" OWNER TO "postgres";


COMMENT ON VIEW "public"."quotation_drafts_summary" IS '报价草稿列表视图';



CREATE TABLE IF NOT EXISTS "public"."quotation_items" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "quotation_id" "text" NOT NULL,
    "product_id" "text",
    "product_name" "text" NOT NULL,
    "product_name_cn" "text",
    "description" "text",
    "specs" "jsonb",
    "quantity" integer NOT NULL,
    "unit" "text" DEFAULT 'pcs'::"text",
    "unit_price" numeric(15,2) NOT NULL,
    "total_price" numeric(15,2) NOT NULL,
    "notes" "text",
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "ai_recommended" boolean DEFAULT false,
    "ai_confidence" numeric(5,2),
    "ai_reasoning" "text",
    "cost_info" "jsonb" DEFAULT '{}'::"jsonb",
    "profit_margin" numeric(5,2),
    "price_strategy" "text",
    CONSTRAINT "quotation_items_price_strategy_check" CHECK (("price_strategy" = ANY (ARRAY['aggressive'::"text", 'moderate'::"text", 'conservative'::"text"])))
);


ALTER TABLE "public"."quotation_items" OWNER TO "postgres";


COMMENT ON TABLE "public"."quotation_items" IS '报价项目明细表';



COMMENT ON COLUMN "public"."quotation_items"."sort_order" IS '项目排序，控制报价单中的显示顺序';



COMMENT ON COLUMN "public"."quotation_items"."ai_recommended" IS '是否为AI推荐的产品';



COMMENT ON COLUMN "public"."quotation_items"."ai_confidence" IS 'AI推荐或定价的置信度 (0-1)';



COMMENT ON COLUMN "public"."quotation_items"."cost_info" IS '成本信息JSONB，包含含税价、不含税价、退税率等';



COMMENT ON COLUMN "public"."quotation_items"."profit_margin" IS '利润率百分比';



COMMENT ON COLUMN "public"."quotation_items"."price_strategy" IS '定价策略：激进/中庸/保守';



CREATE TABLE IF NOT EXISTS "public"."quotation_service_inquiries" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "quotation_draft_id" "text" NOT NULL,
    "service_type" "text" NOT NULL,
    "provider_id" "text",
    "provider_name" "text",
    "provider_contact" "text",
    "inquiry_details" "jsonb" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text",
    "quoted_amount" numeric(15,2),
    "quoted_currency" "text" DEFAULT 'USD'::"text",
    "quote_details" "jsonb",
    "quote_valid_until" timestamp with time zone,
    "quote_received_at" timestamp with time zone,
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "quotation_service_inquiries_service_type_check" CHECK (("service_type" = ANY (ARRAY['logistics'::"text", 'insurance'::"text", 'customs_clearance'::"text", 'inspection'::"text", 'warehousing'::"text", 'other'::"text"]))),
    CONSTRAINT "quotation_service_inquiries_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'quoted'::"text", 'accepted'::"text", 'rejected'::"text", 'timeout'::"text", 'cancelled'::"text"])))
);


ALTER TABLE "public"."quotation_service_inquiries" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."quotations" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "quotation_number" "text" NOT NULL,
    "project_id" "text",
    "customer_id" "text" NOT NULL,
    "customer_name" "text" NOT NULL,
    "version" integer DEFAULT 1,
    "status" "text" DEFAULT 'Draft'::"text",
    "currency" "text" DEFAULT 'USD'::"text",
    "exchange_rate" numeric(10,4) DEFAULT 1.0,
    "incoterm" "text" DEFAULT 'FOB'::"text",
    "port_of_loading" "text",
    "port_of_destination" "text",
    "shipping_method" "text",
    "payment_term" "text" DEFAULT 'T/T'::"text",
    "validity_days" integer DEFAULT 30,
    "delivery_days" integer DEFAULT 30,
    "total_amount" numeric(15,2) DEFAULT 0,
    "discount" numeric(15,2) DEFAULT 0,
    "final_amount" numeric(15,2) DEFAULT 0,
    "notes" "text",
    "terms_and_conditions" "text",
    "prepared_by" "uuid" NOT NULL,
    "approved_by" "uuid",
    "approved_at" timestamp with time zone,
    "sent_at" timestamp with time zone,
    "expired_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."quotations" OWNER TO "postgres";


COMMENT ON TABLE "public"."quotations" IS '报价表，管理客户报价全流程';



COMMENT ON COLUMN "public"."quotations"."version" IS '报价版本号，支持同一项目多版本报价';



COMMENT ON COLUMN "public"."quotations"."status" IS '报价状态：Draft(草稿)、Sent(已发送)、Accepted(已接受)、Rejected(已拒绝)、Expired(已过期)';



COMMENT ON COLUMN "public"."quotations"."validity_days" IS '报价有效天数';



COMMENT ON COLUMN "public"."quotations"."delivery_days" IS '承诺交货天数';



COMMENT ON COLUMN "public"."quotations"."total_amount" IS '报价总金额，不含折扣';



COMMENT ON COLUMN "public"."quotations"."final_amount" IS '最终金额，扣除折扣后';



CREATE TABLE IF NOT EXISTS "public"."rfq_items" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "rfq_id" "text" NOT NULL,
    "product_id" "text",
    "product_name" "text" NOT NULL,
    "product_name_cn" "text",
    "description" "text",
    "sku" "text",
    "part_number" "text",
    "quantity" integer NOT NULL,
    "unit" "text" DEFAULT 'PCS'::"text",
    "target_price" numeric(15,2),
    "currency" "text" DEFAULT 'USD'::"text",
    "required_specs" "jsonb",
    "sort_order" integer DEFAULT 0,
    "remarks" "text",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."rfq_items" OWNER TO "postgres";


COMMENT ON TABLE "public"."rfq_items" IS 'RFQ产品明细表';



CREATE TABLE IF NOT EXISTS "public"."rfq_product_selections" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "rfq_id" "text" NOT NULL,
    "product_id" "text",
    "selected_quotation_id" "text" NOT NULL,
    "selected_quotation_item_id" "text" NOT NULL,
    "selected_supplier_id" "text" NOT NULL,
    "unit_price" numeric(15,2) NOT NULL,
    "currency" "text" DEFAULT 'USD'::"text",
    "selection_reason" "text",
    "selection_notes" "text",
    "selected_by" "uuid" NOT NULL,
    "selected_at" timestamp with time zone DEFAULT "now"(),
    "rfq_item_id" "text"
);


ALTER TABLE "public"."rfq_product_selections" OWNER TO "postgres";


COMMENT ON TABLE "public"."rfq_product_selections" IS 'RFQ比价后产品级别的供应商选择记录（支持混合采购和新RFQ系统）';



COMMENT ON COLUMN "public"."rfq_product_selections"."product_id" IS '产品ID（可选，旧系统使用）';



COMMENT ON COLUMN "public"."rfq_product_selections"."rfq_item_id" IS 'RFQ产品项ID（新系统使用）';



CREATE TABLE IF NOT EXISTS "public"."rfq_quotation_items" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "quotation_id" "text" NOT NULL,
    "product_id" "text",
    "product_name" "text" NOT NULL,
    "product_description" "text",
    "specifications" "text",
    "quantity" integer NOT NULL,
    "unit" "text" DEFAULT 'pcs'::"text",
    "unit_price" numeric(15,2) NOT NULL,
    "total_price" numeric(15,2) NOT NULL,
    "moq" integer,
    "lead_time_days" integer,
    "origin_country" "text",
    "is_selected" boolean DEFAULT false,
    "selection_reason" "text",
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."rfq_quotation_items" OWNER TO "postgres";


COMMENT ON TABLE "public"."rfq_quotation_items" IS 'RFQ供应商报价明细表';



COMMENT ON COLUMN "public"."rfq_quotation_items"."is_selected" IS '是否被选中用于混合采购';



CREATE TABLE IF NOT EXISTS "public"."rfq_quotations" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "supplier_id" "text" NOT NULL,
    "quotation_number" "text",
    "quoted_by" "text",
    "quoted_at" timestamp with time zone DEFAULT "now"(),
    "currency" "text" DEFAULT 'USD'::"text",
    "incoterm" "text",
    "payment_terms" "text",
    "delivery_terms" "text",
    "lead_time_days" integer,
    "valid_from" "date" DEFAULT CURRENT_DATE,
    "valid_until" "date",
    "total_amount" numeric(15,2),
    "status" "text" DEFAULT 'received'::"text",
    "quality_score" numeric(3,2),
    "price_score" numeric(3,2),
    "delivery_score" numeric(3,2),
    "overall_score" numeric(3,2),
    "notes" "text",
    "ai_analysis" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "rfq_id" "text" NOT NULL,
    CONSTRAINT "rfq_quotations_status_check" CHECK (("status" = ANY (ARRAY['received'::"text", 'under_review'::"text", 'selected'::"text", 'accepted'::"text", 'rejected'::"text", 'expired'::"text"])))
);


ALTER TABLE "public"."rfq_quotations" OWNER TO "postgres";


COMMENT ON TABLE "public"."rfq_quotations" IS 'RFQ供应商报价主表';



COMMENT ON COLUMN "public"."rfq_quotations"."status" IS '报价状态：received(已收到), selected(已选中), accepted(已接受), rejected(已拒绝)';



COMMENT ON COLUMN "public"."rfq_quotations"."rfq_id" IS 'RFQ表的外键（rfqs）';



CREATE TABLE IF NOT EXISTS "public"."rfq_suppliers" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "rfq_id" "text" NOT NULL,
    "supplier_id" "text" NOT NULL,
    "sent_at" timestamp with time zone,
    "sent_to_email" "text",
    "send_status" "text" DEFAULT 'pending'::"text",
    "replied_at" timestamp with time zone,
    "reply_status" "text" DEFAULT 'pending'::"text",
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "rfq_suppliers_reply_status_check" CHECK (("reply_status" = ANY (ARRAY['pending'::"text", 'replied'::"text", 'declined'::"text", 'expired'::"text"]))),
    CONSTRAINT "rfq_suppliers_send_status_check" CHECK (("send_status" = ANY (ARRAY['pending'::"text", 'sent'::"text", 'failed'::"text", 'bounced'::"text"])))
);


ALTER TABLE "public"."rfq_suppliers" OWNER TO "postgres";


COMMENT ON TABLE "public"."rfq_suppliers" IS 'RFQ发送给供应商的记录表（替代旧的rfq_supplier_records）';



COMMENT ON COLUMN "public"."rfq_suppliers"."send_status" IS '发送状态：pending(待发送), sent(已发送), failed(失败), bounced(退回)';



COMMENT ON COLUMN "public"."rfq_suppliers"."reply_status" IS '回复状态：pending(等待), replied(已回复), declined(拒绝), expired(过期)';



CREATE TABLE IF NOT EXISTS "public"."rfqs" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "rfq_number" "text" NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "project_id" "text",
    "customer_id" "text",
    "currency" "text" DEFAULT 'USD'::"text",
    "incoterm" "text",
    "payment_terms" "text",
    "expected_delivery_date" "date",
    "status" "text" DEFAULT 'draft'::"text",
    "ai_analysis" "jsonb",
    "ai_analyzed_at" timestamp with time zone,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "attachments" "text"[] DEFAULT '{}'::"text"[],
    "issue_date" "date",
    "response_deadline" "date",
    "required_by_date" "date",
    "special_instructions" "text",
    "port_of_loading" "text",
    "port_of_destination" "text",
    "items" "jsonb" DEFAULT '[]'::"jsonb",
    CONSTRAINT "rfqs_status_check" CHECK (("status" = ANY (ARRAY['draft'::"text", 'sent'::"text", 'quoted'::"text", 'closed'::"text"])))
);


ALTER TABLE "public"."rfqs" OWNER TO "postgres";


COMMENT ON TABLE "public"."rfqs" IS '新RFQ主表，用于替代rfq_records';



COMMENT ON COLUMN "public"."rfqs"."status" IS 'RFQ状态：draft(草稿), sent(已发送), quoted(已报价), closed(已关闭)';



COMMENT ON COLUMN "public"."rfqs"."ai_analysis" IS 'AI比价分析结果，包含推荐方案';



COMMENT ON COLUMN "public"."rfqs"."attachments" IS '附件数组，存储相关文档的URL或文件路径';



COMMENT ON COLUMN "public"."rfqs"."issue_date" IS 'RFQ发布日期';



COMMENT ON COLUMN "public"."rfqs"."response_deadline" IS '供应商响应截止日期';



COMMENT ON COLUMN "public"."rfqs"."required_by_date" IS '客户要求的交货日期';



COMMENT ON COLUMN "public"."rfqs"."special_instructions" IS '特殊说明和要求';



COMMENT ON COLUMN "public"."rfqs"."port_of_loading" IS '装货港';



COMMENT ON COLUMN "public"."rfqs"."port_of_destination" IS '目的港';



COMMENT ON COLUMN "public"."rfqs"."items" IS '产品明细数组（向后兼容），建议使用 rfq_items 表存储产品明细';



CREATE TABLE IF NOT EXISTS "public"."service_inquiry_records" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "inquiry_number" character varying(50) NOT NULL,
    "project_id" "uuid",
    "cost_budget_id" "uuid",
    "cost_item_id" "uuid",
    "service_category" character varying(50) NOT NULL,
    "provider_type" character varying(50) NOT NULL,
    "provider_id" "uuid" NOT NULL,
    "provider_name" character varying(200),
    "contact_person" character varying(100),
    "inquiry_type" character varying(100) NOT NULL,
    "inquiry_details" "jsonb" NOT NULL,
    "contact_method" character varying(50),
    "recipient_email" character varying(200),
    "recipient_phone" character varying(50),
    "recipient_wechat" character varying(100),
    "email_subject" character varying(500),
    "email_body" "text",
    "status" character varying(50) DEFAULT 'DRAFT'::character varying,
    "sent_at" timestamp with time zone,
    "response_at" timestamp with time zone,
    "follow_up_at" timestamp with time zone,
    "quoted_amount" numeric(15,2),
    "quoted_currency" character varying(10) DEFAULT 'CNY'::character varying,
    "quoted_amount_cny" numeric(15,2),
    "exchange_rate" numeric(10,4),
    "validity_period" integer,
    "payment_terms" "text",
    "lead_time" integer,
    "special_terms" "text",
    "is_best_offer" boolean DEFAULT false,
    "comparison_notes" "text",
    "notes" "text",
    "attachments" "text"[] DEFAULT '{}'::"text"[],
    "internal_notes" "text",
    "metadata" "jsonb",
    "created_by" "uuid",
    "updated_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "service_inquiry_records_service_category_check" CHECK ((("service_category")::"text" = ANY ((ARRAY['LOGISTICS'::character varying, 'INSPECTION'::character varying, 'INSURANCE'::character varying, 'CUSTOMS'::character varying, 'FREIGHT'::character varying])::"text"[]))),
    CONSTRAINT "service_inquiry_records_status_check" CHECK ((("status")::"text" = ANY ((ARRAY['DRAFT'::character varying, 'PENDING'::character varying, 'SENT'::character varying, 'RECEIVED'::character varying, 'QUOTED'::character varying, 'ACCEPTED'::character varying, 'REJECTED'::character varying, 'EXPIRED'::character varying, 'CANCELLED'::character varying])::"text"[])))
);


ALTER TABLE "public"."service_inquiry_records" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."shipping_lines" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text" NOT NULL,
    "type" "text" NOT NULL,
    "website" "text",
    "contact" "text",
    "description" "text",
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."shipping_lines" OWNER TO "postgres";


COMMENT ON TABLE "public"."shipping_lines" IS '承运人表，包含船公司、航空公司等';



CREATE TABLE IF NOT EXISTS "public"."shipping_methods" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text" NOT NULL,
    "type" "text" NOT NULL,
    "description" "text",
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."shipping_methods" OWNER TO "postgres";


COMMENT ON TABLE "public"."shipping_methods" IS '运输方式表，包含海运、空运、陆运、快递等';



CREATE TABLE IF NOT EXISTS "public"."supplier_bank_accounts" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "supplier_id" "text" NOT NULL,
    "bank_name" "text" NOT NULL,
    "account_number" "text" NOT NULL,
    "account_holder_name" "text",
    "swift_code" "text",
    "iban" "text",
    "currency" "text" DEFAULT 'USD'::"text",
    "is_primary" boolean DEFAULT false,
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."supplier_bank_accounts" OWNER TO "postgres";


COMMENT ON TABLE "public"."supplier_bank_accounts" IS '供应商银行账户表，管理供应商的银行收款信息';



COMMENT ON COLUMN "public"."supplier_bank_accounts"."bank_name" IS '银行名称';



COMMENT ON COLUMN "public"."supplier_bank_accounts"."account_number" IS '银行账户号码';



COMMENT ON COLUMN "public"."supplier_bank_accounts"."account_holder_name" IS '账户持有人姓名';



COMMENT ON COLUMN "public"."supplier_bank_accounts"."swift_code" IS 'SWIFT代码，用于国际转账';



COMMENT ON COLUMN "public"."supplier_bank_accounts"."iban" IS 'IBAN号码，国际银行账户号码';



COMMENT ON COLUMN "public"."supplier_bank_accounts"."is_primary" IS '是否为主账户，默认付款账户';



CREATE TABLE IF NOT EXISTS "public"."supplier_contacts" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "supplier_id" "text" NOT NULL,
    "name" "text" NOT NULL,
    "position" "text",
    "department" "text",
    "email" "text" NOT NULL,
    "phone" "text",
    "mobile" "text",
    "wechat" "text",
    "whatsapp" "text",
    "is_primary" boolean DEFAULT false,
    "notes" "text",
    "avatar_url" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."supplier_contacts" OWNER TO "postgres";


COMMENT ON TABLE "public"."supplier_contacts" IS '供应商联系人表，管理供应商的多个联系人';



COMMENT ON COLUMN "public"."supplier_contacts"."is_primary" IS '是否为主要联系人，用于默认通信';



COMMENT ON COLUMN "public"."supplier_contacts"."avatar_url" IS '联系人头像URL';



CREATE TABLE IF NOT EXISTS "public"."suppliers" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "supplier_number" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text",
    "type" "text" DEFAULT 'Manufacturer'::"text",
    "country" "text" NOT NULL,
    "city" "text",
    "address" "text",
    "website" "text",
    "tax_id" "text",
    "rating" integer DEFAULT 0,
    "payment_term" "text" DEFAULT 'T/T'::"text",
    "currency" "text" DEFAULT 'CNY'::"text",
    "email" "text",
    "phone" "text",
    "tags" "text"[] DEFAULT '{}'::"text"[],
    "notes" "text",
    "is_active" boolean DEFAULT true,
    "business_registration_no" "text",
    "industry" "text",
    "review_count" integer DEFAULT 0,
    "billing_address" "jsonb",
    "shipping_address" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."suppliers" OWNER TO "postgres";


COMMENT ON TABLE "public"."suppliers" IS '供应商表，存储供应商基本信息和商务条件';



COMMENT ON COLUMN "public"."suppliers"."type" IS '供应商类型：Manufacturer(制造商)、Trader(贸易商)、Agent(代理商)';



COMMENT ON COLUMN "public"."suppliers"."rating" IS '供应商评级，1-5分制';



COMMENT ON COLUMN "public"."suppliers"."business_registration_no" IS '商业注册号';



COMMENT ON COLUMN "public"."suppliers"."industry" IS '行业分类';



COMMENT ON COLUMN "public"."suppliers"."review_count" IS '评论数量统计';



COMMENT ON COLUMN "public"."suppliers"."billing_address" IS '账单地址 (JSON格式: {address_line1, address_line2, city, state, postal_code, country})';



COMMENT ON COLUMN "public"."suppliers"."shipping_address" IS '送货地址 (JSON格式: {address_line1, address_line2, city, state, postal_code, country})';



CREATE TABLE IF NOT EXISTS "public"."system_settings" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "key" "text" NOT NULL,
    "value" "text" NOT NULL,
    "category" "text" DEFAULT 'General'::"text",
    "description" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."system_settings" OWNER TO "postgres";


COMMENT ON TABLE "public"."system_settings" IS '系统全局设置表，存储系统级配置信息';



CREATE TABLE IF NOT EXISTS "public"."templates" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "category" "text",
    "status" "text" DEFAULT 'Active'::"text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."templates" OWNER TO "postgres";


COMMENT ON TABLE "public"."templates" IS '模板表，存储各种文档模板';



CREATE TABLE IF NOT EXISTS "public"."trade_types" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text" NOT NULL,
    "description" "text",
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."trade_types" OWNER TO "postgres";


COMMENT ON TABLE "public"."trade_types" IS '贸易类型表，定义贸易方式分类';



CREATE TABLE IF NOT EXISTS "public"."units_of_measurement" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "name_cn" "text" NOT NULL,
    "type" "text" NOT NULL,
    "description" "text",
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."units_of_measurement" OWNER TO "postgres";


COMMENT ON TABLE "public"."units_of_measurement" IS '计量单位表，包含各种度量单位';



CREATE TABLE IF NOT EXISTS "public"."user_settings" (
    "id" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "smtp_host" "text",
    "smtp_port" integer,
    "smtp_user" "text",
    "smtp_pass" "text",
    "smtp_from" "text",
    "smtp_secure" boolean DEFAULT false,
    "rfq_email_company_name" "text",
    "rfq_email_subject" "text",
    "rfq_email_greeting" "text",
    "rfq_email_intro" "text",
    "rfq_email_closing" "text",
    "rfq_email_signature" "text",
    "rfq_email_footer" "text",
    "language" "text" DEFAULT 'zh'::"text",
    "timezone" "text" DEFAULT 'Asia/Shanghai'::"text",
    "currency" "text" DEFAULT 'CNY'::"text",
    "theme" "text" DEFAULT 'light'::"text",
    "email_notifications" boolean DEFAULT true,
    "push_notifications" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."user_settings" OWNER TO "postgres";


COMMENT ON TABLE "public"."user_settings" IS '用户个人设置表，包含SMTP配置、RFQ邮件模板、个人偏好等';



CREATE OR REPLACE VIEW "public"."v_rfq_product_selections" AS
 SELECT "s"."id",
    "s"."rfq_id",
    "s"."product_id",
    "s"."selected_quotation_id",
    "s"."selected_quotation_item_id",
    "s"."selected_supplier_id",
    "s"."unit_price",
    "s"."currency",
    "s"."selection_reason",
    "s"."selection_notes",
    "s"."selected_by",
    "s"."selected_at",
    "s"."rfq_item_id",
        CASE
            WHEN ("s"."rfq_item_id" IS NOT NULL) THEN "ri"."product_name"
            WHEN ("s"."product_id" IS NOT NULL) THEN "p"."name"
            ELSE 'Unknown'::"text"
        END AS "product_name",
    "ri"."sku" AS "rfq_item_sku",
    "ri"."quantity" AS "rfq_item_quantity",
    "ri"."unit" AS "rfq_item_unit",
    "p"."name" AS "linked_product_name",
    "p"."sku" AS "linked_product_sku",
    "sup"."name" AS "supplier_name",
    "q"."quotation_number"
   FROM (((("public"."rfq_product_selections" "s"
     LEFT JOIN "public"."rfq_items" "ri" ON (("s"."rfq_item_id" = "ri"."id")))
     LEFT JOIN "public"."products" "p" ON (("s"."product_id" = "p"."id")))
     LEFT JOIN "public"."suppliers" "sup" ON (("s"."selected_supplier_id" = "sup"."id")))
     LEFT JOIN "public"."rfq_quotations" "q" ON (("s"."selected_quotation_id" = "q"."id")));


ALTER VIEW "public"."v_rfq_product_selections" OWNER TO "postgres";


COMMENT ON VIEW "public"."v_rfq_product_selections" IS 'RFQ产品选择视图（包含产品和供应商详情）';



CREATE OR REPLACE VIEW "public"."v_service_providers_summary" AS
 SELECT 'LOGISTICS'::"text" AS "provider_type",
    "logistics_providers"."id",
    "logistics_providers"."company_name" AS "provider_name",
    "logistics_providers"."contact_person",
    "logistics_providers"."email",
    "logistics_providers"."phone",
    "logistics_providers"."rating",
    "logistics_providers"."total_orders" AS "total_transactions",
    "logistics_providers"."status",
    "logistics_providers"."is_preferred"
   FROM "public"."logistics_providers"
UNION ALL
 SELECT 'INSPECTION'::"text" AS "provider_type",
    "inspection_agencies"."id",
    "inspection_agencies"."agency_name" AS "provider_name",
    "inspection_agencies"."contact_person",
    "inspection_agencies"."email",
    "inspection_agencies"."phone",
    "inspection_agencies"."rating",
    "inspection_agencies"."total_inspections" AS "total_transactions",
    "inspection_agencies"."status",
    "inspection_agencies"."is_preferred"
   FROM "public"."inspection_agencies"
UNION ALL
 SELECT 'INSURANCE'::"text" AS "provider_type",
    "insurance_companies"."id",
    "insurance_companies"."company_name" AS "provider_name",
    "insurance_companies"."contact_person",
    "insurance_companies"."email",
    "insurance_companies"."phone",
    "insurance_companies"."rating",
    "insurance_companies"."total_policies" AS "total_transactions",
    "insurance_companies"."status",
    "insurance_companies"."is_preferred"
   FROM "public"."insurance_companies"
UNION ALL
 SELECT 'CUSTOMS'::"text" AS "provider_type",
    "customs_brokers"."id",
    "customs_brokers"."broker_name" AS "provider_name",
    "customs_brokers"."contact_person",
    "customs_brokers"."email",
    "customs_brokers"."phone",
    "customs_brokers"."rating",
    "customs_brokers"."total_declarations" AS "total_transactions",
    "customs_brokers"."status",
    "customs_brokers"."is_preferred"
   FROM "public"."customs_brokers"
UNION ALL
 SELECT 'FREIGHT'::"text" AS "provider_type",
    "freight_forwarders"."id",
    "freight_forwarders"."company_name" AS "provider_name",
    "freight_forwarders"."contact_person",
    "freight_forwarders"."email",
    "freight_forwarders"."phone",
    "freight_forwarders"."rating",
    "freight_forwarders"."total_shipments" AS "total_transactions",
    "freight_forwarders"."status",
    "freight_forwarders"."is_preferred"
   FROM "public"."freight_forwarders";


ALTER VIEW "public"."v_service_providers_summary" OWNER TO "postgres";


COMMENT ON VIEW "public"."v_service_providers_summary" IS '服务供应商汇总视图，用于统一查询所有类型的服务供应商';



ALTER TABLE ONLY "public"."agent_executions"
    ADD CONSTRAINT "agent_executions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."agent_prompts"
    ADD CONSTRAINT "agent_prompts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."agent_use_cases"
    ADD CONSTRAINT "agent_use_cases_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."ai_agents"
    ADD CONSTRAINT "ai_agents_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."ai_agents"
    ADD CONSTRAINT "ai_agents_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."audit_logs"
    ADD CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."certifications"
    ADD CONSTRAINT "certifications_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."certifications"
    ADD CONSTRAINT "certifications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."container_types"
    ADD CONSTRAINT "container_types_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."container_types"
    ADD CONSTRAINT "container_types_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."customer_contacts"
    ADD CONSTRAINT "customer_contacts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."customers"
    ADD CONSTRAINT "customers_customer_number_key" UNIQUE ("customer_number");



ALTER TABLE ONLY "public"."customers"
    ADD CONSTRAINT "customers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."customs_brokers"
    ADD CONSTRAINT "customs_brokers_broker_code_key" UNIQUE ("broker_code");



ALTER TABLE ONLY "public"."customs_brokers"
    ADD CONSTRAINT "customs_brokers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."customs_documents"
    ADD CONSTRAINT "customs_documents_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."customs_documents"
    ADD CONSTRAINT "customs_documents_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."document_processing_jobs"
    ADD CONSTRAINT "document_processing_jobs_job_number_key" UNIQUE ("job_number");



ALTER TABLE ONLY "public"."document_processing_jobs"
    ADD CONSTRAINT "document_processing_jobs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."extracted_records"
    ADD CONSTRAINT "extracted_records_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."files"
    ADD CONSTRAINT "files_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."freight_forwarders"
    ADD CONSTRAINT "freight_forwarders_company_code_key" UNIQUE ("company_code");



ALTER TABLE ONLY "public"."freight_forwarders"
    ADD CONSTRAINT "freight_forwarders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."incoterms"
    ADD CONSTRAINT "incoterms_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."incoterms"
    ADD CONSTRAINT "incoterms_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."inspection_agencies"
    ADD CONSTRAINT "inspection_agencies_agency_code_key" UNIQUE ("agency_code");



ALTER TABLE ONLY "public"."inspection_agencies"
    ADD CONSTRAINT "inspection_agencies_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."insurance_companies"
    ADD CONSTRAINT "insurance_companies_company_code_key" UNIQUE ("company_code");



ALTER TABLE ONLY "public"."insurance_companies"
    ADD CONSTRAINT "insurance_companies_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."insurance_types"
    ADD CONSTRAINT "insurance_types_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."insurance_types"
    ADD CONSTRAINT "insurance_types_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."leads"
    ADD CONSTRAINT "leads_lead_number_key" UNIQUE ("lead_number");



ALTER TABLE ONLY "public"."leads"
    ADD CONSTRAINT "leads_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."logistics_providers"
    ADD CONSTRAINT "logistics_providers_company_code_key" UNIQUE ("company_code");



ALTER TABLE ONLY "public"."logistics_providers"
    ADD CONSTRAINT "logistics_providers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_order_number_key" UNIQUE ("order_number");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."packing_types"
    ADD CONSTRAINT "packing_types_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."packing_types"
    ADD CONSTRAINT "packing_types_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."payment_terms"
    ADD CONSTRAINT "payment_terms_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."payment_terms"
    ADD CONSTRAINT "payment_terms_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."ports"
    ADD CONSTRAINT "ports_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."ports"
    ADD CONSTRAINT "ports_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."product_categories"
    ADD CONSTRAINT "product_categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."products_projects"
    ADD CONSTRAINT "products_projects_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."products_projects"
    ADD CONSTRAINT "products_projects_product_id_project_id_key" UNIQUE ("product_id", "project_id");



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_sku_key" UNIQUE ("sku");



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_project_number_key" UNIQUE ("project_number");



ALTER TABLE ONLY "public"."purchase_order_items"
    ADD CONSTRAINT "purchase_order_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."purchase_orders"
    ADD CONSTRAINT "purchase_orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."purchase_orders"
    ADD CONSTRAINT "purchase_orders_po_number_key" UNIQUE ("po_number");



ALTER TABLE ONLY "public"."quotation_ai_insights"
    ADD CONSTRAINT "quotation_ai_insights_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."quotation_cost_allocations"
    ADD CONSTRAINT "quotation_cost_allocations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."quotation_drafts"
    ADD CONSTRAINT "quotation_drafts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."quotation_items"
    ADD CONSTRAINT "quotation_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."quotation_pricing_history"
    ADD CONSTRAINT "quotation_pricing_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."quotation_service_inquiries"
    ADD CONSTRAINT "quotation_service_inquiries_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."quotations"
    ADD CONSTRAINT "quotations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."quotations"
    ADD CONSTRAINT "quotations_quotation_number_key" UNIQUE ("quotation_number");



ALTER TABLE ONLY "public"."rfq_items"
    ADD CONSTRAINT "rfq_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."rfq_product_selections"
    ADD CONSTRAINT "rfq_product_selections_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."rfq_quotation_items"
    ADD CONSTRAINT "rfq_quotation_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."rfq_quotations"
    ADD CONSTRAINT "rfq_quotations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."rfq_suppliers"
    ADD CONSTRAINT "rfq_suppliers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."rfq_suppliers"
    ADD CONSTRAINT "rfq_suppliers_rfq_id_supplier_id_key" UNIQUE ("rfq_id", "supplier_id");



ALTER TABLE ONLY "public"."rfqs"
    ADD CONSTRAINT "rfqs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."rfqs"
    ADD CONSTRAINT "rfqs_rfq_number_key" UNIQUE ("rfq_number");



ALTER TABLE ONLY "public"."service_inquiry_records"
    ADD CONSTRAINT "service_inquiry_records_inquiry_number_key" UNIQUE ("inquiry_number");



ALTER TABLE ONLY "public"."service_inquiry_records"
    ADD CONSTRAINT "service_inquiry_records_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."shipping_lines"
    ADD CONSTRAINT "shipping_lines_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."shipping_lines"
    ADD CONSTRAINT "shipping_lines_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."shipping_methods"
    ADD CONSTRAINT "shipping_methods_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."shipping_methods"
    ADD CONSTRAINT "shipping_methods_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."supplier_bank_accounts"
    ADD CONSTRAINT "supplier_bank_accounts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."supplier_contacts"
    ADD CONSTRAINT "supplier_contacts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."suppliers"
    ADD CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."suppliers"
    ADD CONSTRAINT "suppliers_supplier_number_key" UNIQUE ("supplier_number");



ALTER TABLE ONLY "public"."system_settings"
    ADD CONSTRAINT "system_settings_key_key" UNIQUE ("key");



ALTER TABLE ONLY "public"."system_settings"
    ADD CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."templates"
    ADD CONSTRAINT "templates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."trade_types"
    ADD CONSTRAINT "trade_types_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."trade_types"
    ADD CONSTRAINT "trade_types_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."units_of_measurement"
    ADD CONSTRAINT "units_of_measurement_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."units_of_measurement"
    ADD CONSTRAINT "units_of_measurement_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_settings"
    ADD CONSTRAINT "user_settings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_settings"
    ADD CONSTRAINT "user_settings_user_id_key" UNIQUE ("user_id");



CREATE INDEX "idx_agent_executions_agent_id" ON "public"."agent_executions" USING "btree" ("agent_id");



CREATE INDEX "idx_agent_executions_context" ON "public"."agent_executions" USING "btree" ("execution_context");



CREATE INDEX "idx_agent_executions_executed_at" ON "public"."agent_executions" USING "btree" ("executed_at" DESC);



CREATE INDEX "idx_agent_executions_executed_by" ON "public"."agent_executions" USING "btree" ("executed_by");



CREATE INDEX "idx_agent_executions_input" ON "public"."agent_executions" USING "gin" ("input_data");



CREATE INDEX "idx_agent_executions_result" ON "public"."agent_executions" USING "gin" ("parsed_result");



CREATE INDEX "idx_agent_executions_status" ON "public"."agent_executions" USING "btree" ("status");



CREATE INDEX "idx_agent_prompts_active" ON "public"."agent_prompts" USING "btree" ("agent_id", "is_active");



CREATE INDEX "idx_agent_prompts_agent_id" ON "public"."agent_prompts" USING "btree" ("agent_id");



CREATE INDEX "idx_agent_prompts_variables" ON "public"."agent_prompts" USING "gin" ("prompt_variables");



CREATE INDEX "idx_agent_prompts_version" ON "public"."agent_prompts" USING "btree" ("agent_id", "version");



CREATE INDEX "idx_agent_use_cases_active" ON "public"."agent_use_cases" USING "btree" ("is_active");



CREATE INDEX "idx_agent_use_cases_agent_id" ON "public"."agent_use_cases" USING "btree" ("agent_id");



CREATE INDEX "idx_agent_use_cases_name" ON "public"."agent_use_cases" USING "btree" ("use_case_name");



CREATE INDEX "idx_ai_agents_category" ON "public"."ai_agents" USING "btree" ("category");



CREATE INDEX "idx_ai_agents_created_by" ON "public"."ai_agents" USING "btree" ("created_by");



CREATE INDEX "idx_ai_agents_status" ON "public"."ai_agents" USING "btree" ("status");



CREATE INDEX "idx_ai_agents_usage_count" ON "public"."ai_agents" USING "btree" ("usage_count" DESC);



CREATE INDEX "idx_audit_logs_action" ON "public"."audit_logs" USING "btree" ("action");



CREATE INDEX "idx_audit_logs_created_at" ON "public"."audit_logs" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_audit_logs_record_id" ON "public"."audit_logs" USING "btree" ("record_id");



CREATE INDEX "idx_audit_logs_table_name" ON "public"."audit_logs" USING "btree" ("table_name");



CREATE INDEX "idx_audit_logs_user_id" ON "public"."audit_logs" USING "btree" ("user_id");



CREATE INDEX "idx_customer_contacts_customer_id" ON "public"."customer_contacts" USING "btree" ("customer_id");



CREATE INDEX "idx_customer_contacts_email" ON "public"."customer_contacts" USING "btree" ("email");



CREATE INDEX "idx_customer_contacts_is_primary" ON "public"."customer_contacts" USING "btree" ("customer_id", "is_primary");



CREATE INDEX "idx_customers_country" ON "public"."customers" USING "btree" ("country");



CREATE INDEX "idx_customers_created_at" ON "public"."customers" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_customers_industry" ON "public"."customers" USING "btree" ("industry");



CREATE INDEX "idx_customers_owner_id" ON "public"."customers" USING "btree" ("owner_id");



CREATE INDEX "idx_customers_rating" ON "public"."customers" USING "btree" ("rating");



CREATE INDEX "idx_customers_type" ON "public"."customers" USING "btree" ("type");



CREATE INDEX "idx_customs_brokers_ports" ON "public"."customs_brokers" USING "gin" ("service_ports");



CREATE INDEX "idx_customs_brokers_preferred" ON "public"."customs_brokers" USING "btree" ("is_preferred") WHERE ("is_preferred" = true);



CREATE INDEX "idx_customs_brokers_rating" ON "public"."customs_brokers" USING "btree" ("rating" DESC);



CREATE INDEX "idx_customs_brokers_status" ON "public"."customs_brokers" USING "btree" ("status");



CREATE INDEX "idx_document_processing_jobs_agent_name" ON "public"."document_processing_jobs" USING "btree" ("agent_name");



CREATE INDEX "idx_document_processing_jobs_config" ON "public"."document_processing_jobs" USING "gin" ("processing_config");



CREATE INDEX "idx_document_processing_jobs_project_id" ON "public"."document_processing_jobs" USING "btree" ("project_id");



CREATE INDEX "idx_document_processing_jobs_started_at" ON "public"."document_processing_jobs" USING "btree" ("started_at" DESC);



CREATE INDEX "idx_document_processing_jobs_started_by" ON "public"."document_processing_jobs" USING "btree" ("started_by");



CREATE INDEX "idx_document_processing_jobs_status" ON "public"."document_processing_jobs" USING "btree" ("status");



CREATE INDEX "idx_extracted_records_job_id" ON "public"."extracted_records" USING "btree" ("job_id");



CREATE INDEX "idx_extracted_records_mapped_data" ON "public"."extracted_records" USING "gin" ("mapped_data");



CREATE INDEX "idx_extracted_records_processing_status" ON "public"."extracted_records" USING "btree" ("processing_status");



CREATE INDEX "idx_extracted_records_raw_data" ON "public"."extracted_records" USING "gin" ("raw_data");



CREATE INDEX "idx_extracted_records_record_type" ON "public"."extracted_records" USING "btree" ("record_type");



CREATE INDEX "idx_extracted_records_source_file_id" ON "public"."extracted_records" USING "btree" ("source_file_id");



CREATE INDEX "idx_extracted_records_user_reviewed" ON "public"."extracted_records" USING "btree" ("user_reviewed");



CREATE INDEX "idx_extracted_records_validation_status" ON "public"."extracted_records" USING "btree" ("validation_status");



CREATE INDEX "idx_files_analysis_metadata" ON "public"."files" USING "gin" ("analysis_metadata");



CREATE INDEX "idx_files_created_at" ON "public"."files" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_files_document_type" ON "public"."files" USING "btree" ("document_type");



CREATE INDEX "idx_files_scope_ref_id" ON "public"."files" USING "btree" ("scope", "ref_id");



CREATE INDEX "idx_files_uploaded_by" ON "public"."files" USING "btree" ("uploaded_by");



CREATE INDEX "idx_freight_forwarders_modes" ON "public"."freight_forwarders" USING "gin" ("transport_modes");



CREATE INDEX "idx_freight_forwarders_preferred" ON "public"."freight_forwarders" USING "btree" ("is_preferred") WHERE ("is_preferred" = true);



CREATE INDEX "idx_freight_forwarders_rating" ON "public"."freight_forwarders" USING "btree" ("rating" DESC);



CREATE INDEX "idx_freight_forwarders_routes" ON "public"."freight_forwarders" USING "gin" ("service_routes");



CREATE INDEX "idx_freight_forwarders_status" ON "public"."freight_forwarders" USING "btree" ("status");



CREATE INDEX "idx_inspection_agencies_industry" ON "public"."inspection_agencies" USING "gin" ("industry_focus");



CREATE INDEX "idx_inspection_agencies_preferred" ON "public"."inspection_agencies" USING "btree" ("is_preferred") WHERE ("is_preferred" = true);



CREATE INDEX "idx_inspection_agencies_rating" ON "public"."inspection_agencies" USING "btree" ("rating" DESC);



CREATE INDEX "idx_inspection_agencies_status" ON "public"."inspection_agencies" USING "btree" ("status");



CREATE INDEX "idx_inspection_agencies_types" ON "public"."inspection_agencies" USING "gin" ("inspection_types");



CREATE INDEX "idx_insurance_companies_preferred" ON "public"."insurance_companies" USING "btree" ("is_preferred") WHERE ("is_preferred" = true);



CREATE INDEX "idx_insurance_companies_rating" ON "public"."insurance_companies" USING "btree" ("rating" DESC);



CREATE INDEX "idx_insurance_companies_status" ON "public"."insurance_companies" USING "btree" ("status");



CREATE INDEX "idx_insurance_companies_types" ON "public"."insurance_companies" USING "gin" ("insurance_types");



CREATE INDEX "idx_leads_converted" ON "public"."leads" USING "btree" ("converted");



CREATE INDEX "idx_leads_country" ON "public"."leads" USING "btree" ("country");



CREATE INDEX "idx_leads_created_at" ON "public"."leads" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_leads_industry" ON "public"."leads" USING "btree" ("industry");



CREATE INDEX "idx_leads_owner_id" ON "public"."leads" USING "btree" ("owner_id");



CREATE INDEX "idx_leads_status" ON "public"."leads" USING "btree" ("status");



CREATE INDEX "idx_logistics_providers_preferred" ON "public"."logistics_providers" USING "btree" ("is_preferred") WHERE ("is_preferred" = true);



CREATE INDEX "idx_logistics_providers_rating" ON "public"."logistics_providers" USING "btree" ("rating" DESC);



CREATE INDEX "idx_logistics_providers_service_types" ON "public"."logistics_providers" USING "gin" ("service_types");



CREATE INDEX "idx_logistics_providers_status" ON "public"."logistics_providers" USING "btree" ("status");



CREATE INDEX "idx_order_items_order_id" ON "public"."order_items" USING "btree" ("order_id");



CREATE INDEX "idx_order_items_product_id" ON "public"."order_items" USING "btree" ("product_id");



CREATE INDEX "idx_orders_created_by" ON "public"."orders" USING "btree" ("created_by");



CREATE INDEX "idx_orders_customer_id" ON "public"."orders" USING "btree" ("customer_id");



CREATE INDEX "idx_orders_expected_delivery_date" ON "public"."orders" USING "btree" ("expected_delivery_date");



CREATE INDEX "idx_orders_order_date" ON "public"."orders" USING "btree" ("order_date" DESC);



CREATE INDEX "idx_orders_project_id" ON "public"."orders" USING "btree" ("project_id");



CREATE INDEX "idx_orders_quotation_id" ON "public"."orders" USING "btree" ("quotation_id");



CREATE INDEX "idx_orders_status" ON "public"."orders" USING "btree" ("status");



CREATE INDEX "idx_product_categories_is_active" ON "public"."product_categories" USING "btree" ("is_active");



CREATE INDEX "idx_product_categories_parent_id" ON "public"."product_categories" USING "btree" ("parent_id");



CREATE INDEX "idx_product_categories_sort_order" ON "public"."product_categories" USING "btree" ("sort_order");



CREATE INDEX "idx_products_ai_result" ON "public"."products" USING "gin" ("ai_result");



CREATE INDEX "idx_products_ai_status" ON "public"."products" USING "btree" ("ai_status");



CREATE INDEX "idx_products_category_id" ON "public"."products" USING "btree" ("category_id");



CREATE INDEX "idx_products_created_at" ON "public"."products" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_products_excel_sheets" ON "public"."products" USING "gin" ("excel_sheets");



CREATE INDEX "idx_products_extraction_metadata" ON "public"."products" USING "gin" ("extraction_metadata");



CREATE INDEX "idx_products_hs_code" ON "public"."products" USING "btree" ("hs_code");



CREATE INDEX "idx_products_project_id" ON "public"."products" USING "btree" ("project_id");



CREATE INDEX "idx_products_projects_added_by" ON "public"."products_projects" USING "btree" ("added_by");



CREATE INDEX "idx_products_projects_cost_source" ON "public"."products_projects" USING "btree" ("cost_source");



CREATE INDEX "idx_products_projects_estimated_cost" ON "public"."products_projects" USING "btree" ("estimated_cost") WHERE ("estimated_cost" IS NOT NULL);



CREATE INDEX "idx_products_projects_product_id" ON "public"."products_projects" USING "btree" ("product_id");



CREATE INDEX "idx_products_projects_project_id" ON "public"."products_projects" USING "btree" ("project_id");



CREATE INDEX "idx_products_projects_quotation_item" ON "public"."products_projects" USING "btree" ("selected_quotation_item_id") WHERE ("selected_quotation_item_id" IS NOT NULL);



CREATE INDEX "idx_products_projects_supplier" ON "public"."products_projects" USING "btree" ("selected_supplier_id") WHERE ("selected_supplier_id" IS NOT NULL);



CREATE INDEX "idx_products_sku" ON "public"."products" USING "btree" ("sku");



CREATE INDEX "idx_products_specs" ON "public"."products" USING "gin" ("specs");



CREATE INDEX "idx_products_status" ON "public"."products" USING "btree" ("status");



CREATE INDEX "idx_products_supplier_id" ON "public"."products" USING "btree" ("supplier_id");



CREATE INDEX "idx_projects_created_at" ON "public"."projects" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_projects_created_by" ON "public"."projects" USING "btree" ("created_by");



CREATE INDEX "idx_projects_customer_id" ON "public"."projects" USING "btree" ("customer_id");



CREATE INDEX "idx_projects_estimated_value" ON "public"."projects" USING "btree" ("estimated_value" DESC);



CREATE INDEX "idx_projects_expected_close_date" ON "public"."projects" USING "btree" ("expected_close_date");



CREATE INDEX "idx_projects_owner_id" ON "public"."projects" USING "btree" ("owner_id");



CREATE INDEX "idx_projects_priority" ON "public"."projects" USING "btree" ("priority");



CREATE INDEX "idx_projects_probability" ON "public"."projects" USING "btree" ("probability" DESC);



CREATE INDEX "idx_projects_stage" ON "public"."projects" USING "btree" ("stage");



CREATE INDEX "idx_projects_status" ON "public"."projects" USING "btree" ("status");



CREATE INDEX "idx_projects_type" ON "public"."projects" USING "btree" ("type");



CREATE INDEX "idx_purchase_order_items_product_id" ON "public"."purchase_order_items" USING "btree" ("product_id");



CREATE INDEX "idx_purchase_order_items_purchase_order_id" ON "public"."purchase_order_items" USING "btree" ("purchase_order_id");



CREATE INDEX "idx_purchase_order_items_sort_order" ON "public"."purchase_order_items" USING "btree" ("purchase_order_id", "sort_order");



CREATE INDEX "idx_purchase_orders_created_by" ON "public"."purchase_orders" USING "btree" ("created_by");



CREATE INDEX "idx_purchase_orders_expected_delivery_date" ON "public"."purchase_orders" USING "btree" ("expected_delivery_date");



CREATE INDEX "idx_purchase_orders_order_date" ON "public"."purchase_orders" USING "btree" ("order_date" DESC);



CREATE INDEX "idx_purchase_orders_po_number" ON "public"."purchase_orders" USING "btree" ("po_number");



CREATE INDEX "idx_purchase_orders_project_id" ON "public"."purchase_orders" USING "btree" ("project_id");



CREATE INDEX "idx_purchase_orders_status" ON "public"."purchase_orders" USING "btree" ("status");



CREATE INDEX "idx_purchase_orders_supplier_id" ON "public"."purchase_orders" USING "btree" ("supplier_id");



CREATE INDEX "idx_quotation_ai_insights_quotation_id" ON "public"."quotation_ai_insights" USING "btree" ("quotation_id");



CREATE INDEX "idx_quotation_cost_allocations_draft_id" ON "public"."quotation_cost_allocations" USING "btree" ("quotation_draft_id");



CREATE INDEX "idx_quotation_cost_allocations_item_id" ON "public"."quotation_cost_allocations" USING "btree" ("quotation_item_id");



CREATE INDEX "idx_quotation_cost_allocations_quotation_id" ON "public"."quotation_cost_allocations" USING "btree" ("quotation_id");



CREATE INDEX "idx_quotation_drafts_created_by" ON "public"."quotation_drafts" USING "btree" ("created_by");



CREATE INDEX "idx_quotation_drafts_customer_id" ON "public"."quotation_drafts" USING "btree" ("customer_id");



CREATE INDEX "idx_quotation_drafts_last_accessed" ON "public"."quotation_drafts" USING "btree" ("last_accessed_at" DESC);



CREATE INDEX "idx_quotation_drafts_project_id" ON "public"."quotation_drafts" USING "btree" ("project_id");



CREATE INDEX "idx_quotation_drafts_status" ON "public"."quotation_drafts" USING "btree" ("status");



CREATE INDEX "idx_quotation_items_ai_recommended" ON "public"."quotation_items" USING "btree" ("ai_recommended") WHERE ("ai_recommended" = true);



CREATE INDEX "idx_quotation_items_price_strategy" ON "public"."quotation_items" USING "btree" ("price_strategy");



CREATE INDEX "idx_quotation_items_product_id" ON "public"."quotation_items" USING "btree" ("product_id");



CREATE INDEX "idx_quotation_items_quotation_id" ON "public"."quotation_items" USING "btree" ("quotation_id");



CREATE INDEX "idx_quotation_items_sort_order" ON "public"."quotation_items" USING "btree" ("quotation_id", "sort_order");



CREATE INDEX "idx_quotation_pricing_history_customer_id" ON "public"."quotation_pricing_history" USING "btree" ("customer_id");



CREATE INDEX "idx_quotation_pricing_history_product_id" ON "public"."quotation_pricing_history" USING "btree" ("product_id");



CREATE INDEX "idx_quotation_pricing_history_quotation_id" ON "public"."quotation_pricing_history" USING "btree" ("quotation_id");



CREATE INDEX "idx_quotation_pricing_history_quoted_at" ON "public"."quotation_pricing_history" USING "btree" ("quoted_at" DESC);



CREATE INDEX "idx_quotation_pricing_history_was_accepted" ON "public"."quotation_pricing_history" USING "btree" ("was_accepted");



CREATE INDEX "idx_quotation_service_inquiries_draft_id" ON "public"."quotation_service_inquiries" USING "btree" ("quotation_draft_id");



CREATE INDEX "idx_quotation_service_inquiries_provider" ON "public"."quotation_service_inquiries" USING "btree" ("provider_id");



CREATE INDEX "idx_quotation_service_inquiries_status" ON "public"."quotation_service_inquiries" USING "btree" ("status");



CREATE INDEX "idx_quotation_service_inquiries_type" ON "public"."quotation_service_inquiries" USING "btree" ("service_type");



CREATE INDEX "idx_quotations_customer_id" ON "public"."quotations" USING "btree" ("customer_id");



CREATE INDEX "idx_quotations_expired_at" ON "public"."quotations" USING "btree" ("expired_at");



CREATE INDEX "idx_quotations_prepared_by" ON "public"."quotations" USING "btree" ("prepared_by");



CREATE INDEX "idx_quotations_project_id" ON "public"."quotations" USING "btree" ("project_id");



CREATE INDEX "idx_quotations_sent_at" ON "public"."quotations" USING "btree" ("sent_at" DESC);



CREATE INDEX "idx_quotations_status" ON "public"."quotations" USING "btree" ("status");



CREATE INDEX "idx_quotations_version" ON "public"."quotations" USING "btree" ("quotation_number", "version");



CREATE INDEX "idx_rfq_items_product_id" ON "public"."rfq_items" USING "btree" ("product_id");



CREATE INDEX "idx_rfq_items_rfq_id" ON "public"."rfq_items" USING "btree" ("rfq_id");



CREATE INDEX "idx_rfq_items_sort_order" ON "public"."rfq_items" USING "btree" ("rfq_id", "sort_order");



CREATE INDEX "idx_rfq_product_selections_product" ON "public"."rfq_product_selections" USING "btree" ("product_id");



CREATE INDEX "idx_rfq_product_selections_rfq" ON "public"."rfq_product_selections" USING "btree" ("rfq_id");



CREATE INDEX "idx_rfq_product_selections_rfq_item" ON "public"."rfq_product_selections" USING "btree" ("rfq_item_id");



CREATE INDEX "idx_rfq_product_selections_supplier" ON "public"."rfq_product_selections" USING "btree" ("selected_supplier_id");



CREATE INDEX "idx_rfq_quotation_items_product_id" ON "public"."rfq_quotation_items" USING "btree" ("product_id");



CREATE INDEX "idx_rfq_quotation_items_quotation_id" ON "public"."rfq_quotation_items" USING "btree" ("quotation_id");



CREATE INDEX "idx_rfq_quotation_items_selected" ON "public"."rfq_quotation_items" USING "btree" ("is_selected") WHERE ("is_selected" = true);



CREATE INDEX "idx_rfq_quotations_quoted_at" ON "public"."rfq_quotations" USING "btree" ("quoted_at" DESC);



CREATE INDEX "idx_rfq_quotations_rfq_id" ON "public"."rfq_quotations" USING "btree" ("rfq_id");



CREATE INDEX "idx_rfq_quotations_status" ON "public"."rfq_quotations" USING "btree" ("status");



CREATE INDEX "idx_rfq_quotations_supplier_id" ON "public"."rfq_quotations" USING "btree" ("supplier_id");



CREATE UNIQUE INDEX "idx_rfq_selections_unique" ON "public"."rfq_product_selections" USING "btree" ("rfq_id", COALESCE("rfq_item_id", "product_id"));



CREATE INDEX "idx_rfq_suppliers_reply_status" ON "public"."rfq_suppliers" USING "btree" ("reply_status");



CREATE INDEX "idx_rfq_suppliers_rfq_id" ON "public"."rfq_suppliers" USING "btree" ("rfq_id");



CREATE INDEX "idx_rfq_suppliers_send_status" ON "public"."rfq_suppliers" USING "btree" ("send_status");



CREATE INDEX "idx_rfq_suppliers_sent_at" ON "public"."rfq_suppliers" USING "btree" ("sent_at" DESC);



CREATE INDEX "idx_rfq_suppliers_supplier_id" ON "public"."rfq_suppliers" USING "btree" ("supplier_id");



CREATE INDEX "idx_rfqs_created_at" ON "public"."rfqs" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_rfqs_customer_id" ON "public"."rfqs" USING "btree" ("customer_id");



CREATE INDEX "idx_rfqs_project_id" ON "public"."rfqs" USING "btree" ("project_id");



CREATE INDEX "idx_rfqs_rfq_number" ON "public"."rfqs" USING "btree" ("rfq_number");



CREATE INDEX "idx_rfqs_status" ON "public"."rfqs" USING "btree" ("status");



CREATE INDEX "idx_service_inquiry_category" ON "public"."service_inquiry_records" USING "btree" ("service_category");



CREATE INDEX "idx_service_inquiry_cost_budget" ON "public"."service_inquiry_records" USING "btree" ("cost_budget_id");



CREATE INDEX "idx_service_inquiry_cost_item" ON "public"."service_inquiry_records" USING "btree" ("cost_item_id");



CREATE INDEX "idx_service_inquiry_number" ON "public"."service_inquiry_records" USING "btree" ("inquiry_number");



CREATE INDEX "idx_service_inquiry_project" ON "public"."service_inquiry_records" USING "btree" ("project_id");



CREATE INDEX "idx_service_inquiry_provider" ON "public"."service_inquiry_records" USING "btree" ("provider_type", "provider_id");



CREATE INDEX "idx_service_inquiry_sent_at" ON "public"."service_inquiry_records" USING "btree" ("sent_at" DESC);



CREATE INDEX "idx_service_inquiry_status" ON "public"."service_inquiry_records" USING "btree" ("status");



CREATE INDEX "idx_supplier_bank_accounts_is_primary" ON "public"."supplier_bank_accounts" USING "btree" ("supplier_id", "is_primary") WHERE ("is_primary" = true);



CREATE INDEX "idx_supplier_bank_accounts_supplier_id" ON "public"."supplier_bank_accounts" USING "btree" ("supplier_id");



CREATE INDEX "idx_supplier_contacts_email" ON "public"."supplier_contacts" USING "btree" ("email");



CREATE INDEX "idx_supplier_contacts_is_primary" ON "public"."supplier_contacts" USING "btree" ("supplier_id", "is_primary");



CREATE INDEX "idx_supplier_contacts_supplier_id" ON "public"."supplier_contacts" USING "btree" ("supplier_id");



CREATE INDEX "idx_suppliers_country" ON "public"."suppliers" USING "btree" ("country");



CREATE INDEX "idx_suppliers_created_at" ON "public"."suppliers" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_suppliers_industry" ON "public"."suppliers" USING "btree" ("industry");



CREATE INDEX "idx_suppliers_is_active" ON "public"."suppliers" USING "btree" ("is_active");



CREATE INDEX "idx_suppliers_rating" ON "public"."suppliers" USING "btree" ("rating");



CREATE INDEX "idx_suppliers_type" ON "public"."suppliers" USING "btree" ("type");



CREATE INDEX "idx_system_settings_category" ON "public"."system_settings" USING "btree" ("category");



CREATE INDEX "idx_system_settings_key" ON "public"."system_settings" USING "btree" ("key");



CREATE OR REPLACE TRIGGER "trigger_sync_cost_from_rfq_selection" AFTER INSERT OR UPDATE ON "public"."rfq_product_selections" FOR EACH ROW EXECUTE FUNCTION "public"."sync_cost_from_rfq_selection"();



CREATE OR REPLACE TRIGGER "trigger_update_quotation_ai_insights_updated_at" BEFORE UPDATE ON "public"."quotation_ai_insights" FOR EACH ROW EXECUTE FUNCTION "public"."update_quotation_ai_insights_updated_at"();



CREATE OR REPLACE TRIGGER "trigger_update_quotation_drafts_timestamp" BEFORE UPDATE ON "public"."quotation_drafts" FOR EACH ROW EXECUTE FUNCTION "public"."update_quotation_draft_timestamp"();



CREATE OR REPLACE TRIGGER "trigger_update_rfq_quotations_updated_at" BEFORE UPDATE ON "public"."rfq_quotations" FOR EACH ROW EXECUTE FUNCTION "public"."update_rfq_quotations_updated_at"();



CREATE OR REPLACE TRIGGER "trigger_update_rfq_suppliers_updated_at" BEFORE UPDATE ON "public"."rfq_suppliers" FOR EACH ROW EXECUTE FUNCTION "public"."update_rfq_suppliers_updated_at"();



CREATE OR REPLACE TRIGGER "trigger_update_rfqs_updated_at" BEFORE UPDATE ON "public"."rfqs" FOR EACH ROW EXECUTE FUNCTION "public"."update_rfqs_updated_at"();



CREATE OR REPLACE TRIGGER "trigger_update_service_inquiries_timestamp" BEFORE UPDATE ON "public"."quotation_service_inquiries" FOR EACH ROW EXECUTE FUNCTION "public"."update_quotation_draft_timestamp"();



CREATE OR REPLACE TRIGGER "update_customs_brokers_updated_at" BEFORE UPDATE ON "public"."customs_brokers" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_freight_forwarders_updated_at" BEFORE UPDATE ON "public"."freight_forwarders" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_inspection_agencies_updated_at" BEFORE UPDATE ON "public"."inspection_agencies" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_insurance_companies_updated_at" BEFORE UPDATE ON "public"."insurance_companies" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_logistics_providers_updated_at" BEFORE UPDATE ON "public"."logistics_providers" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_projects_updated_at" BEFORE UPDATE ON "public"."projects" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "update_service_inquiry_records_updated_at" BEFORE UPDATE ON "public"."service_inquiry_records" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



ALTER TABLE ONLY "public"."agent_executions"
    ADD CONSTRAINT "agent_executions_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "public"."ai_agents"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."agent_executions"
    ADD CONSTRAINT "agent_executions_executed_by_fkey" FOREIGN KEY ("executed_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."agent_executions"
    ADD CONSTRAINT "agent_executions_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "public"."agent_prompts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."agent_prompts"
    ADD CONSTRAINT "agent_prompts_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "public"."ai_agents"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."agent_use_cases"
    ADD CONSTRAINT "agent_use_cases_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "public"."ai_agents"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."ai_agents"
    ADD CONSTRAINT "ai_agents_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."audit_logs"
    ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."customer_contacts"
    ADD CONSTRAINT "customer_contacts_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."customers"
    ADD CONSTRAINT "customers_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."customers"
    ADD CONSTRAINT "customers_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."document_processing_jobs"
    ADD CONSTRAINT "document_processing_jobs_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."document_processing_jobs"
    ADD CONSTRAINT "document_processing_jobs_started_by_fkey" FOREIGN KEY ("started_by") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."extracted_records"
    ADD CONSTRAINT "extracted_records_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "public"."document_processing_jobs"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."extracted_records"
    ADD CONSTRAINT "extracted_records_source_file_id_fkey" FOREIGN KEY ("source_file_id") REFERENCES "public"."files"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."files"
    ADD CONSTRAINT "files_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."leads"
    ADD CONSTRAINT "leads_converted_to_customer_id_fkey" FOREIGN KEY ("converted_to_customer_id") REFERENCES "public"."customers"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."leads"
    ADD CONSTRAINT "leads_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "public"."quotations"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."product_categories"
    ADD CONSTRAINT "product_categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "public"."product_categories"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."product_categories"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."products_projects"
    ADD CONSTRAINT "products_projects_added_by_fkey" FOREIGN KEY ("added_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."products_projects"
    ADD CONSTRAINT "products_projects_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."products_projects"
    ADD CONSTRAINT "products_projects_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."products_projects"
    ADD CONSTRAINT "products_projects_selected_quotation_item_id_fkey" FOREIGN KEY ("selected_quotation_item_id") REFERENCES "public"."rfq_quotation_items"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."products_projects"
    ADD CONSTRAINT "products_projects_selected_supplier_id_fkey" FOREIGN KEY ("selected_supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."purchase_order_items"
    ADD CONSTRAINT "purchase_order_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."purchase_order_items"
    ADD CONSTRAINT "purchase_order_items_purchase_order_id_fkey" FOREIGN KEY ("purchase_order_id") REFERENCES "public"."purchase_orders"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."purchase_orders"
    ADD CONSTRAINT "purchase_orders_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."purchase_orders"
    ADD CONSTRAINT "purchase_orders_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."purchase_orders"
    ADD CONSTRAINT "purchase_orders_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."quotation_ai_insights"
    ADD CONSTRAINT "quotation_ai_insights_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "public"."quotations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."quotation_cost_allocations"
    ADD CONSTRAINT "quotation_cost_allocations_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."quotation_cost_allocations"
    ADD CONSTRAINT "quotation_cost_allocations_quotation_draft_id_fkey" FOREIGN KEY ("quotation_draft_id") REFERENCES "public"."quotation_drafts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."quotation_cost_allocations"
    ADD CONSTRAINT "quotation_cost_allocations_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "public"."quotations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."quotation_cost_allocations"
    ADD CONSTRAINT "quotation_cost_allocations_quotation_item_id_fkey" FOREIGN KEY ("quotation_item_id") REFERENCES "public"."quotation_items"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."quotation_drafts"
    ADD CONSTRAINT "quotation_drafts_converted_to_quotation_id_fkey" FOREIGN KEY ("converted_to_quotation_id") REFERENCES "public"."quotations"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."quotation_drafts"
    ADD CONSTRAINT "quotation_drafts_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."quotation_drafts"
    ADD CONSTRAINT "quotation_drafts_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."quotation_drafts"
    ADD CONSTRAINT "quotation_drafts_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."quotation_items"
    ADD CONSTRAINT "quotation_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."quotation_items"
    ADD CONSTRAINT "quotation_items_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "public"."quotations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."quotation_pricing_history"
    ADD CONSTRAINT "quotation_pricing_history_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."quotation_pricing_history"
    ADD CONSTRAINT "quotation_pricing_history_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."quotation_pricing_history"
    ADD CONSTRAINT "quotation_pricing_history_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "public"."quotations"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."quotation_service_inquiries"
    ADD CONSTRAINT "quotation_service_inquiries_quotation_draft_id_fkey" FOREIGN KEY ("quotation_draft_id") REFERENCES "public"."quotation_drafts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."quotations"
    ADD CONSTRAINT "quotations_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."quotations"
    ADD CONSTRAINT "quotations_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."quotations"
    ADD CONSTRAINT "quotations_prepared_by_fkey" FOREIGN KEY ("prepared_by") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."quotations"
    ADD CONSTRAINT "quotations_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."rfq_items"
    ADD CONSTRAINT "rfq_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."rfq_items"
    ADD CONSTRAINT "rfq_items_rfq_id_fkey" FOREIGN KEY ("rfq_id") REFERENCES "public"."rfqs"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rfq_product_selections"
    ADD CONSTRAINT "rfq_product_selections_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rfq_product_selections"
    ADD CONSTRAINT "rfq_product_selections_rfq_id_fkey" FOREIGN KEY ("rfq_id") REFERENCES "public"."rfqs"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rfq_product_selections"
    ADD CONSTRAINT "rfq_product_selections_rfq_item_id_fkey" FOREIGN KEY ("rfq_item_id") REFERENCES "public"."rfq_items"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rfq_product_selections"
    ADD CONSTRAINT "rfq_product_selections_selected_by_fkey" FOREIGN KEY ("selected_by") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."rfq_product_selections"
    ADD CONSTRAINT "rfq_product_selections_selected_quotation_id_fkey" FOREIGN KEY ("selected_quotation_id") REFERENCES "public"."rfq_quotations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rfq_product_selections"
    ADD CONSTRAINT "rfq_product_selections_selected_quotation_item_id_fkey" FOREIGN KEY ("selected_quotation_item_id") REFERENCES "public"."rfq_quotation_items"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rfq_product_selections"
    ADD CONSTRAINT "rfq_product_selections_selected_supplier_id_fkey" FOREIGN KEY ("selected_supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rfq_quotation_items"
    ADD CONSTRAINT "rfq_quotation_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."rfq_quotation_items"
    ADD CONSTRAINT "rfq_quotation_items_rfq_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "public"."rfq_quotations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rfq_quotations"
    ADD CONSTRAINT "rfq_quotations_rfq_id_fkey" FOREIGN KEY ("rfq_id") REFERENCES "public"."rfqs"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rfq_quotations"
    ADD CONSTRAINT "rfq_quotations_rfq_new_id_fkey" FOREIGN KEY ("rfq_id") REFERENCES "public"."rfqs"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rfq_quotations"
    ADD CONSTRAINT "rfq_quotations_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."rfq_suppliers"
    ADD CONSTRAINT "rfq_suppliers_rfq_id_fkey" FOREIGN KEY ("rfq_id") REFERENCES "public"."rfqs"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rfq_suppliers"
    ADD CONSTRAINT "rfq_suppliers_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."rfqs"
    ADD CONSTRAINT "rfqs_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."rfqs"
    ADD CONSTRAINT "rfqs_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."rfqs"
    ADD CONSTRAINT "rfqs_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."supplier_bank_accounts"
    ADD CONSTRAINT "supplier_bank_accounts_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."supplier_contacts"
    ADD CONSTRAINT "supplier_contacts_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_settings"
    ADD CONSTRAINT "user_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



CREATE POLICY "Authenticated users can delete RFQ items" ON "public"."rfq_items" FOR DELETE USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can delete RFQs" ON "public"."rfqs" FOR DELETE USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can delete customers" ON "public"."customers" FOR DELETE USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can delete system settings" ON "public"."system_settings" FOR DELETE USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can insert RFQ items" ON "public"."rfq_items" FOR INSERT WITH CHECK (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can insert RFQs" ON "public"."rfqs" FOR INSERT WITH CHECK ((("auth"."role"() = 'authenticated'::"text") AND ("auth"."uid"() = "created_by")));



CREATE POLICY "Authenticated users can insert customers" ON "public"."customers" FOR INSERT WITH CHECK (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can insert files" ON "public"."files" FOR INSERT WITH CHECK ((("auth"."role"() = 'authenticated'::"text") AND ("uploaded_by" = "auth"."uid"())));



COMMENT ON POLICY "Authenticated users can insert files" ON "public"."files" IS '认证用户可以插入文件';



CREATE POLICY "Authenticated users can insert purchase order items" ON "public"."purchase_order_items" FOR INSERT WITH CHECK ((("auth"."role"() = 'authenticated'::"text") AND ("purchase_order_id" IN ( SELECT "purchase_orders"."id"
   FROM "public"."purchase_orders"
  WHERE ("purchase_orders"."created_by" = "auth"."uid"())))));



CREATE POLICY "Authenticated users can insert purchase orders" ON "public"."purchase_orders" FOR INSERT WITH CHECK ((("auth"."role"() = 'authenticated'::"text") AND ("created_by" = "auth"."uid"())));



CREATE POLICY "Authenticated users can insert system settings" ON "public"."system_settings" FOR INSERT WITH CHECK (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage agent_executions" ON "public"."agent_executions" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage agent_prompts" ON "public"."agent_prompts" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage ai_agents" ON "public"."ai_agents" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage customer contacts" ON "public"."customer_contacts" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage document processing jobs" ON "public"."document_processing_jobs" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage extracted records" ON "public"."extracted_records" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage incoterms" ON "public"."incoterms" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage leads" ON "public"."leads" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage payment terms" ON "public"."payment_terms" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage product categories" ON "public"."product_categories" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage products" ON "public"."products" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage products_projects" ON "public"."products_projects" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage projects" ON "public"."projects" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage rfq suppliers" ON "public"."rfq_suppliers" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage shipping methods" ON "public"."shipping_methods" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage supplier bank accounts" ON "public"."supplier_bank_accounts" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage supplier contacts" ON "public"."supplier_contacts" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can manage suppliers" ON "public"."suppliers" USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can update RFQ items" ON "public"."rfq_items" FOR UPDATE USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can update RFQs" ON "public"."rfqs" FOR UPDATE USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can update customers" ON "public"."customers" FOR UPDATE USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can update system settings" ON "public"."system_settings" FOR UPDATE USING (("auth"."role"() = 'authenticated'::"text")) WITH CHECK (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can view RFQ items" ON "public"."rfq_items" FOR SELECT USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can view RFQs" ON "public"."rfqs" FOR SELECT USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can view customers" ON "public"."customers" FOR SELECT USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can view purchase order items" ON "public"."purchase_order_items" FOR SELECT USING ((("auth"."role"() = 'authenticated'::"text") AND ("purchase_order_id" IN ( SELECT "purchase_orders"."id"
   FROM "public"."purchase_orders"
  WHERE ("auth"."role"() = 'authenticated'::"text")))));



CREATE POLICY "Authenticated users can view purchase orders" ON "public"."purchase_orders" FOR SELECT USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can view rfq suppliers" ON "public"."rfq_suppliers" FOR SELECT USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Authenticated users can view system settings" ON "public"."system_settings" FOR SELECT USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Users can delete own settings" ON "public"."user_settings" FOR DELETE USING (("auth"."uid"() = "user_id"));



COMMENT ON POLICY "Users can delete own settings" ON "public"."user_settings" IS '允许用户删除自己的设置记录';



CREATE POLICY "Users can delete purchase order items" ON "public"."purchase_order_items" FOR DELETE USING ((("auth"."role"() = 'authenticated'::"text") AND ("purchase_order_id" IN ( SELECT "purchase_orders"."id"
   FROM "public"."purchase_orders"
  WHERE ("purchase_orders"."created_by" = "auth"."uid"())))));



CREATE POLICY "Users can delete their own files" ON "public"."files" FOR DELETE USING ((("auth"."role"() = 'authenticated'::"text") AND ("uploaded_by" = "auth"."uid"())));



COMMENT ON POLICY "Users can delete their own files" ON "public"."files" IS '用户可以删除自己上传的文件';



CREATE POLICY "Users can delete their own purchase orders" ON "public"."purchase_orders" FOR DELETE USING ((("auth"."role"() = 'authenticated'::"text") AND ("created_by" = "auth"."uid"())));



CREATE POLICY "Users can insert own settings" ON "public"."user_settings" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



COMMENT ON POLICY "Users can insert own settings" ON "public"."user_settings" IS '允许用户创建自己的设置记录';



CREATE POLICY "Users can manage quotations" ON "public"."rfq_quotations" USING ((EXISTS ( SELECT 1
   FROM "public"."rfqs"
  WHERE ("rfqs"."id" = "rfq_quotations"."rfq_id"))));



CREATE POLICY "Users can update own settings" ON "public"."user_settings" FOR UPDATE USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));



COMMENT ON POLICY "Users can update own settings" ON "public"."user_settings" IS '允许用户更新自己的设置记录';



CREATE POLICY "Users can update purchase order items" ON "public"."purchase_order_items" FOR UPDATE USING ((("auth"."role"() = 'authenticated'::"text") AND ("purchase_order_id" IN ( SELECT "purchase_orders"."id"
   FROM "public"."purchase_orders"
  WHERE ("purchase_orders"."created_by" = "auth"."uid"()))))) WITH CHECK ((("auth"."role"() = 'authenticated'::"text") AND ("purchase_order_id" IN ( SELECT "purchase_orders"."id"
   FROM "public"."purchase_orders"
  WHERE ("purchase_orders"."created_by" = "auth"."uid"())))));



CREATE POLICY "Users can update their own files" ON "public"."files" FOR UPDATE USING ((("auth"."role"() = 'authenticated'::"text") AND ("uploaded_by" = "auth"."uid"()))) WITH CHECK ((("auth"."role"() = 'authenticated'::"text") AND ("uploaded_by" = "auth"."uid"())));



COMMENT ON POLICY "Users can update their own files" ON "public"."files" IS '用户可以更新自己上传的文件';



CREATE POLICY "Users can update their own purchase orders" ON "public"."purchase_orders" FOR UPDATE USING ((("auth"."role"() = 'authenticated'::"text") AND ("created_by" = "auth"."uid"()))) WITH CHECK ((("auth"."role"() = 'authenticated'::"text") AND ("created_by" = "auth"."uid"())));



CREATE POLICY "Users can view files they have access to" ON "public"."files" FOR SELECT USING ((("auth"."role"() = 'authenticated'::"text") AND (("uploaded_by" = "auth"."uid"()) OR (("scope" = 'project'::"text") AND ("ref_id" IN ( SELECT "p"."id"
   FROM "public"."projects" "p"
  WHERE ("p"."id" = "files"."ref_id")))) OR (("scope" = 'customer'::"text") AND ("ref_id" IN ( SELECT "c"."id"
   FROM "public"."customers" "c"
  WHERE ("c"."id" = "files"."ref_id")))) OR (("scope" = 'supplier'::"text") AND ("ref_id" IN ( SELECT "s"."id"
   FROM "public"."suppliers" "s"
  WHERE ("s"."id" = "files"."ref_id")))) OR (("scope" = 'product'::"text") AND ("ref_id" IN ( SELECT "pr"."id"
   FROM "public"."products" "pr"
  WHERE ("pr"."id" = "files"."ref_id")))))));



COMMENT ON POLICY "Users can view files they have access to" ON "public"."files" IS '用户可以查看有权限访问的文件';



CREATE POLICY "Users can view own settings" ON "public"."user_settings" FOR SELECT USING (("auth"."uid"() = "user_id"));



COMMENT ON POLICY "Users can view own settings" ON "public"."user_settings" IS '允许用户查看自己的设置记录';



CREATE POLICY "Users can view their organization's quotations" ON "public"."rfq_quotations" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."rfqs"
  WHERE ("rfqs"."id" = "rfq_quotations"."rfq_id"))));



ALTER TABLE "public"."agent_executions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."agent_prompts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."ai_agents" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."customer_contacts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."customers" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."document_processing_jobs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."extracted_records" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."files" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."incoterms" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."leads" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."payment_terms" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."product_categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."products" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."products_projects" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."projects" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."purchase_order_items" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."purchase_orders" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."rfq_items" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."rfq_suppliers" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."rfqs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."shipping_methods" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."supplier_bank_accounts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."supplier_contacts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."suppliers" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."system_settings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_settings" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";





GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";































































































































































GRANT ALL ON FUNCTION "public"."calculate_cost_allocation"("p_quotation_draft_id" "text", "p_allocation_method" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."calculate_cost_allocation"("p_quotation_draft_id" "text", "p_allocation_method" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."calculate_cost_allocation"("p_quotation_draft_id" "text", "p_allocation_method" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."generate_inquiry_number"("service_cat" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."generate_inquiry_number"("service_cat" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."generate_inquiry_number"("service_cat" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_document_url"("file_path" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_document_url"("file_path" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_document_url"("file_path" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_lowest_quotation"("rfq_id_param" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_lowest_quotation"("rfq_id_param" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_lowest_quotation"("rfq_id_param" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_product_acceptance_rate"("p_product_id" "text", "p_customer_id" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_product_acceptance_rate"("p_product_id" "text", "p_customer_id" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_product_acceptance_rate"("p_product_id" "text", "p_customer_id" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_product_avg_price"("p_product_id" "text", "p_days" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_product_avg_price"("p_product_id" "text", "p_days" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_product_avg_price"("p_product_id" "text", "p_days" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_product_price_trend"("p_product_id" "text", "p_days" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_product_price_trend"("p_product_id" "text", "p_days" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_product_price_trend"("p_product_id" "text", "p_days" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_product_projects"("product_uuid" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_product_projects"("product_uuid" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_product_projects"("product_uuid" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_project_products"("project_uuid" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_project_products"("project_uuid" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_project_products"("project_uuid" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_rfq_price_stats"("rfq_id_param" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_rfq_price_stats"("rfq_id_param" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_rfq_price_stats"("rfq_id_param" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_rfq_quotation_stats"("rfq_id_param" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_rfq_quotation_stats"("rfq_id_param" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_rfq_quotation_stats"("rfq_id_param" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_rfq_quotation_summary"("rfq_id_param" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_rfq_quotation_summary"("rfq_id_param" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_rfq_quotation_summary"("rfq_id_param" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."has_quotations"("rfq_id_param" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."has_quotations"("rfq_id_param" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."has_quotations"("rfq_id_param" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."is_product_in_project"("product_uuid" "text", "project_uuid" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."is_product_in_project"("product_uuid" "text", "project_uuid" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_product_in_project"("product_uuid" "text", "project_uuid" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."rfq_has_quotations"("rfq_id_param" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."rfq_has_quotations"("rfq_id_param" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."rfq_has_quotations"("rfq_id_param" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."sync_cost_from_rfq_selection"() TO "anon";
GRANT ALL ON FUNCTION "public"."sync_cost_from_rfq_selection"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."sync_cost_from_rfq_selection"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_quotation_ai_insights_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_quotation_ai_insights_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_quotation_ai_insights_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_quotation_draft_timestamp"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_quotation_draft_timestamp"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_quotation_draft_timestamp"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_rfq_quotations_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_rfq_quotations_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_rfq_quotations_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_rfq_suppliers_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_rfq_suppliers_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_rfq_suppliers_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_rfqs_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_rfqs_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_rfqs_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "service_role";


















GRANT ALL ON TABLE "public"."agent_executions" TO "anon";
GRANT ALL ON TABLE "public"."agent_executions" TO "authenticated";
GRANT ALL ON TABLE "public"."agent_executions" TO "service_role";



GRANT ALL ON TABLE "public"."agent_prompts" TO "anon";
GRANT ALL ON TABLE "public"."agent_prompts" TO "authenticated";
GRANT ALL ON TABLE "public"."agent_prompts" TO "service_role";



GRANT ALL ON TABLE "public"."agent_use_cases" TO "anon";
GRANT ALL ON TABLE "public"."agent_use_cases" TO "authenticated";
GRANT ALL ON TABLE "public"."agent_use_cases" TO "service_role";



GRANT ALL ON TABLE "public"."ai_agents" TO "anon";
GRANT ALL ON TABLE "public"."ai_agents" TO "authenticated";
GRANT ALL ON TABLE "public"."ai_agents" TO "service_role";



GRANT ALL ON TABLE "public"."audit_logs" TO "anon";
GRANT ALL ON TABLE "public"."audit_logs" TO "authenticated";
GRANT ALL ON TABLE "public"."audit_logs" TO "service_role";



GRANT ALL ON TABLE "public"."certifications" TO "anon";
GRANT ALL ON TABLE "public"."certifications" TO "authenticated";
GRANT ALL ON TABLE "public"."certifications" TO "service_role";



GRANT ALL ON TABLE "public"."container_types" TO "anon";
GRANT ALL ON TABLE "public"."container_types" TO "authenticated";
GRANT ALL ON TABLE "public"."container_types" TO "service_role";



GRANT ALL ON TABLE "public"."customer_contacts" TO "anon";
GRANT ALL ON TABLE "public"."customer_contacts" TO "authenticated";
GRANT ALL ON TABLE "public"."customer_contacts" TO "service_role";



GRANT ALL ON TABLE "public"."customers" TO "anon";
GRANT ALL ON TABLE "public"."customers" TO "authenticated";
GRANT ALL ON TABLE "public"."customers" TO "service_role";



GRANT ALL ON TABLE "public"."customs_brokers" TO "anon";
GRANT ALL ON TABLE "public"."customs_brokers" TO "authenticated";
GRANT ALL ON TABLE "public"."customs_brokers" TO "service_role";



GRANT ALL ON TABLE "public"."customs_documents" TO "anon";
GRANT ALL ON TABLE "public"."customs_documents" TO "authenticated";
GRANT ALL ON TABLE "public"."customs_documents" TO "service_role";



GRANT ALL ON TABLE "public"."document_processing_jobs" TO "anon";
GRANT ALL ON TABLE "public"."document_processing_jobs" TO "authenticated";
GRANT ALL ON TABLE "public"."document_processing_jobs" TO "service_role";



GRANT ALL ON TABLE "public"."extracted_records" TO "anon";
GRANT ALL ON TABLE "public"."extracted_records" TO "authenticated";
GRANT ALL ON TABLE "public"."extracted_records" TO "service_role";



GRANT ALL ON TABLE "public"."files" TO "anon";
GRANT ALL ON TABLE "public"."files" TO "authenticated";
GRANT ALL ON TABLE "public"."files" TO "service_role";



GRANT ALL ON TABLE "public"."freight_forwarders" TO "anon";
GRANT ALL ON TABLE "public"."freight_forwarders" TO "authenticated";
GRANT ALL ON TABLE "public"."freight_forwarders" TO "service_role";



GRANT ALL ON TABLE "public"."incoterms" TO "anon";
GRANT ALL ON TABLE "public"."incoterms" TO "authenticated";
GRANT ALL ON TABLE "public"."incoterms" TO "service_role";



GRANT ALL ON TABLE "public"."inspection_agencies" TO "anon";
GRANT ALL ON TABLE "public"."inspection_agencies" TO "authenticated";
GRANT ALL ON TABLE "public"."inspection_agencies" TO "service_role";



GRANT ALL ON TABLE "public"."insurance_companies" TO "anon";
GRANT ALL ON TABLE "public"."insurance_companies" TO "authenticated";
GRANT ALL ON TABLE "public"."insurance_companies" TO "service_role";



GRANT ALL ON TABLE "public"."insurance_types" TO "anon";
GRANT ALL ON TABLE "public"."insurance_types" TO "authenticated";
GRANT ALL ON TABLE "public"."insurance_types" TO "service_role";



GRANT ALL ON TABLE "public"."leads" TO "anon";
GRANT ALL ON TABLE "public"."leads" TO "authenticated";
GRANT ALL ON TABLE "public"."leads" TO "service_role";



GRANT ALL ON TABLE "public"."logistics_providers" TO "anon";
GRANT ALL ON TABLE "public"."logistics_providers" TO "authenticated";
GRANT ALL ON TABLE "public"."logistics_providers" TO "service_role";



GRANT ALL ON TABLE "public"."order_items" TO "anon";
GRANT ALL ON TABLE "public"."order_items" TO "authenticated";
GRANT ALL ON TABLE "public"."order_items" TO "service_role";



GRANT ALL ON TABLE "public"."orders" TO "anon";
GRANT ALL ON TABLE "public"."orders" TO "authenticated";
GRANT ALL ON TABLE "public"."orders" TO "service_role";



GRANT ALL ON TABLE "public"."packing_types" TO "anon";
GRANT ALL ON TABLE "public"."packing_types" TO "authenticated";
GRANT ALL ON TABLE "public"."packing_types" TO "service_role";



GRANT ALL ON TABLE "public"."payment_terms" TO "anon";
GRANT ALL ON TABLE "public"."payment_terms" TO "authenticated";
GRANT ALL ON TABLE "public"."payment_terms" TO "service_role";



GRANT ALL ON TABLE "public"."ports" TO "anon";
GRANT ALL ON TABLE "public"."ports" TO "authenticated";
GRANT ALL ON TABLE "public"."ports" TO "service_role";



GRANT ALL ON TABLE "public"."product_categories" TO "anon";
GRANT ALL ON TABLE "public"."product_categories" TO "authenticated";
GRANT ALL ON TABLE "public"."product_categories" TO "service_role";



GRANT ALL ON TABLE "public"."products" TO "anon";
GRANT ALL ON TABLE "public"."products" TO "authenticated";
GRANT ALL ON TABLE "public"."products" TO "service_role";



GRANT ALL ON TABLE "public"."quotation_pricing_history" TO "anon";
GRANT ALL ON TABLE "public"."quotation_pricing_history" TO "authenticated";
GRANT ALL ON TABLE "public"."quotation_pricing_history" TO "service_role";



GRANT ALL ON TABLE "public"."product_quotation_stats" TO "anon";
GRANT ALL ON TABLE "public"."product_quotation_stats" TO "authenticated";
GRANT ALL ON TABLE "public"."product_quotation_stats" TO "service_role";



GRANT ALL ON TABLE "public"."products_projects" TO "anon";
GRANT ALL ON TABLE "public"."products_projects" TO "authenticated";
GRANT ALL ON TABLE "public"."products_projects" TO "service_role";



GRANT ALL ON TABLE "public"."projects" TO "anon";
GRANT ALL ON TABLE "public"."projects" TO "authenticated";
GRANT ALL ON TABLE "public"."projects" TO "service_role";



GRANT ALL ON TABLE "public"."purchase_order_items" TO "anon";
GRANT ALL ON TABLE "public"."purchase_order_items" TO "authenticated";
GRANT ALL ON TABLE "public"."purchase_order_items" TO "service_role";



GRANT ALL ON TABLE "public"."purchase_orders" TO "anon";
GRANT ALL ON TABLE "public"."purchase_orders" TO "authenticated";
GRANT ALL ON TABLE "public"."purchase_orders" TO "service_role";



GRANT ALL ON TABLE "public"."quotation_ai_insights" TO "anon";
GRANT ALL ON TABLE "public"."quotation_ai_insights" TO "authenticated";
GRANT ALL ON TABLE "public"."quotation_ai_insights" TO "service_role";



GRANT ALL ON TABLE "public"."quotation_cost_allocations" TO "anon";
GRANT ALL ON TABLE "public"."quotation_cost_allocations" TO "authenticated";
GRANT ALL ON TABLE "public"."quotation_cost_allocations" TO "service_role";



GRANT ALL ON TABLE "public"."quotation_drafts" TO "anon";
GRANT ALL ON TABLE "public"."quotation_drafts" TO "authenticated";
GRANT ALL ON TABLE "public"."quotation_drafts" TO "service_role";



GRANT ALL ON TABLE "public"."quotation_drafts_summary" TO "anon";
GRANT ALL ON TABLE "public"."quotation_drafts_summary" TO "authenticated";
GRANT ALL ON TABLE "public"."quotation_drafts_summary" TO "service_role";



GRANT ALL ON TABLE "public"."quotation_items" TO "anon";
GRANT ALL ON TABLE "public"."quotation_items" TO "authenticated";
GRANT ALL ON TABLE "public"."quotation_items" TO "service_role";



GRANT ALL ON TABLE "public"."quotation_service_inquiries" TO "anon";
GRANT ALL ON TABLE "public"."quotation_service_inquiries" TO "authenticated";
GRANT ALL ON TABLE "public"."quotation_service_inquiries" TO "service_role";



GRANT ALL ON TABLE "public"."quotations" TO "anon";
GRANT ALL ON TABLE "public"."quotations" TO "authenticated";
GRANT ALL ON TABLE "public"."quotations" TO "service_role";



GRANT ALL ON TABLE "public"."rfq_items" TO "anon";
GRANT ALL ON TABLE "public"."rfq_items" TO "authenticated";
GRANT ALL ON TABLE "public"."rfq_items" TO "service_role";



GRANT ALL ON TABLE "public"."rfq_product_selections" TO "anon";
GRANT ALL ON TABLE "public"."rfq_product_selections" TO "authenticated";
GRANT ALL ON TABLE "public"."rfq_product_selections" TO "service_role";



GRANT ALL ON TABLE "public"."rfq_quotation_items" TO "anon";
GRANT ALL ON TABLE "public"."rfq_quotation_items" TO "authenticated";
GRANT ALL ON TABLE "public"."rfq_quotation_items" TO "service_role";



GRANT ALL ON TABLE "public"."rfq_quotations" TO "anon";
GRANT ALL ON TABLE "public"."rfq_quotations" TO "authenticated";
GRANT ALL ON TABLE "public"."rfq_quotations" TO "service_role";



GRANT ALL ON TABLE "public"."rfq_suppliers" TO "anon";
GRANT ALL ON TABLE "public"."rfq_suppliers" TO "authenticated";
GRANT ALL ON TABLE "public"."rfq_suppliers" TO "service_role";



GRANT ALL ON TABLE "public"."rfqs" TO "anon";
GRANT ALL ON TABLE "public"."rfqs" TO "authenticated";
GRANT ALL ON TABLE "public"."rfqs" TO "service_role";



GRANT ALL ON TABLE "public"."service_inquiry_records" TO "anon";
GRANT ALL ON TABLE "public"."service_inquiry_records" TO "authenticated";
GRANT ALL ON TABLE "public"."service_inquiry_records" TO "service_role";



GRANT ALL ON TABLE "public"."shipping_lines" TO "anon";
GRANT ALL ON TABLE "public"."shipping_lines" TO "authenticated";
GRANT ALL ON TABLE "public"."shipping_lines" TO "service_role";



GRANT ALL ON TABLE "public"."shipping_methods" TO "anon";
GRANT ALL ON TABLE "public"."shipping_methods" TO "authenticated";
GRANT ALL ON TABLE "public"."shipping_methods" TO "service_role";



GRANT ALL ON TABLE "public"."supplier_bank_accounts" TO "anon";
GRANT ALL ON TABLE "public"."supplier_bank_accounts" TO "authenticated";
GRANT ALL ON TABLE "public"."supplier_bank_accounts" TO "service_role";



GRANT ALL ON TABLE "public"."supplier_contacts" TO "anon";
GRANT ALL ON TABLE "public"."supplier_contacts" TO "authenticated";
GRANT ALL ON TABLE "public"."supplier_contacts" TO "service_role";



GRANT ALL ON TABLE "public"."suppliers" TO "anon";
GRANT ALL ON TABLE "public"."suppliers" TO "authenticated";
GRANT ALL ON TABLE "public"."suppliers" TO "service_role";



GRANT ALL ON TABLE "public"."system_settings" TO "anon";
GRANT ALL ON TABLE "public"."system_settings" TO "authenticated";
GRANT ALL ON TABLE "public"."system_settings" TO "service_role";



GRANT ALL ON TABLE "public"."templates" TO "anon";
GRANT ALL ON TABLE "public"."templates" TO "authenticated";
GRANT ALL ON TABLE "public"."templates" TO "service_role";



GRANT ALL ON TABLE "public"."trade_types" TO "anon";
GRANT ALL ON TABLE "public"."trade_types" TO "authenticated";
GRANT ALL ON TABLE "public"."trade_types" TO "service_role";



GRANT ALL ON TABLE "public"."units_of_measurement" TO "anon";
GRANT ALL ON TABLE "public"."units_of_measurement" TO "authenticated";
GRANT ALL ON TABLE "public"."units_of_measurement" TO "service_role";



GRANT ALL ON TABLE "public"."user_settings" TO "anon";
GRANT ALL ON TABLE "public"."user_settings" TO "authenticated";
GRANT ALL ON TABLE "public"."user_settings" TO "service_role";



GRANT ALL ON TABLE "public"."v_rfq_product_selections" TO "anon";
GRANT ALL ON TABLE "public"."v_rfq_product_selections" TO "authenticated";
GRANT ALL ON TABLE "public"."v_rfq_product_selections" TO "service_role";



GRANT ALL ON TABLE "public"."v_service_providers_summary" TO "anon";
GRANT ALL ON TABLE "public"."v_service_providers_summary" TO "authenticated";
GRANT ALL ON TABLE "public"."v_service_providers_summary" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";































