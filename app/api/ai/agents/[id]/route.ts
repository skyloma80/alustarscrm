import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// 获取单个Agent详情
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

    // 获取Agent基本信息
    const { data: agent, error: agentError } = await supabase
      .from('ai_agents')
      .select('*')
      .eq('id', agentId)
      .single();

    if (agentError || !agent) {
      return NextResponse.json({ error: 'Agent不存在' }, { status: 404 });
    }

    // 获取Agent的提示词
    const { data: prompts, error: promptsError } = await supabase
      .from('agent_prompts')
      .select('*')
      .eq('agent_id', agentId)
      .order('created_at', { ascending: false });

    // 获取执行统计
    const { data: stats } = await supabase
      .rpc('get_agent_stats', { agent_uuid: agentId });

    // 获取最近的执行记录
    const { data: executions, error: executionsError } = await supabase
      .from('agent_executions')
      .select('*')
      .eq('agent_id', agentId)
      .order('executed_at', { ascending: false })
      .limit(10);

    return NextResponse.json({
      success: true,
      data: {
        agent,
        prompts: prompts || [],
        stats: stats || {},
        recent_executions: executions || []
      }
    });

  } catch (error) {
    console.error('服务器错误:', error);
    return NextResponse.json({
      error: '服务器内部错误',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}

// 更新Agent配置
export async function PUT(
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
      display_name,
      description,
      ai_provider,
      ai_model,
      ai_temperature,
      ai_max_tokens,
      status
    } = body;

    // 更新Agent
    const { data: updatedAgent, error: updateError } = await supabase
      .from('ai_agents')
      .update({
        display_name,
        description,
        ai_provider,
        ai_model,
        ai_temperature,
        ai_max_tokens,
        status,
        updated_at: new Date().toISOString()
      })
      .eq('id', agentId)
      .select()
      .single();

    if (updateError) {
      console.error('更新Agent失败:', updateError);
      return NextResponse.json({ error: '更新Agent失败' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      data: updatedAgent
    });

  } catch (error) {
    console.error('服务器错误:', error);
    return NextResponse.json({
      error: '服务器内部错误',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}

// 删除Agent
export async function DELETE(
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

    // 检查Agent是否存在
    const { data: agent, error: checkError } = await supabase
      .from('ai_agents')
      .select('id, name')
      .eq('id', agentId)
      .single();

    if (checkError || !agent) {
      return NextResponse.json({ error: 'Agent不存在' }, { status: 404 });
    }

    // 删除Agent（级联删除会自动删除相关的提示词和执行记录）
    const { error: deleteError } = await supabase
      .from('ai_agents')
      .delete()
      .eq('id', agentId);

    if (deleteError) {
      console.error('删除Agent失败:', deleteError);
      return NextResponse.json({ error: '删除Agent失败' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `Agent "${agent.name}" 已删除`
    });

  } catch (error) {
    console.error('服务器错误:', error);
    return NextResponse.json({
      error: '服务器内部错误',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}
