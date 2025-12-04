import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/orders/[id]/customs - 获取报关记录
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params

    const { data: customs, error } = await supabase
      .from('customs_clearance')
      .select(`
        *,
        shipment:shipment_id(shipment_number, batch_number)
      `)
      .eq('order_id', id)
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ customs: customs || [] })
  } catch (error) {
    console.error('获取报关记录失败:', error)
    return NextResponse.json({ error: '获取失败' }, { status: 500 })
  }
}

// POST /api/orders/[id]/customs - 创建报关记录
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params
    const body = await request.json()

    const {
      shipment_id,
      clearance_type,
      customs_number,
      declaration_date,
      clearance_status,
      port_of_entry,
      items,
      total_declared_value,
      currency,
      duties_amount,
      taxes_amount,
      notes
    } = body

    if (!shipment_id || !clearance_type || !items) {
      return NextResponse.json({ error: '缺少必填字段' }, { status: 400 })
    }

    const { data: { user } } = await supabase.auth.getUser()

    const { data: customs, error } = await supabase
      .from('customs_clearance')
      .insert({
        order_id: id,
        shipment_id,
        clearance_type,
        customs_number,
        declaration_date,
        clearance_status: clearance_status || 'pending',
        port_of_entry,
        items,
        total_declared_value: parseFloat(total_declared_value || 0),
        currency: currency || 'USD',
        duties_amount: parseFloat(duties_amount || 0),
        taxes_amount: parseFloat(taxes_amount || 0),
        notes,
        created_by: user?.id
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, customs })
  } catch (error) {
    console.error('创建报关记录失败:', error)
    return NextResponse.json({ error: '创建失败' }, { status: 500 })
  }
}
