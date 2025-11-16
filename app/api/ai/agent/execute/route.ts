import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { AIAgentService } from '@/lib/services/ai-agent-service';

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
    const { agentName, context, variables } = body;

    if (!agentName || !context || !variables) {
      return NextResponse.json({ 
        error: '缺少必需参数: agentName, context, variables' 
      }, { status: 400 });
    }

    // 执行Agent
    const result = await AIAgentService.executeAgent({
      agentName,
      context,
      variables,
      userId: user.id
    });

    if (result.status === 'failed') {
      return NextResponse.json({
        success: false,
        error: result.error,
        executionId: result.id
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      data: {
        executionId: result.id,
        result: result.result,
        responseTime: result.responseTime,
        tokenUsage: result.tokenUsage,
        costEstimate: result.costEstimate
      }
    });

  } catch (error) {
    console.error('Agent执行失败:', error);
    return NextResponse.json({
      error: '服务器内部错误',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}

// 获取可用的Agent列表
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
    const category = searchParams.get('category') || undefined;

    const agents = await AIAgentService.getAgentsList(category);

    return NextResponse.json({
      success: true,
      data: agents
    });

  } catch (error) {
    console.error('获取Agent列表失败:', error);
    return NextResponse.json({
      error: '服务器内部错误',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}
