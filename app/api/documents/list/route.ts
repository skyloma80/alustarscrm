import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

interface FileObject {
  id: string | null;
  name: string;
  created_at: string;
  metadata: Record<string, any>;
  updated_at?: string;
  last_accessed_at?: string;
  size?: number;
  path_tokens?: string[];
  owner?: string;
  bucket_id?: string;
}

interface FileItem {
  name: string;
  path: string;
  created_at: string;
  size: number;
  mimeType?: string;
}

export async function GET() {
  try {
    const supabase = await createClient();
    
    // 获取 documents 存储桶中的所有文件
    const { data: files, error } = await supabase.storage
      .from('documents')
      .list('', {
        sortBy: { column: 'created_at', order: 'desc' },
      });

    if (error) {
      console.error('Error listing files:', error);
      return NextResponse.json(
        { error: 'Failed to list files' },
        { status: 500 }
      );
    }

    // 过滤掉文件夹，只返回文件
    const fileList = (files as FileObject[])
      .filter(file => file.id !== null && !file.name.endsWith('/')) // 过滤掉文件夹和空目录
      .map(file => ({
        name: file.name,
        path: file.name, // 在根目录下，路径就是文件名
        created_at: file.created_at,
        size: file.metadata?.size || 0,
        mimeType: file.metadata?.mimetype
      } as FileItem));

    return NextResponse.json({ files: fileList });
  } catch (error) {
    console.error('Error in documents list API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
