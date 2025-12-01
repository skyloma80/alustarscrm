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

    // 🔍 输出关键数据用于调试
    console.log('\n📦 RFQ 产品项:', rfqItems.map((item: any) => 
      `${item.product_name} (${item.quantity} ${item.unit || '件'})`
    ).join(', '));
    
    console.log('\n💰 供应商报价:');
    quotationsWithItems.forEach((q: any) => {
      console.log(`  ${q.suppliers?.name}: ${q.total_amount} ${q.currency}`);
      q.items?.forEach((item: any) => {
        console.log(`    - ${item.product_name}: ${item.unit_price} × ${item.quantity} = ${item.total_price}`);
      });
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

    // 🔍 输出 AI 分析结果摘要
    console.log('\n🤖 AI 分析结果:');
    console.log(`  推荐方案总价: ${aiAnalysis.cost_analysis?.recommended_plan_total}`);
    console.log(`  单一供应商最低: ${aiAnalysis.cost_analysis?.single_supplier_min_total}`);
    console.log(`  节省: ${aiAnalysis.cost_analysis?.savings} (${aiAnalysis.cost_analysis?.savings_percentage}%)`);
    if (aiAnalysis.item_recommendations) {
      console.log('  产品推荐:');
      aiAnalysis.item_recommendations.forEach((rec: any) => {
        console.log(`    - ${rec.item_name}: ${rec.best_supplier_name} (¥${rec.unit_price})`);
      });
    }

    // 增强 item_recommendations，添加缺失的字段
    if (aiAnalysis.item_recommendations) {
      aiAnalysis.item_recommendations = aiAnalysis.item_recommendations.map((rec: any) => {
        // 根据产品名称找到对应的RFQ产品项
        const rfqItem = rfqItems.find((item: any) => 
          item.product_name === rec.item_name || 
          item.product_name?.includes(rec.item_name) ||
          rec.item_name?.includes(item.product_name)
        );

        // 找到推荐的供应商报价
        const supplierQuotation = quotationsWithItems.find((q: any) => 
          q.supplier_id === rec.best_supplier_id
        );

        // 找到该供应商报价中对应的产品项
        let quotationItem = null;
        if (supplierQuotation?.items) {
          quotationItem = supplierQuotation.items.find((item: any) =>
            item.product_name === rec.item_name ||
            item.product_name?.includes(rec.item_name) ||
            rec.item_name?.includes(item.product_name)
          );
        }

        return {
          ...rec,
          product_id: rfqItem?.product_id || null,
          rfq_item_id: rfqItem?.id || null,
          best_quotation_id: supplierQuotation?.id || null,
          best_quotation_item_id: quotationItem?.id || null,
          best_price: rec.unit_price || quotationItem?.unit_price || 0,
        };
      });
      
      console.log('✅ AI 推荐数据已增强');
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
    finalPrompt = `你是一个专业的采购分析师，擅长比较供应商报价并提供最优采购建议。

# 分析以下RFQ报价：

RFQ编号：{{rfq_number}}
RFQ标题：{{rfq_title}}

## 产品清单：
{{rfq_items}}

## 供应商报价：
{{quotations}}

# 分析要求：
1. 为每个产品推荐最优供应商（综合考虑价格、交期、质量）
2. 如果不同产品的最优供应商不同，推荐混合采购方案
3. **计算推荐方案的总成本**：将每个产品的（推荐单价 × 数量）相加得到总价
4. 计算单一供应商方案的最低总价，并计算节省金额
5. 评估多供应商采购的风险

# 成本计算示例：
假设有2个产品：
- 产品A：100件，供应商1报价10元/件，供应商2报价8元/件 → 推荐供应商2，小计=8×100=800
- 产品B：50件，供应商1报价20元/件，供应商2报价25元/件 → 推荐供应商1，小计=20×50=1000
- **推荐方案总价** = 800 + 1000 = 1800
- 单一供应商最低总价 = min(供应商1总价, 供应商2总价)
- 节省金额 = 单一供应商最低总价 - 推荐方案总价

# 输出JSON格式：
{
  "overall_recommendation": {
    "best_supplier_id": "供应商ID或mixed（从输入中获取）",
    "best_supplier_name": "供应商名称或混合采购方案",
    "reason": "选择理由"
  },
  "item_recommendations": [
    {
      "item_name": "产品名称",
      "rfq_item_id": "RFQ产品项ID（从输入中获取）",
      "sku": "SKU（从输入中获取）",
      "best_supplier_id": "最优供应商ID（从输入中获取）",
      "best_supplier_name": "最优供应商名称",
      "best_quotation_id": "最优报价单ID（从输入中获取）",
      "best_quotation_item_id": "最优报价项ID（从输入中获取）",
      "unit_price": 最优单价数字,
      "quantity": 采购数量,
      "subtotal": 小计金额（单价×数量）,
      "reason": "选择理由",
      "alternatives": []
    }
  ],
  "cost_analysis": {
    "recommended_plan_total": 推荐方案总价（所有产品小计之和）,
    "single_supplier_min_total": 单一供应商最低总价,
    "savings": 节省金额,
    "savings_percentage": 节省百分比
  },
  "risk_assessment": {
    "multi_supplier_complexity": "多供应商管理复杂度评估",
    "recommendation": "综合建议"
  }
}

**重要约束：**
1. 所有ID字段（supplier_id, rfq_item_id, quotation_id等）必须从输入数据中原样复制，不要创造或翻译！
2. 所有价格必须从输入数据中原样复制，不要更改或计算错误！
3. recommended_plan_total 必须等于所有 item_recommendations 中 subtotal 的总和！`;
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
  
  console.log('📝 提示词长度:', processedPrompt.length, '字符');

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
