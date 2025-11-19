import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/quotations/drafts
 * 保存或更新报价草稿
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    // 验证用户
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const {
      project_id,
      customer_id,
      quotation_data,
      draft_name,
    } = body;

    if (!project_id) {
      return NextResponse.json(
        { error: 'project_id is required' },
        { status: 400 }
      );
    }

    // 检查是否已有草稿
    const { data: existingDraft } = await supabase
      .from('quotation_drafts')
      .select('id')
      .eq('project_id', project_id)
      .eq('created_by', user.id)
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    let result;
    
    if (existingDraft) {
      // 更新现有草稿
      const { data, error } = await supabase
        .from('quotation_drafts')
        .update({
          customer_id,
          quotation_data,
          draft_name,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingDraft.id)
        .select()
        .single();

      if (error) {
        console.error('Error updating draft:', error);
        return NextResponse.json(
          { error: 'Failed to update draft', details: error.message },
          { status: 500 }
        );
      }
      result = data;
    } else {
      // 创建新草稿
      const { data, error } = await supabase
        .from('quotation_drafts')
        .insert({
          project_id,
          customer_id,
          quotation_data,
          draft_name: draft_name || `草稿 - ${new Date().toLocaleDateString('zh-CN')}`,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating draft:', error);
        return NextResponse.json(
          { error: 'Failed to create draft', details: error.message },
          { status: 500 }
        );
      }
      result = data;
    }

    return NextResponse.json({
      success: true,
      message: existingDraft ? '草稿已更新' : '草稿已保存',
      draft: result,
    });
  } catch (error: any) {
    console.error('Error in drafts API:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * GET /api/quotations/drafts?project_id=xxx
 * 获取项目的报价草稿
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const project_id = searchParams.get('project_id');

    // 验证用户
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (!project_id) {
      return NextResponse.json(
        { error: 'project_id is required' },
        { status: 400 }
      );
    }

    // 获取最新的草稿
    const { data, error } = await supabase
      .from('quotation_drafts')
      .select(`
        *,
        project:projects (
          id,
          name,
          project_number
        ),
        customer:customers (
          id,
          name,
          name_cn
        )
      `)
      .eq('project_id', project_id)
      .eq('created_by', user.id)
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      // 没有草稿不算错误
      if (error.code === 'PGRST116') {
        return NextResponse.json({
          success: true,
          draft: null,
          message: 'No draft found',
        });
      }
      
      console.error('Error fetching draft:', error);
      return NextResponse.json(
        { error: 'Failed to fetch draft', details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      draft: data,
    });
  } catch (error: any) {
    console.error('Error in drafts GET API:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
