import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// 获取Agent的提示词列表
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const resolvedParams = await params;
    const agentId = resolvedParams.id;

    // 获取Agent的所有提示词
    const { data: prompts, error } = await supabase
      .from('agent_prompts')
      .select('*')
      .eq('agent_id', agentId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('获取提示词失败:', error);
      return NextResponse.json({ error: '获取提示词失败' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      data: prompts || []
    });

  } catch (error) {
    console.error('服务器错误:', error);
    return NextResponse.json({
      error: '服务器内部错误',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}

// 创建新的提示词版本
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const resolvedParams = await params;
    const agentId = resolvedParams.id;
    const body = await request.json();

    const {
      system_prompt,
      user_prompt_template,
      prompt_variables,
      version,
      set_as_active = false
    } = body;

    // 验证必需字段
    if (!system_prompt || !user_prompt_template) {
      return NextResponse.json({ 
        error: '缺少必需字段: system_prompt, user_prompt_template' 
      }, { status: 400 });
    }

    // 如果设为活跃，先将其他版本设为非活跃
    if (set_as_active) {
      await supabase
        .from('agent_prompts')
        .update({ is_active: false })
        .eq('agent_id', agentId);
    }

    // 创建新的提示词版本
    const { data: newPrompt, error: createError } = await supabase
      .from('agent_prompts')
      .insert({
        agent_id: agentId,
        system_prompt,
        user_prompt_template,
        prompt_variables: Array.isArray(prompt_variables) ? prompt_variables : [],
        version: version || `${Date.now()}`,
        is_active: set_as_active,
        success_rate: 0,
        avg_response_time: 0,
        quality_score: 0
      })
      .select()
      .single();

    if (createError) {
      console.error('创建提示词失败:', createError);
      return NextResponse.json({ error: '创建提示词失败' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      data: newPrompt
    });

  } catch (error) {
    console.error('服务器错误:', error);
    return NextResponse.json({
      error: '服务器内部错误',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}
