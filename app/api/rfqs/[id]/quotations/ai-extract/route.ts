import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/client';

// POST /api/rfqs/[id]/quotations/ai-extract - AI extract quotation from document
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const supplierId = formData.get('supplier_id') as string;
    
    if (!file || !supplierId) {
      return NextResponse.json(
        { error: '文件和供应商ID是必需的' },
        { status: 400 }
      );
    }

    // Upload file to Supabase storage first
    const supabase = createClient();
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
    const filePath = `quotation_docs/${params.id}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(filePath, file);

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return NextResponse.json(
        { error: '文件上传失败' },
        { status: 500 }
      );
    }

    // Get file URL
    const { data: { publicUrl } } = supabase.storage
      .from('documents')
      .getPublicUrl(filePath);

    // TODO: Call AI service to extract quotation from document
    // For now, return a mock response structure
    const extractedQuotation = {
      items: [
        {
          product_name: 'AI提取的产品示例',
          sku: 'DEMO-001',
          quantity: 100,
          unit: 'PCS',
          unit_price: 10.5,
          total_price: 1050,
          notes: 'AI自动提取',
        },
      ],
      currency: 'USD',
      lead_time_days: 30,
      payment_terms: 'Net 30',
      shipping_terms: 'FOB Shanghai',
      notes: '此为AI提取的示例数据，实际功能需要集成AI模型',
    };

    return NextResponse.json({
      ...extractedQuotation,
      file_url: publicUrl,
      file_path: filePath,
    });
  } catch (error: any) {
    console.error('Error in AI extraction:', error);
    return NextResponse.json(
      { error: error.message || 'AI提取失败' },
      { status: 500 }
    );
  }
}
