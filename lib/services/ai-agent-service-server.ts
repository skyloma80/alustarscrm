import { createClient } from '@/lib/supabase/server';

export interface AgentConfig {
  id: string;
  name: string;
  display_name: string;
  description?: string;
  category: string;
  ai_provider: string;
  ai_model: string;
  ai_temperature: number;
  ai_max_tokens: number;
  status: string;
  version: string;
}

export interface AgentPrompt {
  id: string;
  system_prompt: string;
  user_prompt_template: string;
  prompt_variables: Array<{
    name: string;
    description: string;
    required: boolean;
    default?: any;
  }>;
  version: string;
}

export interface AgentExecutionInput {
  agentName: string;
  context: string;
  variables: Record<string, any>;
  userId?: string;
}

export interface AgentExecutionResult {
  id: string;
  status: 'completed' | 'failed';
  result?: any;
  error?: string;
  responseTime: number;
  tokenUsage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  costEstimate?: number;
}

export class AIAgentServerService {
  /**
   * 获取Agent配置
   */
  static async getAgentConfig(agentName: string): Promise<AgentConfig | null> {
    const supabase = await createClient();
    
    const { data, error } = await supabase
      .from('ai_agents')
      .select('*')
      .eq('name', agentName)
      .eq('status', 'active')
      .single();

    if (error || !data) {
      console.error('获取Agent配置失败:', error);
      return null;
    }

    return data;
  }

  /**
   * 获取Agent的活跃提示词
   */
  static async getActivePrompt(agentId: string): Promise<AgentPrompt | null> {
    const supabase = await createClient();
    
    // 直接查询活跃提示词，不使用RPC函数
    const { data, error } = await supabase
      .from('agent_prompts')
      .select('*')
      .eq('agent_id', agentId)
      .eq('is_active', true)
      .single();

    if (error || !data) {
      console.error('获取Agent提示词失败:', error);
      return null;
    }

    return data;
  }

