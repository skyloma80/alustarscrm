import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/files?ids=id1,id2,id3 - 批量获取文件详情
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { searchParams } = new URL(request.url)
    const idsParam = searchParams.get('ids')

    if (!idsParam) {
      return NextResponse.json({ error: '缺少 ids 参数' }, { status: 400 })
    }

    const ids = idsParam.split(',').map(id => id.trim())

    // 查询文件记录
    const { data: files, error } = await supabase
      .from('files')
      .select('*')
      .in('id', ids)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // 生成访问 URL
    const filesWithUrls = files?.map(file => {
      const { data: urlData } = supabase.storage
        .from('documents')
        .getPublicUrl(file.path)
      
      return {
        ...file,
        url: urlData.publicUrl
      }
    })

    return NextResponse.json({
      files: filesWithUrls || []
    })

  } catch (error) {
    console.error('批量查询文件失败:', error)
    return NextResponse.json(
      { error: '查询失败' },
      { status: 500 }
    )
  }
}
