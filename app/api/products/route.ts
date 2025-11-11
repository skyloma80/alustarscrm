import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// GET /api/products - 获取产品列表
export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    
    const project_id = searchParams.get('project_id');
    const category_id = searchParams.get('category_id');
    const search = searchParams.get('search');
    const status = searchParams.get('status');

    let query = supabase
      .from('products')
      .select(`
        *,
        product_categories:category_id (
          id,
          name,
          name_cn
        )
      `)
      .order('created_at', { ascending: false });

    // 按项目筛选 - 使用多对多关系表
    if (project_id) {
      // 首先查询该项目关联的所有产品ID
      const { data: projectProducts } = await supabase
        .from('products_projects')
        .select('product_id')
        .eq('project_id', project_id);
      
      if (projectProducts && projectProducts.length > 0) {
        const productIds = projectProducts.map((pp: any) => pp.product_id);
        query = query.in('id', productIds);
      } else {
        // 如果项目没有关联的产品，返回空数组
        return NextResponse.json([]);
      }
    }

    // 按分类筛选
    if (category_id) {
      query = query.eq('category_id', category_id);
    }

    // 按状态筛选（默认只显示Active）
    if (status) {
      query = query.eq('status', status);
    } else {
      query = query.eq('status', 'Active');
    }

    // 搜索功能
    if (search) {
      query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%,part_number.ilike.%${search}%,name_cn.ilike.%${search}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error: any) {
    console.error('Error fetching products:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
