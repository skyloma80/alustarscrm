import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

/**
 * 测试创建占位文件
 */
export async function POST() {
  try {
    const supabase = await createClient()
    
    // 测试：直接创建一个占位文件
    const testPath = 'TEST_FOLDER/.gitkeep'
    const placeholderContent = new Blob([''], { type: 'text/plain' })
    
    console.log('📝 尝试创建占位文件:', testPath)
    
    const { data, error } = await supabase.storage
      .from('documents')
      .upload(testPath, placeholderContent, {
        upsert: false,
        contentType: 'text/plain'
      })
    
    if (error) {
      console.error('❌ 创建失败:', error)
      return NextResponse.json({
        success: false,
        error: error.message,
        details: error
      }, { status: 500 })
    }
    
    console.log('✅ 创建成功:', data)
    
    // 验证文件是否存在
    const { data: listData, error: listError } = await supabase.storage
      .from('documents')
      .list('', { limit: 100 })
    
    return NextResponse.json({
      success: true,
      message: '占位文件创建成功',
      uploadResult: data,
      rootItems: listData?.map(f => ({
        name: f.name,
        isFolder: f.id === null
      })) || []
    })
    
  } catch (error: any) {
    console.error('❌ 测试失败:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
