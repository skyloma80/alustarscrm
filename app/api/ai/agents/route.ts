import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// 获取Agent列表
export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    // 检查用户认证
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    let query = supabase
      .from('ai_agents')
      .select(`
        *,
        agent_prompts!inner(
          id,
          version,
          is_active,
          success_rate,
          avg_response_time,
          quality_score
        )
      `)
      .eq('agent_prompts.is_active', true)
      .order('created_at', { ascending: false });

    if (category) {
      query = query.eq('category', category);
    }

    const { data: agents, error } = await query;

    if (error) {
      console.error('获取Agent列表失败:', error);
      return NextResponse.json({ error: '获取Agent列表失败' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      data: agents || []
    });

  } catch (error) {
    console.error('服务器错误:', error);
    return NextResponse.json({
      error: '服务器内部错误',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}

// 创建新的Agent
export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    // 检查用户认证
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const body = await request.json();
    const {
      name,
      display_name,
      description,
      category,
      ai_provider,
      ai_model,
      ai_temperature,
      ai_max_tokens,
      system_prompt,
      user_prompt_template,
      prompt_variables
    } = body;

    // 验证必需字段
    if (!name || !display_name || !category) {
      return NextResponse.json({ 
        error: '缺少必需字段: name, display_name, category' 
      }, { status: 400 });
    }

    // 创建Agent
    const { data: newAgent, error: agentError } = await supabase
      .from('ai_agents')
      .insert({
        name,
        display_name,
        description,
        category,
        ai_provider: ai_provider || 'deepseek',
        ai_model: ai_model || 'deepseek-reasoner',
        ai_temperature: ai_temperature || 0.7,
        ai_max_tokens: ai_max_tokens || 4000,
        status: 'active',
        version: '1.0.0',
        created_by: user.id
      })
      .select()
      .single();

    if (agentError) {
      console.error('创建Agent失败:', agentError);
      return NextResponse.json({ error: '创建Agent失败' }, { status: 500 });
    }

    // 如果提供了提示词，创建默认提示词
    if (system_prompt || user_prompt_template) {
      const { error: promptError } = await supabase
        .from('agent_prompts')
        .insert({
          agent_id: newAgent.id,
          system_prompt: system_prompt || '你是一个专业的AI助手。',
          user_prompt_template: user_prompt_template || '请处理以下请求：{{user_input}}',
          prompt_variables: prompt_variables ? JSON.parse(prompt_variables) : [
            { name: 'user_input', description: '用户输入', required: true }
          ],
          version: '1.0.0',
          is_active: true
        });

      if (promptError) {
        console.error('创建默认提示词失败:', promptError);
      }
    }

    return NextResponse.json({
      success: true,
      data: newAgent
    });

  } catch (error) {
    console.error('服务器错误:', error);
    return NextResponse.json({
      error: '服务器内部错误',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}
