import { createClient } from '@supabase/supabase-js';

// 产品提取结果接口
interface ExtractedProduct {
  sku?: string;
  part_number?: string;
  name: string;
  name_cn?: string;
  description?: string;
  description_cn?: string;
  specs?: Record<string, any>;
  unit?: string;
  moq?: number;
  price_with_tax?: number;
  price_without_tax?: number;
  tax_refund_rate?: number;
  currency?: string;
  weight?: number;
  volume?: number;
  packaging_info?: string;
  hs_code?: string;
  tags?: string[];
  images?: string[];
  attachments?: string[];
  notes?: string;
  supplier_id?: string;
  category_id?: string;
  confidence?: number;
  source_info?: {
    sheet_name?: string;
    row_number?: number;
    column_mapping?: Record<string, string>;
  };
}

interface ExtractionSummary {
  total_products: number;
  confidence_avg: number;
  quality_score: number;
  business_insights: string[];
  validation_suggestions: string[];
  processing_time: number;
}

interface ExtractionResult {
  products: ExtractedProduct[];
  extraction_summary: ExtractionSummary;
  metadata: {
    document_id: string;
    document_name: string;
    document_type: string;
    extracted_at: string;
    extractor_version: string;
  };
}


interface ProcessingOptions {
  qualityThreshold?: number;
}

export class ProductExtractorService {
  private static supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  /**
   * 从文档中提取产品数据（仅AI提取，不保存数据库）
   */
  static async extractProductsFromDocument(
    document: any,
    options: ProcessingOptions = {}
  ): Promise<ExtractionResult> {
    const { qualityThreshold = 0.5 } = options; // 降低默认阈值

    try {
      console.log(`🤖 开始AI提取文档: ${document.name}`);
      const extractionData = await this.performAIExtraction(document, qualityThreshold);

      return extractionData;

    } catch (error) {
      console.error('产品提取失败:', error);
      throw error;
    }
  }

