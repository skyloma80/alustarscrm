import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/orders/[id]/shipments - 获取发货批次
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params

    const { data: shipments, error } = await supabase
      .from('shipments')
      .select('*')
      .eq('order_id', id)
      .order('batch_number')

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ shipments: shipments || [] })
  } catch (error) {
    console.error('获取发货批次失败:', error)
    return NextResponse.json({ error: '获取失败' }, { status: 500 })
  }
}

// POST /api/orders/[id]/shipments - 创建发货批次
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params
    const body = await request.json()

    const {
      items,
      transport_mode,
      shipment_date,
      estimated_delivery_date,
      // 海运信息
      carrier,
      vessel_name,
      voyage_number,
      container_number,
      container_type,
      seal_number,
      // 空运信息
      flight_number,
      awb_number,
      // 港口/机场
      port_of_loading,
      port_of_discharge,
      // 提单信息
      bl_number,
      bl_type,
      bl_date,
      // 货代信息
      freight_forwarder,
      booking_number,
      // 日期
      etd,
      atd,
      eta,
      ata,
      // 物流追踪
      tracking_url,
      notes
    } = body

    if (!items || items.length === 0) {
      return NextResponse.json({ error: '缺少产品明细' }, { status: 400 })
    }

    // 获取订单信息
    const { data: order } = await supabase
      .from('orders')
      .select('order_number')
      .eq('id', id)
      .single()

    // 获取当前批次数
    const { data: existingShipments } = await supabase
      .from('shipments')
      .select('batch_number')
      .eq('order_id', id)
      .order('batch_number', { ascending: false })
      .limit(1)

    const nextBatch = existingShipments && existingShipments.length > 0
      ? existingShipments[0].batch_number + 1
      : 1

    const shipmentNumber = `${order?.order_number}-SHP-${String(nextBatch).padStart(2, '0')}`

    const { data: { user } } = await supabase.auth.getUser()

    const { data: shipment, error } = await supabase
      .from('shipments')
      .insert({
        order_id: id,
        shipment_number: shipmentNumber,
        batch_number: nextBatch,
        items,
        transport_mode,
        shipment_date,
        estimated_delivery_date,
        // 海运信息
        carrier,
        vessel_name,
        voyage_number,
        container_number,
        container_type,
        seal_number,
        // 空运信息
        flight_number,
        awb_number,
        // 港口/机场
        port_of_loading,
        port_of_discharge,
        // 提单信息
        bl_number,
        bl_type,
        bl_date,
        // 货代信息
        freight_forwarder,
        booking_number,
        // 日期
        etd,
        atd,
        eta,
        ata,
        // 物流追踪
        tracking_url,
        status: 'preparing',
        notes,
        created_by: user?.id
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, shipment })
  } catch (error) {
    console.error('创建发货批次失败:', error)
    return NextResponse.json({ error: '创建失败' }, { status: 500 })
  }
}
