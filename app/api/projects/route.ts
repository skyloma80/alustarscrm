import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// GET /api/projects - 获取项目列表
export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    
    const customer_id = searchParams.get('customer_id');
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    let query = supabase
      .from('projects')
      .select('id, project_number, name, customer_id, customer_name, status, stage')
      .order('created_at', { ascending: false });

    // 按客户筛选
    if (customer_id) {
      query = query.eq('customer_id', customer_id);
    }

    // 按状态筛选
    if (status) {
      query = query.eq('status', status);
    }

    // 搜索功能
    if (search) {
      query = query.or(`name.ilike.%${search}%,project_number.ilike.%${search}%,customer_name.ilike.%${search}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error: any) {
    console.error('Error fetching projects:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
