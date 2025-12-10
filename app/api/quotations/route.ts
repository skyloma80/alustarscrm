import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { initializeQuotationDirectory } from '@/lib/utils/business-directory-hooks';

// GET /api/quotations - Get all quotations with filters
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    
    const projectId = searchParams.get('project_id');
    const customerId = searchParams.get('customer_id');
    const status = searchParams.get('status');
    
    let query = supabase
      .from('quotations')
      .select(`
        *,
        projects:project_id (
          id,
          project_number,
          name
        ),
        customers:customer_id (
          id,
          name
        ),
        quotation_items (
          *
        )
      `)
      .order('created_at', { ascending: false });

    // Apply filters
    if (projectId) {
      query = query.eq('project_id', projectId);
    }
    if (customerId) {
      query = query.eq('customer_id', customerId);
    }
    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error: any) {
    console.error('Error fetching quotations:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/quotations - Create new quotation
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    
    // Generate quotation number if not provided
    let quotationNumber = body.quotation_number;
    if (!quotationNumber) {
      const { data: lastQuotation } = await supabase
        .from('quotations')
        .select('quotation_number')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      
      let nextNum = 1;
      if (lastQuotation?.quotation_number) {
        const match = lastQuotation.quotation_number.match(/QTN-(\d+)/);
        if (match) {
          nextNum = parseInt(match[1]) + 1;
        }
      }
      quotationNumber = `QTN-${String(nextNum).padStart(6, '0')}`;
    }

    // Calculate expired_at if validity_days is provided
    let expiredAt = null;
    if (body.validity_days) {
      const expiredDate = new Date();
      expiredDate.setDate(expiredDate.getDate() + body.validity_days);
      expiredAt = expiredDate.toISOString();
    }

    // Prepare quotation data
    const quotationData: any = {
      quotation_number: quotationNumber,
      project_id: body.project_id || null,
      customer_id: body.customer_id,
      customer_name: body.customer_name,
      version: body.version || 1,
      status: body.status || 'Draft',
      currency: body.currency || 'USD',
      exchange_rate: body.exchange_rate || 1.0,
      incoterm: body.incoterm || 'FOB',
      port_of_loading: body.port_of_loading,
      port_of_destination: body.port_of_destination,
      shipping_method: body.shipping_method,
      payment_term: body.payment_term || 'T/T',
      validity_days: body.validity_days || 30,
      delivery_days: body.delivery_days || 30,
      total_amount: body.total_amount || 0,
      discount: body.discount || 0,
      final_amount: body.final_amount || 0,
      notes: body.notes,
      terms_and_conditions: body.terms_and_conditions,
      prepared_by: user.id,
      expired_at: expiredAt,
      sent_at: body.status === 'Sent' ? new Date().toISOString() : null,
    };

    // Insert quotation
    const { data: quotation, error: quotationError } = await supabase
      .from('quotations')
      .insert(quotationData)
      .select()
      .single();

    if (quotationError) throw quotationError;

    // 📁 初始化报价单目录（新文件管理系统）
    try {
      // 查询项目和客户信息
      const { data: projectInfo } = await supabase
        .from('projects')
        .select(`
          name,
          customers!inner (
            name
          )
        `)
        .eq('id', body.project_id)
        .single()
      
      if (projectInfo && projectInfo.customers) {
        const customerName = (projectInfo.customers as any).name
        await initializeQuotationDirectory(
          customerName,
          projectInfo.name,
          quotationNumber
        )
        console.log(`📁 报价单目录已创建: ${customerName}/${projectInfo.name}/quotations/${quotationNumber}`)
      }
    } catch (dirError) {
      console.error('⚠️ 创建报价单目录失败:', dirError)
      // 不影响报价单创建流程
    }

    // Insert quotation items if provided
    if (body.items && Array.isArray(body.items) && body.items.length > 0) {
      const items = body.items.map((item: any, index: number) => ({
        quotation_id: quotation.id,
        product_id: item.product_id || null,
        product_name: item.product_name,
        product_name_cn: item.product_name_cn,
        description: item.description,
        specs: item.specs || null,
        quantity: item.quantity,
        unit: item.unit || 'pcs',
        unit_price: item.unit_price,
        total_price: item.total_price || (item.quantity * item.unit_price),
        notes: item.notes,
        sort_order: item.sort_order !== undefined ? item.sort_order : index,
      }));

      const { error: itemsError } = await supabase
        .from('quotation_items')
        .insert(items);

      if (itemsError) throw itemsError;
    }

    // Fetch complete quotation with items
    const { data: completeQuotation, error: fetchError } = await supabase
      .from('quotations')
      .select(`
        *,
        quotation_items (
          *
        )
      `)
      .eq('id', quotation.id)
      .single();

    if (fetchError) throw fetchError;

    return NextResponse.json(completeQuotation, { status: 201 });
  } catch (error: any) {
    console.error('Error creating quotation:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

