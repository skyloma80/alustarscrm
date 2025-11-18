import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { incoterm } = await request.json();

    const supabase = await createClient();

    // 先尝试通过ID查询，如果失败再通过project_number查询
    let project = await supabase
      .from("projects")
      .select("*, customer:customers(*)")
      .eq("id", id)
      .single();

    // 如果通过ID查询失败，尝试通过project_number查询
    if (project.error) {
      project = await supabase
        .from("projects")
        .select("*, customer:customers(*)")
        .eq("project_number", id)
        .single();
    }

    if (project.error || !project.data) {
      throw new Error("获取项目信息失败: " + project.error?.message);
    }

    const projectData = project.data;

    // 获取产品信息（从采购计划）
    const { data: procurementItems } = await supabase
      .from("procurement_plan_items")
      .select(`
        *,
        product:products(name, name_cn, weight, volume, hs_code)
      `)
      .eq("project_id", projectData.id);

    // 计算总重量和体积
    const totalWeight = procurementItems?.reduce(
      (sum, item) => sum + (item.product?.weight || 0) * item.quantity,
      0
    ) || 0;

    const totalVolume = procurementItems?.reduce(
      (sum, item) => sum + (item.product?.volume || 0) * item.quantity,
      0
    ) || 0;

    const totalValue = procurementItems?.reduce(
      (sum, item) => sum + item.quantity * item.unit_price,
      0
    ) || 0;

    // 获取AI Agent配置
    const { data: agent } = await supabase
      .from("ai_agents")
      .select("id, ai_model, ai_temperature, ai_max_tokens")
      .eq("name", "cost_budget_analyzer")
      .eq("status", "active")
      .single();

    if (!agent) {
      throw new Error("费用预算分析AI Agent未配置");
    }

    // 获取活跃的提示词
    const { data: prompt } = await supabase
      .from("agent_prompts")
      .select("id, system_prompt, user_prompt_template")
      .eq("agent_id", agent.id)
      .eq("is_active", true)
      .single();

    if (!prompt) {
      throw new Error("AI Agent提示词未配置");
    }

    // 准备用户提示词数据
    const userPromptData = {
      incoterm: incoterm || "FOB",
      port_of_loading: projectData.port_of_loading || "深圳/蛇口",
      port_of_discharge: projectData.port_of_discharge || "未指定",
      shipping_method: projectData.shipping_method || "海运",
      container_type: "20GP",
      total_weight: totalWeight,
      total_volume: totalVolume,
      currency: "CNY",
      total_value: totalValue,
      product_category: "电子产品",
      historical_data: "暂无历史数据",
      exchange_rate: "7.2",
    };

    // 替换模板变量
    let userPrompt = prompt.user_prompt_template;
    Object.entries(userPromptData).forEach(([key, value]) => {
      const regex = new RegExp(`{{${key}}}`, "g");
      userPrompt = userPrompt.replace(regex, String(value));
    });

    // 调用AI API
    const aiResponse = await fetch(
      process.env.AI_BASE_URL || "https://api.deepseek.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.AI_API_KEY}`,
        },
        body: JSON.stringify({
          model: agent.ai_model || "deepseek-chat",
          messages: [
            { role: "system", content: prompt.system_prompt },
            { role: "user", content: userPrompt },
          ],
          temperature: agent.ai_temperature || 0.3,
          max_tokens: agent.ai_max_tokens || 4000,
        }),
      }
    );

    if (!aiResponse.ok) {
      const errorData = await aiResponse.json();
      throw new Error(`AI API调用失败: ${errorData.error?.message || aiResponse.statusText}`);
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("AI返回内容为空");
    }

    // 解析AI返回的JSON
    let result;
    try {
      // 移除可能的markdown代码块标记
      const cleanedContent = content
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
      result = JSON.parse(cleanedContent);
    } catch (parseError) {
      console.error("解析AI返回的JSON失败:", content);
      throw new Error("AI返回的数据格式错误");
    }

    // 记录执行日志
    await supabase.from("agent_executions").insert({
      agent_id: agent.id,
      prompt_id: prompt.id,
      execution_context: "cost_budget_analysis",
      input_data: userPromptData,
      ai_response: { raw: content },
      parsed_result: result,
      status: "completed",
      response_time: aiData.usage?.total_time || 0,
      token_usage: {
        prompt_tokens: aiData.usage?.prompt_tokens || 0,
        completion_tokens: aiData.usage?.completion_tokens || 0,
        total_tokens: aiData.usage?.total_tokens || 0,
      },
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("AI费用预算分析失败:", error);
    return NextResponse.json(
      {
        error: error.message || "AI费用预算分析失败",
        details: error.toString(),
      },
      { status: 500 }
    );
  }
}
