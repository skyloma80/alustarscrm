import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getRFQAgentConfig } from '@/lib/config/ai';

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

    // 获取供应商报价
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
      .eq('rfq_id', id);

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
      quotations_count: quotationsWithItems.length,
      has_agent_config: !!rfq.agent_config,
      agent_config_enabled: rfq.agent_config?.enabled
    });

    // 准备AI分析的数据
    const analysisData = {
      rfq_id: id,  // 传递 RFQ ID 用于加载配置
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
  // 加载 RFQ 的 AI 配置（优先使用 RFQ 自定义配置，否则使用全局配置）
  const aiConfig = await getRFQAgentConfig(data.rfq_id);
  
  console.log('🤖 AI 配置:', {
    model: aiConfig.model,
    temperature: aiConfig.temperature,
    max_tokens: aiConfig.max_tokens,
    has_custom_prompt: !!aiConfig.prompt
  });

  // 构建提示词
  let finalPrompt = '';
  
  if (aiConfig.prompt) {
    // 使用 RFQ 自定义提示词，并替换变量
    console.log('✅ 使用 RFQ 自定义提示词');
    finalPrompt = aiConfig.prompt;
  } else {
    // 使用默认提示词
    console.log('ℹ️ 使用默认提示词');
    finalPrompt = `你是一个专业的采购分析专家。你的任务是分析多个供应商的报价，并提供最优的采购建议。

# 分析以下RFQ报价：

RFQ编号：{{rfq_number}}

## 产品清单：
{{rfq_items}}

## 供应商报价：
{{quotations}}

# 分析要求：
1. 为每个产品推荐最优供应商（综合考虑价格、交期、质量）
2. 如果不同产品的最优供应商不同，推荐混合采购方案
3. 计算推荐方案的总成本和节省金额
4. 评估多供应商采购的风险

# 输出JSON格式：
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
      "unit_price": 单价数字,
      "reason": "选择理由",
      "alternatives": []
    }
  ],
  "cost_analysis": {
    "recommended_plan_total": 推荐方案总价数字,
    "single_supplier_min_total": 单一供应商最低总价数字,
    "savings": 节省金额数字,
    "savings_percentage": 节省百分比数字
  },
  "risk_assessment": {
    "multi_supplier_complexity": "多供应商管理复杂度评估",
    "recommendation": "综合建议"
  }
}`;
  }

  // 准备变量替换（精简格式）
  const rfqItemsText = data.rfq_items.map((item: any, index: number) => 
    `${index + 1}. ${item.product_name} (SKU: ${item.sku || 'N/A'}, 数量: ${item.quantity} ${item.unit})`
  ).join('\n');

  const quotationsText = data.quotations.map((q: any, index: number) => {
    const items = q.quotation.items.map((item: any, i: number) => 
      `  ${i + 1}. ${item.product_name}: ${item.unit_price} ${q.quotation.currency}/件 × ${item.quantity}`
    ).join('\n');
    return `${index + 1}. ${q.supplier_name} (ID: ${q.supplier_id}) - 总价: ${q.quotation.total_price} ${q.quotation.currency}\n${items}`;
  }).join('\n\n');

  // 替换提示词中的变量
  const processedPrompt = finalPrompt
    .replace(/{{rfq_number}}/g, data.rfq_number)
    .replace(/{{rfq_title}}/g, data.rfq_title || '')
    .replace(/{{rfq_items}}/g, rfqItemsText)
    .replace(/{{quotations}}/g, quotationsText);
  
  console.log('📝 最终提示词长度:', processedPrompt.length, '字符');

  try {
    const startTime = Date.now();
    console.log('⏱️ 开始调用 AI API...');
    
    const response = await fetch(`${aiConfig.base_url}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${aiConfig.api_key}`,
      },
      body: JSON.stringify({
        model: aiConfig.model,
        messages: [
          { role: 'user', content: processedPrompt },
        ],
        temperature: aiConfig.temperature,
        max_tokens: aiConfig.max_tokens,
        response_format: { type: 'json_object' },
      }),
    });
    
    const apiTime = Date.now() - startTime;
    console.log(`⏱️ AI API 响应时间: ${apiTime}ms (${(apiTime / 1000).toFixed(1)}秒)`);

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
