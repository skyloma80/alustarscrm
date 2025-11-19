import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id } = await params;

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 获取RFQ基本信息（使用新表结构）
    const { data: rfq, error: rfqError } = await supabase
      .from('rfqs')
      .select('*')
      .eq('id', id)
      .single();

    if (rfqError || !rfq) {
      console.error('Error fetching RFQ:', rfqError);
      return NextResponse.json({ error: 'RFQ not found' }, { status: 404 });
    }

    // 获取RFQ产品项
    const { data: rfqItems, error: itemsError } = await supabase
      .from('rfq_items')
      .select('*')
      .eq('rfq_id', id)
      .order('sort_order');

    if (itemsError || !rfqItems || rfqItems.length === 0) {
      console.error('Error fetching RFQ items:', itemsError);
      return NextResponse.json({ error: 'No items found in RFQ' }, { status: 400 });
    }

    // 获取供应商报价（使用新的rfq_new_id字段）
    const { data: quotations, error: quotationsError } = await supabase
      .from('rfq_quotations')
      .select(`
        *,
        suppliers (
          id,
          name,
          supplier_number,
          email
        )
      `)
      .eq('rfq_new_id', id);

    if (quotationsError) {
      console.error('Error fetching quotations:', quotationsError);
      return NextResponse.json({ error: 'Failed to fetch quotations' }, { status: 500 });
    }

    if (!quotations || quotations.length === 0) {
      return NextResponse.json(
        { error: 'No quotations available for analysis' },
        { status: 400 }
      );
    }

    // 获取所有报价明细
    const quotationIds = quotations.map(q => q.id);
    const { data: quotationItems, error: itemsDataError } = await supabase
      .from('rfq_quotation_items')
      .select('*')
      .in('quotation_id', quotationIds);

    if (itemsDataError) {
      console.error('Error fetching quotation items:', itemsDataError);
    }

    // 将报价明细关联到报价
    const quotationsWithItems = quotations.map((q: any) => ({
      ...q,
      items: quotationItems?.filter(item => item.quotation_id === q.id) || [],
    }));

    console.log('✅ 找到RFQ数据:', {
      rfq_number: rfq.rfq_number,
      items_count: rfqItems.length,
      quotations_count: quotationsWithItems.length
    });

    // 准备AI分析的数据
    const analysisData = {
      rfq_number: rfq.rfq_number,
      rfq_items: rfqItems,
      quotations: quotationsWithItems.map((q: any) => ({
        supplier_id: q.supplier_id,
        supplier_name: q.suppliers?.name,
        quotation: {
          id: q.id,
          quotation_number: q.quotation_number,
          total_price: q.total_amount,
          currency: q.currency,
          lead_time_days: q.lead_time_days,
          payment_terms: q.payment_terms,
          shipping_terms: q.incoterm,
          incoterm: q.incoterm,
          items: q.items,
        },
      })),
    };

    // 调用DeepSeek AI进行分析
    const aiAnalysis = await analyzeQuotationsWithAI(supabase, analysisData);

    // 增强 item_recommendations，添加缺失的字段
    if (aiAnalysis.item_recommendations) {
      console.log('📊 开始增强AI推荐数据...');
      console.log('RFQ产品项数量:', rfqItems.length);
      console.log('供应商报价数量:', quotationsWithItems.length);
      
      aiAnalysis.item_recommendations = aiAnalysis.item_recommendations.map((rec: any, index: number) => {
        console.log(`\n处理推荐 ${index + 1}:`, rec.item_name);
        
        // 根据产品名称找到对应的RFQ产品项
        const rfqItem = rfqItems.find((item: any) => {
          const match = item.product_name === rec.item_name || 
            item.product_name?.includes(rec.item_name) ||
            rec.item_name?.includes(item.product_name);
          if (match) {
            console.log('  ✓ 找到匹配的RFQ产品项:', item.product_name, 'product_id:', item.product_id);
          }
          return match;
        });

        if (!rfqItem) {
          console.log('  ⚠️ 未找到匹配的RFQ产品项');
          console.log('  可用的RFQ产品项:', rfqItems.map((i: any) => i.product_name));
        }

        // 找到推荐的供应商报价
        const supplierQuotation = quotationsWithItems.find((q: any) => 
          q.supplier_id === rec.best_supplier_id
        );

        if (!supplierQuotation) {
          console.log('  ⚠️ 未找到供应商报价, supplier_id:', rec.best_supplier_id);
        }

        // 找到该供应商报价中对应的产品项
        let quotationItem = null;
        if (supplierQuotation?.items) {
          quotationItem = supplierQuotation.items.find((item: any) =>
            item.product_name === rec.item_name ||
            item.product_name?.includes(rec.item_name) ||
            rec.item_name?.includes(item.product_name)
          );
          if (quotationItem) {
            console.log('  ✓ 找到报价明细项:', quotationItem.product_name);
          }
        }

        const enhanced = {
          ...rec,
          product_id: rfqItem?.product_id || null,
          rfq_item_id: rfqItem?.id || null,
          best_quotation_id: supplierQuotation?.id || null,
          best_quotation_item_id: quotationItem?.id || null,
          best_price: rec.unit_price || quotationItem?.unit_price || 0,
        };

        console.log('  增强后的数据:', {
          product_id: enhanced.product_id,
          rfq_item_id: enhanced.rfq_item_id,
          best_quotation_id: enhanced.best_quotation_id,
        });

        return enhanced;
      });
      
      console.log('\n✅ AI推荐数据增强完成');
    }

    // 保存AI分析结果到数据库
    try {
      const analysisWithMetadata = {
        ...aiAnalysis,
        analysis_metadata: {
          model: process.env.AI_MODEL || 'deepseek-chat',
          analyzed_at: new Date().toISOString(),
          version: 'v1.0',
          quotations_count: quotationsWithItems.length,
        }
      };

      const { error: updateError } = await supabase
        .from('rfqs')
        .update({
          ai_analysis: analysisWithMetadata,
          ai_analyzed_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (updateError) {
        console.error('保存AI分析结果失败:', updateError);
        // 不中断返回，只记录错误
      } else {
        console.log('✅ AI分析结果已保存到数据库');
      }
    } catch (saveError) {
      console.error('保存AI分析结果异常:', saveError);
      // 不中断返回
    }

    return NextResponse.json({
      success: true,
      analysis: aiAnalysis,
    });

  } catch (error: any) {
    console.error('Error analyzing quotations:', error);
    return NextResponse.json(
      { 
        error: 'Failed to analyze quotations',
        details: error.message || String(error),
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}

async function analyzeQuotationsWithAI(supabase: any, data: any) {
  const AI_API_KEY = process.env.AI_API_KEY;
  let AI_BASE_URL = process.env.AI_BASE_URL || 'https://api.deepseek.com/v1';
  let AI_MODEL = process.env.AI_MODEL || 'deepseek-chat';
  let AI_TEMPERATURE = 0.3;
  let AI_MAX_TOKENS = 4000;

  if (!AI_API_KEY) {
    throw new Error('AI_API_KEY is not configured. Please add it to your .env.local file');
  }

  // 尝试从数据库加载提示词配置
  let systemPrompt = '';
  let userPromptTemplate = '';
  let useConfiguredPrompt = false;

  try {
    const { data: agentData, error: agentError } = await supabase
      .from('ai_agents')
      .select(`
        *,
        agent_prompts (
          system_prompt,
          user_prompt_template,
          is_active
        )
      `)
      .eq('name', 'rfq_quotation_analysis')
      .eq('status', 'active')
      .single();

    if (!agentError && agentData) {
      // 获取活跃的提示词
      const activePrompt = agentData.agent_prompts?.find((p: any) => p.is_active);
      
      if (activePrompt) {
        systemPrompt = activePrompt.system_prompt;
        userPromptTemplate = activePrompt.user_prompt_template;
        useConfiguredPrompt = true;
        
        // 使用Agent配置的AI参数
        AI_BASE_URL = process.env.AI_BASE_URL || 'https://api.deepseek.com/v1';
        AI_MODEL = agentData.ai_model || AI_MODEL;
        AI_TEMPERATURE = agentData.ai_temperature || AI_TEMPERATURE;
        AI_MAX_TOKENS = agentData.ai_max_tokens || AI_MAX_TOKENS;
        
        console.log('使用数据库配置的提示词');
      }
    }
  } catch (error) {
    console.warn('从数据库加载提示词失败，将使用默认提示词:', error);
  }

  // 如果没有从数据库加载到提示词，使用默认提示词
  if (!useConfiguredPrompt) {
    console.log('使用代码中的默认提示词');
    systemPrompt = `你是一个专业的采购分析专家。你的任务是分析多个供应商的报价，并提供最优的采购建议。

分析时请考虑以下因素：
1. 价格优势：单价、总价
2. 交货时间：lead time
3. 付款条件：payment terms
4. 运输条款：shipping terms
5. 供应商综合评价

对于每个产品，请推荐最优供应商，并说明理由。
如果不同产品有不同的最优供应商（比如A供应商的产品1价格更低，B供应商的产品2价格更低），请分别指出。

请以JSON格式返回分析结果，结构如下：
{
  "overall_recommendation": {
    "best_supplier_id": "供应商ID",
    "best_supplier_name": "供应商名称",
    "reason": "选择理由"
  },
  "item_recommendations": [
    {
      "item_name": "产品名称",
      "best_supplier_id": "供应商ID",
      "best_supplier_name": "供应商名称",
      "unit_price": 单价,
      "reason": "选择理由",
      "alternatives": [
        {
          "supplier_id": "其他供应商ID",
          "supplier_name": "其他供应商名称",
          "unit_price": 单价,
          "note": "说明"
        }
      ]
    }
  ],
  "cost_analysis": {
    "recommended_plan_total": 推荐方案总价,
    "single_supplier_min_total": 单一供应商最低总价,
    "savings": 节省金额,
    "savings_percentage": 节省百分比
  },
  "risk_assessment": {
    "multi_supplier_complexity": "多供应商管理复杂度评估",
    "recommendation": "综合建议"
  }
}`;
  }

  // 构建用户提示词
  let userPrompt = '';
  
  if (useConfiguredPrompt && userPromptTemplate) {
    // 使用模板并替换变量
    const rfqItemsText = data.rfq_items.map((item: any, index: number) => `
${index + 1}. ${item.product_name}
   - SKU: ${item.sku || item.part_number || 'N/A'}
   - 数量: ${item.quantity} ${item.unit}
   - 描述: ${item.description || 'N/A'}
`).join('\n');

    const quotationsText = data.quotations.map((q: any, index: number) => `
供应商 ${index + 1}: ${q.supplier_name} (ID: ${q.supplier_id})
- 总价: ${q.quotation.total_price} ${q.quotation.currency}
- 交货时间: ${q.quotation.lead_time_days || 'N/A'} 天
- 付款条件: ${q.quotation.payment_terms || 'N/A'}
- 运输条款: ${q.quotation.shipping_terms || q.quotation.incoterm || 'N/A'}

产品明细：
${q.quotation.items.map((item: any, itemIndex: number) => `
  ${itemIndex + 1}. ${item.product_name}
     - 数量: ${item.quantity} ${item.unit}
     - 单价: ${item.unit_price} ${q.quotation.currency}
     - 小计: ${item.total_price} ${q.quotation.currency}
     - 交货时间: ${item.lead_time_days || 'N/A'} 天
     ${item.notes ? `- 备注: ${item.notes}` : ''}
`).join('\n')}
`).join('\n---\n');

    // 替换模板变量
    userPrompt = userPromptTemplate
      .replace('{{rfq_number}}', data.rfq_number)
      .replace('{{rfq_items}}', rfqItemsText)
      .replace('{{quotations}}', quotationsText);
  } else {
    // 使用默认格式
    userPrompt = `请分析以下RFQ的供应商报价：

RFQ编号: ${data.rfq_number}

需求产品：
${data.rfq_items.map((item: any, index: number) => `
${index + 1}. ${item.product_name}
   - SKU: ${item.sku || item.part_number || 'N/A'}
   - 数量: ${item.quantity} ${item.unit}
   - 描述: ${item.description || 'N/A'}
`).join('\n')}

供应商报价：
${data.quotations.map((q: any, index: number) => `
供应商 ${index + 1}: ${q.supplier_name} (ID: ${q.supplier_id})
- 总价: ${q.quotation.total_price} ${q.quotation.currency}
- 交货时间: ${q.quotation.lead_time_days || 'N/A'} 天
- 付款条件: ${q.quotation.payment_terms || 'N/A'}
- 运输条款: ${q.quotation.shipping_terms || q.quotation.incoterm || 'N/A'}

产品明细：
${q.quotation.items.map((item: any, itemIndex: number) => `
  ${itemIndex + 1}. ${item.product_name}
     - 数量: ${item.quantity} ${item.unit}
     - 单价: ${item.unit_price} ${q.quotation.currency}
     - 小计: ${item.total_price} ${q.quotation.currency}
     - 交货时间: ${item.lead_time_days || 'N/A'} 天
     ${item.notes ? `- 备注: ${item.notes}` : ''}
`).join('\n')}
`).join('\n---\n')}

请提供详细的分析和建议。`;
  }

  try {
    const response = await fetch(`${AI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: AI_TEMPERATURE,
        max_tokens: AI_MAX_TOKENS,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`DeepSeek API error: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    const content = result.choices[0]?.message?.content;

    if (!content) {
      throw new Error('No content in AI response');
    }

    return JSON.parse(content);

  } catch (error) {
    console.error('AI Analysis Error:', error);
    throw error;
  }
}