  /**
   * 解析提示词模板
   */
  static parsePromptTemplate(template: string, variables: Record<string, any>): string {
    let parsedTemplate = template;
    
    // 替换模板变量 {{variable_name}}
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
      parsedTemplate = parsedTemplate.replace(regex, String(value));
    });

    return parsedTemplate;
  }

  /**
   * 验证必需变量
   */
  static validateVariables(
    promptVariables: AgentPrompt['prompt_variables'],
    inputVariables: Record<string, any>
  ): { isValid: boolean; missingVariables: string[] } {
    const missingVariables: string[] = [];

    // 处理 promptVariables 可能是对象或数组的情况
    if (Array.isArray(promptVariables)) {
      // 如果是数组格式（新格式）
      promptVariables.forEach(variable => {
        if (variable.required && !(variable.name in inputVariables)) {
          missingVariables.push(variable.name);
        }
      });
    } else if (promptVariables && typeof promptVariables === 'object') {
      // 如果是对象格式（当前种子数据格式）
      Object.keys(promptVariables).forEach(variableName => {
        // 对于对象格式，我们假设所有变量都是必需的
        if (!(variableName in inputVariables)) {
          missingVariables.push(variableName);
        }
      });
    }

    return {
      isValid: missingVariables.length === 0,
      missingVariables
    };
  }

  /**
   * 执行Agent
   */
  static async executeAgent(input: AgentExecutionInput): Promise<AgentExecutionResult> {
    const startTime = Date.now();
    
    try {
      // 1. 获取Agent配置
      const agentConfig = await this.getAgentConfig(input.agentName);
      if (!agentConfig) {
        throw new Error(`Agent '${input.agentName}' 不存在或未激活`);
      }

      // 2. 获取活跃提示词
      const promptConfig = await this.getActivePrompt(agentConfig.id);
      if (!promptConfig) {
        throw new Error(`Agent '${input.agentName}' 没有活跃的提示词配置`);
      }

      // 3. 验证输入变量
      const validation = this.validateVariables(promptConfig.prompt_variables, input.variables);
      if (!validation.isValid) {
        throw new Error(`缺少必需变量: ${validation.missingVariables.join(', ')}`);
      }

      // 4. 解析提示词模板
      const systemPrompt = this.parsePromptTemplate(promptConfig.system_prompt, input.variables);
      const userPrompt = this.parsePromptTemplate(promptConfig.user_prompt_template, input.variables);

      // 5. 调用AI API
      console.log(`🌐 开始调用AI API: ${agentConfig.ai_provider}/${agentConfig.ai_model}`);
      const aiResponse = await this.callAI(agentConfig, systemPrompt, userPrompt);
      console.log(`✅ AI API调用成功，响应长度: ${JSON.stringify(aiResponse).length} 字符`);
      
      // 6. 解析AI响应
      console.log(`🔍 开始解析AI响应...`);
      const parsedResult = this.parseAIResponse(aiResponse);
      console.log(`📋 解析后的结果:`, JSON.stringify(parsedResult, null, 2));

      const responseTime = Date.now() - startTime;

      // 7. 记录执行日志
      const executionRecord = await this.logExecution({
        agentId: agentConfig.id,
        promptId: promptConfig.id,
        context: input.context,
        inputData: input.variables,
        promptVariables: input.variables,
        aiResponse,
        parsedResult,
        status: 'completed',
        responseTime,
        tokenUsage: aiResponse.usage,
        executedBy: input.userId
      });

      return {
        id: executionRecord.id,
        status: 'completed',
        result: parsedResult,
        responseTime,
        tokenUsage: aiResponse.usage,
        costEstimate: this.calculateCost(agentConfig.ai_provider, aiResponse.usage)
      };

    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      // 记录失败日志
      await this.logExecution({
        agentId: input.agentName,
        context: input.context,
        inputData: input.variables,
        status: 'failed',
        responseTime,
        error: error instanceof Error ? error.message : '未知错误',
        executedBy: input.userId
      });

      return {
        id: '',
        status: 'failed',
        error: error instanceof Error ? error.message : '未知错误',
        responseTime
      };
    }
  }

  /**
   * 调用AI API
   */
  private static async callAI(
    agentConfig: AgentConfig,
    systemPrompt: string,
    userPrompt: string
  ): Promise<any> {
    const apiKey = this.getAPIKey(agentConfig.ai_provider);
    const baseURL = this.getBaseURL(agentConfig.ai_provider);

    console.log(`🔑 API密钥检查: ${agentConfig.ai_provider} = ${apiKey ? '已配置' : '未配置'}`);
    
    if (!apiKey) {
      throw new Error(`缺少 ${agentConfig.ai_provider} API密钥`);
    }

    const requestBody = {
      model: agentConfig.ai_model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: agentConfig.ai_temperature,
      max_tokens: agentConfig.ai_max_tokens
    };

    console.log(`📡 发送AI API请求: ${baseURL}/chat/completions`);
    console.log(`📋 请求参数:`, {
      model: requestBody.model,
      temperature: requestBody.temperature,
      max_tokens: requestBody.max_tokens,
      system_prompt_length: systemPrompt.length,
      user_prompt_length: userPrompt.length,
      total_prompt_length: systemPrompt.length + userPrompt.length,
      estimated_tokens: Math.ceil((systemPrompt.length + userPrompt.length) / 4)
    });

    // 检查输入长度是否超过限制
    const totalLength = systemPrompt.length + userPrompt.length;
    const estimatedTokens = Math.ceil(totalLength / 4);
    
    if (estimatedTokens > 30000) { // 留一些余量
      console.warn(`⚠️ 输入可能超过token限制: ${estimatedTokens} tokens (建议<30K)`);
      console.log(`📄 系统提示词长度: ${systemPrompt.length} 字符`);
      console.log(`📄 用户提示词长度: ${userPrompt.length} 字符`);
    }

    // 添加超时控制
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30秒超时

    let response: Response;
    try {
      response = await fetch(`${baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        console.error('❌ AI API请求超时 (30秒)');
        throw new Error('AI API请求超时，请检查网络连接或API服务状态');
      }
      throw error;
    }

    console.log(`📨 AI API响应状态: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      const errorData = await response.text();
      console.error(`❌ AI API错误响应:`, errorData);
      throw new Error(`AI API调用失败: ${response.status} ${errorData}`);
    }

    const result = await response.json();
    console.log(`📄 AI API响应数据:`, {
      choices_count: result.choices?.length || 0,
      content_length: result.choices?.[0]?.message?.content?.length || 0,
      usage: result.usage
    });

    return result;
  }

  /**
   * 解析AI响应
   */
  private static parseAIResponse(aiResponse: any): any {
    try {
      console.log(`🔍 AI响应原始数据:`, aiResponse);
      
      const content = aiResponse.choices[0]?.message?.content;
      console.log(`📄 AI响应内容:`, content);
      
      if (!content) {
        throw new Error('AI响应内容为空');
      }

      // 尝试解析JSON
      const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
      console.log(`🧹 清理后的内容:`, cleanContent);
      
      const parsed = JSON.parse(cleanContent);
      console.log(`✅ JSON解析成功`);
      return parsed;
    } catch (error) {
      console.warn('❌ 无法解析为JSON，返回原始内容:', error);
      console.log(`📄 原始响应内容:`, aiResponse.choices[0]?.message?.content);
      return {
        raw_content: aiResponse.choices[0]?.message?.content,
        parsed: false,
        error: error instanceof Error ? error.message : '未知错误'
      };
    }
  }

  /**
   * 获取API密钥
   */
  private static getAPIKey(provider: string): string | undefined {
    switch (provider) {
      case 'deepseek':
        return process.env.AI_API_KEY;
      case 'openai':
        return process.env.OPENAI_API_KEY;
      case 'claude':
        return process.env.ANTHROPIC_API_KEY;
      default:
        return process.env.AI_API_KEY;
    }
  }

  /**
   * 获取Base URL
   */
  private static getBaseURL(provider: string): string {
    switch (provider) {
      case 'deepseek':
        return process.env.AI_BASE_URL || 'https://api.deepseek.com/v1';
      case 'openai':
        return 'https://api.openai.com/v1';
      case 'claude':
        return 'https://api.anthropic.com';
      default:
        return process.env.AI_BASE_URL || 'https://api.deepseek.com/v1';
    }
  }

  /**
   * 计算成本估算
   */
  private static calculateCost(provider: string, usage?: any): number {
    if (!usage) return 0;

    // 简单的成本计算，可以根据实际API定价调整
    const rates: Record<string, { input: number; output: number }> = {
      'deepseek': { input: 0.00014, output: 0.00028 }, // 每1K token的价格(USD)
      'openai': { input: 0.01, output: 0.03 },
      'claude': { input: 0.008, output: 0.024 }
    };

    const rate = rates[provider] || rates['deepseek'];
    const inputCost = (usage.prompt_tokens || 0) / 1000 * rate.input;
    const outputCost = (usage.completion_tokens || 0) / 1000 * rate.output;

    return inputCost + outputCost;
  }

  /**
   * 记录执行日志
   */
  private static async logExecution(logData: any): Promise<{ id: string }> {
    const supabase = await createClient();
    
    const { data, error } = await supabase
      .from('agent_executions')
      .insert({
        agent_id: logData.agentId,
        prompt_id: logData.promptId,
        execution_context: logData.context,
        input_data: logData.inputData,
        prompt_variables: logData.promptVariables,
        ai_response: logData.aiResponse,
        parsed_result: logData.parsedResult,
        status: logData.status,
        response_time: logData.responseTime,
        token_usage: logData.tokenUsage,
        cost_estimate: logData.costEstimate,
        executed_by: logData.executedBy,
        error_message: logData.error,
        executed_at: new Date().toISOString()
      })
      .select('id')
      .single();

    if (error) {
      console.error('记录执行日志失败:', error);
      return { id: 'unknown' };
    }

    return data;
  }

  /**
   * 获取Agent列表
   */
  static async getAgentsList(category?: string): Promise<AgentConfig[]> {
    const supabase = await createClient();
    
    let query = supabase
      .from('ai_agents')
      .select('*')
      .eq('status', 'active');

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      console.error('获取Agent列表失败:', error);
      return [];
    }

    return data || [];
  }
}
