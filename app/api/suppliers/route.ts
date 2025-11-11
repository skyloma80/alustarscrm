import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// GET /api/suppliers - 获取供应商列表
export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    
    const project_id = searchParams.get('project_id');
    const is_active = searchParams.get('is_active');
    const search = searchParams.get('search');

    let query = supabase
      .from('suppliers')
      .select('*')
      .order('name', { ascending: true });

    // 只显示激活的供应商（默认）
    if (is_active !== 'false') {
      query = query.eq('is_active', true);
    }

    // 如果提供了项目ID，可以根据项目关联的供应商筛选
    // 这里暂时返回所有供应商，后续可以根据项目历史添加智能推荐

    // 搜索功能
    if (search) {
      query = query.or(`name.ilike.%${search}%,supplier_number.ilike.%${search}%,name_cn.ilike.%${search}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error: any) {
    console.error('Error fetching suppliers:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
