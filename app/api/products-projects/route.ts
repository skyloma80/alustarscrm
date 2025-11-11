import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// POST /api/products-projects - 添加产品到项目（多对多关联）
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { product_id, project_id, notes } = body;

    if (!product_id || !project_id) {
      return NextResponse.json(
        { error: 'product_id and project_id are required' },
        { status: 400 }
      );
    }

    // 创建关联
    const { data, error } = await supabase
      .from('products_projects')
      .insert({
        product_id,
        project_id,
        added_by: user.id,
        notes,
      })
      .select()
      .single();

    if (error) {
      // 如果是唯一约束冲突（产品已在项目中），返回友好错误
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'Product already exists in this project' },
          { status: 409 }
        );
      }
      throw error;
    }

    return NextResponse.json(data, { status: 201 });
  } catch (error: any) {
    console.error('Error adding product to project:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/products-projects?product_id=xxx&project_id=xxx
// 从项目中移除产品
export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    
    const product_id = searchParams.get('product_id');
    const project_id = searchParams.get('project_id');

    if (!product_id || !project_id) {
      return NextResponse.json(
        { error: 'product_id and project_id are required' },
        { status: 400 }
      );
    }

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { error } = await supabase
      .from('products_projects')
      .delete()
      .eq('product_id', product_id)
      .eq('project_id', project_id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error removing product from project:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
