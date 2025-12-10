import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

/**
 * 列出 documents bucket 中的所有文件和文件夹
 */
export async function GET() {
  try {
    const supabase = await createClient()
    
    // 直接列出根目录
    const { data: rootFiles, error: rootError } = await supabase
      .storage
      .from('documents')
      .list('', { limit: 100 })
    
    if (rootError) throw rootError
    
    // 递归列出所有文件
    async function listAll(path = '', allFiles: any[] = []): Promise<any[]> {
      const { data, error } = await supabase
        .storage
        .from('documents')
        .list(path, { limit: 1000 })
      
      if (error) throw error
      if (!data) return allFiles
      
      for (const item of data) {
        const itemPath = path ? `${path}/${item.name}` : item.name
        
        if (item.id === null) {
          // 是文件夹，递归
          await listAll(itemPath, allFiles)
        } else {
          // 是文件
          allFiles.push({
            path: itemPath,
            name: item.name,
            size: item.metadata?.size || 0,
            created: item.created_at
          })
        }
      }
      
      return allFiles
    }
    
    const allFiles = await listAll()
    
    return NextResponse.json({
      success: true,
      rootItems: rootFiles?.map(f => ({ 
        name: f.name, 
        isFolder: f.id === null,
        size: f.metadata?.size 
      })) || [],
      totalFiles: allFiles.length,
      files: allFiles.slice(0, 20) // 只返回前20个
    })
    
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
