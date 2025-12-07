import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// GET /api/projects - 获取项目列表
export async function GET(request: Request) {
  const startTime = Date.now();
  try {
    console.log('⏱️ [Projects API] 开始处理请求');
    
    const clientStart = Date.now();
    const supabase = await createClient();
    console.log(`⏱️ [Projects API] createClient耗时: ${Date.now() - clientStart}ms`);
    
    const { searchParams } = new URL(request.url);
    
    const search = searchParams.get('search');
    const limit = searchParams.get('limit');
    const offset = searchParams.get('offset');
    
    // 默认限制100条，避免查询过多数据
    const limitNum = limit ? parseInt(limit as string) : 100;
    const offsetNum = offset ? parseInt(offset as string) : 0;
    
    let query = supabase
      .from('projects')
      .select('id, project_number, name, customer_name, status, stage, probability, expected_close_date, notes, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offsetNum, offsetNum + limitNum - 1);
    
    // 如果有搜索参数，添加搜索条件
    if (search) {
      query = query.or(
        `name.ilike.%${search}%,customer_name.ilike.%${search}%,project_number.ilike.%${search}%`
      );
    }
    
    const queryStart = Date.now();
    const { data, error, count } = await query;
    console.log(`⏱️ [Projects API] 数据库查询耗时: ${Date.now() - queryStart}ms`);
    
    if (error) throw error;
    
    console.log(`⏱️ [Projects API] 总耗时: ${Date.now() - startTime}ms, 返回${data?.length || 0}条记录`);
    
    return NextResponse.json({
      projects: data || [],
      total: count || 0,
      limit: limitNum,
      offset: offsetNum
    });
  } catch (error: any) {
    console.error('Error fetching projects:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}