import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/quotations/[id] - Get single quotation details
export async function GET(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const params = await context.params;
  const id = params.id;
  
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('quotations')
      .select(`
        *,
        projects:project_id (
          id,
          project_number,
          name,
          customer_id,
          customer_name
        ),
        customers:customer_id (
          id,
          name,
          email,
          phone
        ),
        quotation_items (
          *
        )
      `)
      .eq('id', id)
      .single();

    if (error) throw error;

    if (!data) {
      return NextResponse.json({ error: 'Quotation not found' }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error fetching quotation:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT /api/quotations/[id] - Update quotation
export async function PUT(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const params = await context.params;
  const id = params.id;
  
  try {
    const supabase = await createClient();
    const body = await request.json();

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check quotation status - only Draft can be edited
    const { data: existingQuotation, error: fetchError } = await supabase
      .from('quotations')
      .select('status')
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    if (!existingQuotation) {
      return NextResponse.json({ error: 'Quotation not found' }, { status: 404 });
    }

    if (existingQuotation.status !== 'Draft') {
      return NextResponse.json(
        { error: 'Only Draft quotations can be edited' },
        { status: 400 }
      );
    }

    // Calculate expired_at if validity_days is provided
    let expiredAt = null;
    if (body.validity_days) {
      const expiredDate = new Date();
      expiredDate.setDate(expiredDate.getDate() + body.validity_days);
      expiredAt = expiredDate.toISOString();
    }

    // Prepare update data
    const updateData: any = {
      ...body,
      updated_at: new Date().toISOString(),
    };

    // Remove items from update data (handled separately)
    delete updateData.items;

    // Update expired_at if validity_days changed
    if (body.validity_days !== undefined) {
      updateData.expired_at = expiredAt;
    }

    // Update sent_at if status changed to Sent
    if (body.status === 'Sent' && existingQuotation.status !== 'Sent') {
      updateData.sent_at = new Date().toISOString();
    }

    // Update quotation
    const { data: quotation, error: updateError } = await supabase
      .from('quotations')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (updateError) throw updateError;

    // Update quotation items if provided
    if (body.items && Array.isArray(body.items)) {
      // Delete existing items
      const { error: deleteItemsError } = await supabase
        .from('quotation_items')
        .delete()
        .eq('quotation_id', id);

      if (deleteItemsError) throw deleteItemsError;

      // Insert new items
      if (body.items.length > 0) {
        const items = body.items.map((item: any, index: number) => ({
          quotation_id: id,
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
    }

    // Fetch complete quotation with items
    const { data: completeQuotation, error: fetchCompleteError } = await supabase
      .from('quotations')
      .select(`
        *,
        quotation_items (
          *
        )
      `)
      .eq('id', id)
      .single();

    if (fetchCompleteError) throw fetchCompleteError;

    return NextResponse.json(completeQuotation);
  } catch (error: any) {
    console.error('Error updating quotation:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/quotations/[id] - Delete quotation
export async function DELETE(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const params = await context.params;
  const id = params.id;
  
  try {
    const supabase = await createClient();

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check quotation status - only Draft can be deleted
    const { data: existingQuotation, error: fetchError } = await supabase
      .from('quotations')
      .select('status')
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    if (!existingQuotation) {
      return NextResponse.json({ error: 'Quotation not found' }, { status: 404 });
    }

    if (existingQuotation.status !== 'Draft') {
      return NextResponse.json(
        { error: 'Only Draft quotations can be deleted' },
        { status: 400 }
      );
    }

    // Delete quotation items (cascade delete should handle this, but for safety)
    const { error: itemsError } = await supabase
      .from('quotation_items')
      .delete()
      .eq('quotation_id', id);

    if (itemsError) throw itemsError;

    // Delete quotation
    const { error } = await supabase
      .from('quotations')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting quotation:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