  /**
   * 执行AI提取（内部方法）
   */
  private static async performAIExtraction(document: any, defaultQualityThreshold: number): Promise<ExtractionResult> {
    const startTime = Date.now();

    try {
      // 获取AI Agent配置
      console.log('🔍 查询AI Agent: document_product_extractor');
      const { data: agent, error: agentError } = await this.supabase
        .from('ai_agents')
        .select('*')
        .eq('name', 'document_product_extractor')
        .single();

      if (agentError) {
        console.error('❌ 查询Agent时发生错误:', agentError);
        throw new Error(`查询AI Agent失败: ${agentError.message}`);
      }

      if (!agent) {
        console.error('❌ 未找到名为 document_product_extractor 的Agent');
        throw new Error('未找到产品提取AI Agent');
      }

      console.log('✅ 找到Agent:', { id: agent.id, name: agent.name, status: agent.status });

      // 检查Agent状态
      if (agent.status !== 'active') {
        console.warn('⚠️ Agent状态不是active:', agent.status);
        // 不抛出错误，继续执行，只是警告
      }

      // 获取活跃的提示词
      console.log('🔍 查询Agent提示词, Agent ID:', agent.id);
      const { data: prompts, error: promptError } = await this.supabase
        .from('agent_prompts')
        .select('*')
        .eq('agent_id', agent.id)
        .eq('is_active', true)
        .single();

      if (promptError) {
        console.error('❌ 查询提示词时发生错误:', promptError);
        throw new Error(`查询提示词失败: ${promptError.message}`);
      }

      if (!prompts) {
        console.error('❌ 未找到活跃的提示词, Agent ID:', agent.id);
        
        // 尝试查询所有提示词来调试
        const { data: allPrompts, error: allError } = await this.supabase
          .from('agent_prompts')
          .select('*')
          .eq('agent_id', agent.id);
        
        console.log('🔍 该Agent的所有提示词:', allPrompts);
        if (allError) console.error('查询所有提示词错误:', allError);
        
        throw new Error('未找到活跃的提示词');
      }

      console.log('✅ 找到提示词:', { id: prompts.id, is_active: prompts.is_active, version: prompts.version });

      // 从Agent配置中获取质量阈值
      let configuredThreshold = defaultQualityThreshold; // 使用传入的默认值
      if (prompts.prompt_variables && Array.isArray(prompts.prompt_variables)) {
        const thresholdConfig = prompts.prompt_variables.find(
          (variable: any) => variable.name === 'quality_threshold'
        );
        if (thresholdConfig && typeof thresholdConfig.default === 'number') {
          configuredThreshold = thresholdConfig.default;
          console.log(`📊 使用Agent配置的质量阈值: ${configuredThreshold}`);
        }
      }

      // 构建AI请求
      const prompt = this.buildExtractionPrompt(document, prompts);
      
      // 调用AI服务
      const aiResponse = await this.callAIService(prompt, agent);
      
      // 解析AI响应
      const extractedData = this.parseAIResponse(aiResponse);
      console.log('🔍 AI响应解析结果:', {
        products_count: extractedData.products?.length || 0,
        quality_score: extractedData.quality_score,
        has_business_insights: !!extractedData.business_insights
      });

      const processingTime = Date.now() - startTime;
      let allProducts = extractedData.products || [];

      // 为没有置信度的产品设置默认置信度
      allProducts = allProducts.map((product: any) => ({
        ...product,
        confidence: product.confidence || 0.8 // 设置默认置信度为0.8
      }));

    

      // 使用配置的阈值过滤低质量产品
      const filteredProducts = allProducts.filter(
        product => typeof product === 'object' && product !== null &&
          (typeof product.confidence === 'number' ? product.confidence : 0) >= configuredThreshold
      );

      console.log(`✅ 提取到 ${allProducts.length} 个产品，质量阈值 ${configuredThreshold}，过滤后 ${filteredProducts.length} 个`);
      
      if (filteredProducts.length === 0 && allProducts.length > 0) {
        console.warn('⚠️ 所有产品都被质量过滤器过滤掉了，考虑降低质量阈值');
      }

      return {
        products: filteredProducts,
        extraction_summary: {
          total_products: allProducts.length,
          confidence_avg: this.calculateAverageConfidence(filteredProducts),
          quality_score: extractedData.quality_score || 0.8,
          business_insights: extractedData.business_insights || [],
          validation_suggestions: extractedData.validation_suggestions || [],
          processing_time: processingTime
        },
        metadata: {
          document_id: document.id,
          document_name: document.name,
          document_type: document.type,
          extracted_at: new Date().toISOString(),
          extractor_version: '1.0.0'
        }
      };

    } catch (error) {
      console.error('AI提取失败:', error);
      throw new Error(`AI提取失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }

  /**
   * 构建AI提取提示词
   */
  private static buildExtractionPrompt(document: any, agentPrompt: any): string {
    const systemPrompt = agentPrompt.system_prompt || '';
    const userPrompt = agentPrompt.user_prompt_template || '';

    // 替换模板变量
    const finalPrompt = userPrompt
      .replace(/\{\{document_name\}\}/g, document.name)
      .replace(/\{\{document_type\}\}/g, document.type)
      .replace(/\{\{document_url\}\}/g, document.url || '')
      .replace(/\{\{timestamp\}\}/g, new Date().toISOString());

    return `${systemPrompt}\n\n${finalPrompt}`;
  }

  /**
   * 调用AI服务
   */
  private static async callAIService(prompt: string, agent: any): Promise<any> {
    const apiKey = process.env.AI_API_KEY;
    const baseUrl = process.env.AI_BASE_URL || 'https://api.deepseek.com/v1';

    if (!apiKey) {
      throw new Error('AI_API_KEY 环境变量未设置');
    }

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: agent.model || 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: agent.temperature || 0.1,
        max_tokens: agent.max_tokens || 4000
      })
    });

    if (!response.ok) {
      throw new Error(`AI服务调用失败: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    return result.choices[0]?.message?.content;
  }

  /**
   * 解析AI响应
   */
  private static parseAIResponse(aiResponse: string): any {
    console.log('🔍 AI原始响应长度:', aiResponse?.length || 0);
    console.log('🔍 AI响应前200字符:', aiResponse?.substring(0, 200));
    
    try {
      // 尝试提取JSON部分
      const jsonMatch = aiResponse.match(/```json\s*([\s\S]*?)\s*```/) || 
                       aiResponse.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        const jsonStr = jsonMatch[1] || jsonMatch[0];
        console.log('✅ 找到JSON内容，长度:', jsonStr.length);
        const parsed = JSON.parse(jsonStr);
        console.log('✅ JSON解析成功，产品数量:', parsed.products?.length || 0);
        return parsed;
      }

      // 如果没有找到JSON，尝试直接解析
      console.log('⚠️ 未找到JSON标记，尝试直接解析');
      const parsed = JSON.parse(aiResponse);
      console.log('✅ 直接解析成功，产品数量:', parsed.products?.length || 0);
      return parsed;

    } catch (error) {
      console.error('❌ AI响应解析失败:', error);
      console.error('❌ 原始响应:', aiResponse);
      
      // 返回默认结构
      return {
        products: [],
        quality_score: 0.5,
        business_insights: ['AI响应解析失败，请检查文档格式'],
        validation_suggestions: ['建议手动检查文档内容']
      };
    }
  }

  /**
   * 计算平均置信度
   */
  private static calculateAverageConfidence(products: ExtractedProduct[]): number {
    if (products.length === 0) return 0;
    
    const totalConfidence = products.reduce((sum, product) => 
      sum + (product.confidence || 0.8), 0
    );
    
    return totalConfidence / products.length;
  }

}
