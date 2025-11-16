import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// GET /api/projects - 获取项目列表
export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    
    const search = searchParams.get('search');
    const limit = searchParams.get('limit');
    const offset = searchParams.get('offset');
    
    let query = supabase
      .from('projects')
      .select('id, project_number, name, customer_name, status, stage, probability, expected_close_date, notes, created_at')
      .order('created_at', { ascending: false });
    
    // 如果有搜索参数，添加搜索条件
    if (search) {
      query = query.or(
        `name.ilike.%${search}%,customer_name.ilike.%${search}%,project_number.ilike.%${search}%`
      );
    }
    
    // 如果有分页参数，添加分页
    if (limit) {
      const limitNum = parseInt(limit as string);
      const offsetNum = parseInt(offset as string) || 0;
      query = query.range(offsetNum, offsetNum + limitNum - 1);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    
    return NextResponse.json(data || []);
  } catch (error: any) {
    console.error('Error fetching projects:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}