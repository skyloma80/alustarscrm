import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// PUT /api/orders/[id]/invoices/[invoiceId] - 更新发票
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; invoiceId: string }> }
) {
  try {
    const supabase = await createClient()
    const { invoiceId } = await params
    const body = await request.json()

    const { data: invoice, error: fetchError } = await supabase
      .from('invoices')
      .select('status')
      .eq('id', invoiceId)
      .single()

    if (fetchError) {
      return NextResponse.json({ error: '发票不存在' }, { status: 404 })
    }

    // 已确认的发票不能修改
    if (invoice.status === 'confirmed') {
      return NextResponse.json({ error: '已确认的发票不能修改' }, { status: 400 })
    }

    const updateData: any = { updated_at: new Date().toISOString() }
    const allowedFields = [
      'invoice_date', 'due_date', 'customer_info', 'items',
      'subtotal', 'tax_amount', 'total_amount', 'currency',
      'payment_terms', 'incoterm', 'delivery_terms', 'notes', 'status'
    ]

    allowedFields.forEach(field => {
      if (body[field] !== undefined) {
        updateData[field] = body[field]
      }
    })

    const { data: updated, error } = await supabase
      .from('invoices')
      .update(updateData)
      .eq('id', invoiceId)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, invoice: updated })
  } catch (error) {
    console.error('更新发票失败:', error)
    return NextResponse.json({ error: '更新发票失败' }, { status: 500 })
  }
}

// DELETE /api/orders/[id]/invoices/[invoiceId] - 删除发票
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; invoiceId: string }> }
) {
  try {
    const supabase = await createClient()
    const { invoiceId } = await params

    const { data: invoice, error: fetchError } = await supabase
      .from('invoices')
      .select('status')
      .eq('id', invoiceId)
      .single()

    if (fetchError) {
      return NextResponse.json({ error: '发票不存在' }, { status: 404 })
    }

    if (['sent', 'confirmed'].includes(invoice.status)) {
      return NextResponse.json({ error: '已发送或已确认的发票不能删除' }, { status: 400 })
    }

    const { error } = await supabase
      .from('invoices')
      .delete()
      .eq('id', invoiceId)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('删除发票失败:', error)
    return NextResponse.json({ error: '删除发票失败' }, { status: 500 })
  }
}
