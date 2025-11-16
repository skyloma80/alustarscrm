import { createClient } from '@supabase/supabase-js';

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
  is_public: boolean;
  usage_count: number;
  created_by: string;
  created_at: string;
  updated_at: string;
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

export class AIAgentService {
  private static supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  /**
   * 获取Agent配置
   */
  static async getAgentConfig(agentName: string): Promise<AgentConfig | null> {
    const { data, error } = await this.supabase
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
    const { data, error } = await this.supabase
      .rpc('get_active_agent_prompt', { agent_uuid: agentId });

    if (error || !data || data.length === 0) {
      console.error('获取Agent提示词失败:', error);
      return null;
    }

    return data[0];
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
      const aiResponse = await this.callAI(agentConfig, systemPrompt, userPrompt);
      
      // 6. 解析AI响应
      const parsedResult = this.parseAIResponse(aiResponse);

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

    if (!apiKey) {
      throw new Error(`缺少 ${agentConfig.ai_provider} API密钥`);
    }

    const response = await fetch(`${baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: agentConfig.ai_model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: agentConfig.ai_temperature,
        max_tokens: agentConfig.ai_max_tokens
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`AI API调用失败: ${response.status} ${errorData}`);
    }

    return await response.json();
  }

  /**
   * 解析AI响应
   */
  private static parseAIResponse(aiResponse: any): any {
    try {
      const content = aiResponse.choices[0]?.message?.content;
      if (!content) {
        throw new Error('AI响应内容为空');
      }

      // 尝试解析JSON
      const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleanContent);
    } catch (error) {
      console.warn('无法解析为JSON，返回原始内容:', error);
      return {
        raw_content: aiResponse.choices[0]?.message?.content,
        parsed: false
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
    const { data, error } = await this.supabase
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
    let query = this.supabase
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

  /**
   * 获取Agent统计信息
   */
  static async getAgentStats(agentId: string): Promise<any> {
    const { data, error } = await this.supabase
      .rpc('get_agent_stats', { agent_uuid: agentId });

    if (error) {
      console.error('获取Agent统计失败:', error);
      return {};
    }

    return data || {};
  }

  /**
   * 创建新Agent
   */
  static async createAgent(agentData: Partial<AgentConfig>): Promise<AgentConfig | null> {
    const { data, error } = await this.supabase
      .from('ai_agents')
      .insert(agentData)
      .select()
      .single();

    if (error) {
      console.error('创建Agent失败:', error);
      return null;
    }

    return data;
  }

  /**
   * 更新Agent提示词
   */
  static async updateAgentPrompt(
    agentId: string,
    promptData: Partial<AgentPrompt>
  ): Promise<AgentPrompt | null> {
    // 先将现有的活跃提示词设为非活跃
    await this.supabase
      .from('agent_prompts')
      .update({ is_active: false })
      .eq('agent_id', agentId);

    // 创建新的活跃提示词
    const { data, error } = await this.supabase
      .from('agent_prompts')
      .insert({
        agent_id: agentId,
        ...promptData,
        is_active: true
      })
      .select()
      .single();

    if (error) {
      console.error('更新Agent提示词失败:', error);
      return null;
    }

    return data;
  }
}
