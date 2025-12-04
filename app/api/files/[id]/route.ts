import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/files/[id] - 获取文件详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { id } = await params

    // 查询文件记录
    const { data: file, error } = await supabase
      .from('files')
      .select('*')
      .eq('id', id)
      .single()

    if (error || !file) {
      return NextResponse.json({ error: '文件不存在' }, { status: 404 })
    }

    // 生成访问 URL
    const { data: urlData } = supabase.storage
      .from('documents')
      .getPublicUrl(file.path)

    return NextResponse.json({
      file: {
        ...file,
        url: urlData.publicUrl
      }
    })

  } catch (error) {
    console.error('查询文件失败:', error)
    return NextResponse.json(
      { error: '查询失败' },
      { status: 500 }
    )
  }
}
