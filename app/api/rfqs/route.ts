import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// GET /api/rfqs - 获取RFQ列表
export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    
    const project_id = searchParams.get('project_id');
    const status = searchParams.get('status');

    let query = supabase
      .from('rfq_records')
      .select(`
        *,
        projects:project_id (
          project_number,
          name,
          customer_name
        )
      `)
      .order('created_at', { ascending: false });

    if (project_id) {
      query = query.eq('project_id', project_id);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error fetching RFQs:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/rfqs - 创建新RFQ
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 生成RFQ编号
    const { data: lastRfq } = await supabase
      .from('rfq_records')
      .select('rfq_number')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    let rfqNumber = 'RFQ-' + new Date().getFullYear() + '-' + String(new Date().getMonth() + 1).padStart(2, '0') + '-001';
    
    if (lastRfq?.rfq_number) {
      const match = lastRfq.rfq_number.match(/RFQ-(\d{4})-(\d{2})-(\d{3})/);
      if (match) {
        const [, year, month, num] = match;
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth() + 1;
        
        if (parseInt(year) === currentYear && parseInt(month) === currentMonth) {
          const nextNum = String(parseInt(num) + 1).padStart(3, '0');
          rfqNumber = `RFQ-${year}-${month}-${nextNum}`;
        }
      }
    }

    // 创建RFQ记录
    const rfqData = {
      project_id: body.project_id,
      rfq_number: rfqNumber,
      issue_date: body.issue_date || new Date().toISOString().split('T')[0],
      response_deadline: body.response_deadline,
      required_by_date: body.required_by_date,
      items: body.items,
      currency: body.currency || 'USD',
      incoterm: body.incoterm,
      port_of_loading: body.port_of_loading,
      port_of_destination: body.port_of_destination,
      special_instructions: body.special_instructions,
      attachments: body.attachments || [],
      status: body.status || 'Draft',
      sent_by: user.id,
      sent_at: body.status === 'Sent' ? new Date().toISOString() : null,
    };

    const { data: rfq, error: rfqError } = await supabase
      .from('rfq_records')
      .insert(rfqData)
      .select()
      .single();

    if (rfqError) throw rfqError;

    // 如果选择了供应商，创建供应商记录
    if (body.supplier_ids && body.supplier_ids.length > 0) {
      const supplierRecords = body.supplier_ids.map((supplierId: string) => ({
        rfq_id: rfq.id,
        supplier_id: supplierId,
        send_status: body.status === 'Sent' ? 'Sent' : 'Pending',
        sent_at: body.status === 'Sent' ? new Date().toISOString() : null,
      }));

      const { error: supplierError } = await supabase
        .from('rfq_supplier_records')
        .insert(supplierRecords);

      if (supplierError) throw supplierError;
    }

    return NextResponse.json(rfq, { status: 201 });
  } catch (error: any) {
    console.error('Error creating RFQ:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
