import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/cost-budgets/[id]/analyze
 * AI智能分析费用预算
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();

    // 获取费用预算信息
    const { data: budget, error: budgetError } = await supabase
      .from('cost_budgets')
      .select('*')
      .eq('id', id)
      .single();

    if (budgetError || !budget) {
      return NextResponse.json(
        { error: 'Cost budget not found' },
        { status: 404 }
      );
    }

    // 更新AI分析状态
    await supabase
      .from('cost_budgets')
      .update({ ai_analysis_status: 'PROCESSING' })
      .eq('id', id);

    // 获取历史数据作为参考
    const { data: historicalData } = await supabase
      .from('historical_cost_data')
      .select('*')
      .eq('port_of_loading', budget.port_of_loading)
      .eq('port_of_discharge', budget.port_of_discharge)
      .order('transaction_date', { ascending: false })
      .limit(20);

    // 格式化历史数据
    const historicalSummary = historicalData
      ? historicalData.map(h => ({
          cost_item: h.cost_item_name,
          amount: h.amount,
          currency: h.currency,
          date: h.transaction_date,
          container_type: h.container_type
        }))
      : [];

    // 获取AI Agent配置
    const { data: agent } = await supabase
      .from('ai_agents')
      .select(`
        *,
        agent_prompts!inner(*)
      `)
      .eq('agent_id', 'agent-cost-budget-analyzer')
      .eq('agent_prompts.is_active', true)
      .single();

    if (!agent) {
      return NextResponse.json(
        { error: 'AI Agent not configured' },
        { status: 500 }
      );
    }

    // 获取系统和用户提示词
    const systemPrompt = agent.agent_prompts.find((p: any) => p.prompt_type === 'system')?.prompt_content;
    const userPromptTemplate = agent.agent_prompts.find((p: any) => p.prompt_type === 'user')?.prompt_content;

    if (!systemPrompt || !userPromptTemplate) {
      return NextResponse.json(
        { error: 'AI prompts not configured' },
        { status: 500 }
      );
    }

    // 替换用户提示词中的变量
    const userPrompt = userPromptTemplate
      .replace('{{incoterm}}', budget.incoterm || 'FOB')
      .replace('{{port_of_loading}}', budget.port_of_loading || '未指定')
      .replace('{{port_of_discharge}}', budget.port_of_discharge || '未指定')
      .replace('{{shipping_method}}', budget.shipping_method || 'SEA')
      .replace('{{container_type}}', budget.container_type || '20GP')
      .replace('{{total_weight}}', budget.total_weight?.toString() || '0')
      .replace('{{total_volume}}', budget.total_volume?.toString() || '0')
      .replace('{{currency}}', budget.currency || 'USD')
      .replace('{{total_value}}', budget.total_value?.toString() || '0')
      .replace('{{product_category}}', '通用商品') // TODO: 从关联订单获取
      .replace('{{historical_data}}', JSON.stringify(historicalSummary, null, 2))
      .replace('{{exchange_rate}}', '7.2'); // TODO: 从汇率API获取

    // 调用AI API
    const aiApiKey = process.env.AI_API_KEY;
    const aiBaseUrl = process.env.AI_BASE_URL || 'https://api.deepseek.com/v1';
    const aiModel = agent.model || process.env.AI_MODEL || 'deepseek-chat';

    if (!aiApiKey) {
      return NextResponse.json(
        { error: 'AI_API_KEY not configured' },
        { status: 500 }
      );
    }

    console.log('Calling AI API for cost budget analysis...');
    const aiResponse = await fetch(`${aiBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${aiApiKey}`
      },
      body: JSON.stringify({
        model: aiModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: agent.temperature || 0.3,
        max_tokens: agent.max_tokens || 4000,
        response_format: { type: 'json_object' }
      })
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', errorText);
      
      await supabase
        .from('cost_budgets')
        .update({ 
          ai_analysis_status: 'FAILED',
          ai_suggestions: `AI分析失败: ${errorText}`
        })
        .eq('id', id);

      return NextResponse.json(
        { error: 'AI analysis failed', details: errorText },
        { status: 500 }
      );
    }

    const aiResult = await aiResponse.json();
    const analysisContent = aiResult.choices[0]?.message?.content;

    if (!analysisContent) {
      return NextResponse.json(
        { error: 'AI returned empty response' },
        { status: 500 }
      );
    }

    // 解析AI返回的JSON
    let analysisData;
    try {
      analysisData = JSON.parse(analysisContent);
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      return NextResponse.json(
        { error: 'Failed to parse AI response' },
        { status: 500 }
      );
    }

    // 保存AI分析结果
    await supabase
      .from('cost_budgets')
      .update({
        ai_analysis_status: 'COMPLETED',
        ai_analysis_result: analysisData,
        ai_suggestions: analysisData.recommendations?.join('\n') || ''
      })
      .eq('id', id);

    // 自动插入AI预估的费用项
    if (analysisData.cost_items && analysisData.cost_items.length > 0) {
      const budgetItems = analysisData.cost_items.map((item: any) => ({
        budget_id: id,
        item_name: item.item_name,
        item_code: item.cost_item_code,
        category: item.category,
        unit: item.unit,
        unit_price: item.estimated_amount,
        currency: item.currency,
        amount: item.estimated_amount,
        amount_cny: item.currency === 'CNY' ? item.estimated_amount : item.estimated_amount * 7.2,
        exchange_rate: item.currency === 'CNY' ? 1 : 7.2,
        source: 'AI_ESTIMATE',
        confidence_score: item.confidence_score,
        status: item.requires_inquiry ? 'INQUIRED' : 'ESTIMATED',
        notes: item.notes || item.calculation_basis
      }));

      await supabase
        .from('cost_budget_items')
        .insert(budgetItems);

      // 更新总费用
      const totalCostCny = budgetItems.reduce((sum: number, item: any) => sum + (item.amount_cny || 0), 0);
      await supabase
        .from('cost_budgets')
        .update({
          total_cost_cny: totalCostCny,
          total_cost: totalCostCny / 7.2,
          exchange_rate: 7.2
        })
        .eq('id', id);
    }

    // 记录Agent执行日志
    await supabase.from('agent_executions').insert({
      agent_id: agent.id,
      execution_type: 'cost_budget_analysis',
      reference_type: 'cost_budget',
      reference_id: id,
      input_data: { budget, historical_data: historicalSummary },
      output_data: analysisData,
      status: 'completed',
      tokens_used: aiResult.usage?.total_tokens || 0
    });

    return NextResponse.json({
      success: true,
      data: analysisData,
      message: 'AI分析完成'
    });

  } catch (error: any) {
    console.error('Error in POST /api/cost-budgets/[id]/analyze:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
