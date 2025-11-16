import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { AIAgentService } from '@/lib/services/ai-agent-service';
import { ExcelParser } from '@/lib/utils/excel-parser';

interface ProjectFile {
  id: string;
  name: string;
  path: string;
  size: number;
  type?: string;
  created_at: string;
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: projectId } = await params;
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    // 检查用户认证
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const body = await request.json();
    const { document_ids } = body;

    if (!Array.isArray(document_ids) || document_ids.length === 0) {
      return NextResponse.json({ 
        error: 'document_ids是必需的，且必须是一个非空数组' 
      }, { status: 400 });
    }

    // 获取指定的文档信息
    const { data: files, error: filesError } = await supabase
      .from('files')
      .select('id, name, path')
      .in('id', document_ids)
      .eq('scope', 'project')
      .eq('ref_id', projectId);

    if (filesError) {
      console.error('获取文档失败:', filesError);
      return NextResponse.json({ error: '获取项目文档失败' }, { status: 500 });
    }

    if (!files || files.length === 0) {
      return NextResponse.json({ error: '未找到指定的文档' }, { status: 404 });
    }

    // 从存储获取文档内容并执行AI提取
    const results = await Promise.all(
      files.map(async (file) => {
        try {
          // 从存储获取文件内容
          const { data: signedUrlData } = await supabase.storage
            .from('documents')
            .createSignedUrl(file.path, 60); // 有效时间60秒

          if (!signedUrlData) {
            throw new Error('无法生成文档访问链接');
          }

          // 下载文档内容
          const downloadResponse = await fetch(signedUrlData.signedUrl);
          if (!downloadResponse.ok) {
            throw new Error(`无法下载文档: ${downloadResponse.statusText}`);
          }

          // 根据文件类型解析内容
          const arrayBuffer = await downloadResponse.arrayBuffer();
          let contentPreview = '';

          if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
            // 解析Excel文件
            const uint8Array = new Uint8Array(arrayBuffer);
            const parsedSheets = ExcelParser.parseIntelligent(uint8Array, { maxRows: 20 });
            
            const lines: string[] = [`文档: ${file.name}`, ''];

            parsedSheets.slice(0, 2).forEach((sheet, index) => {
              lines.push(`=== 工作表 ${index + 1}: ${sheet.sheetName} ===`);
              lines.push(`范围: ${sheet.range} · 行数: ${sheet.totalRows} · 列数: ${sheet.totalCols}`);

              if (sheet.headers && sheet.headers.length > 0) {
                lines.push(`表头: ${sheet.headers.join(" | ")}`);
                const dataRows = (sheet.data as Record<string, any>[]).slice(0, 5);
                dataRows.forEach((row, rowIndex) => {
                  lines.push(`第${rowIndex + 1}行: ${formatRowObject(row)}`);
                });
              } else {
                const dataRows = (sheet.data as any[][]).slice(0, 5);
                dataRows.forEach((row, rowIndex) => {
                  lines.push(`第${rowIndex + 1}行: ${(row || []).map(String).join(" | ")}`);
                });
              }

              lines.push("");
            });

            contentPreview = lines.join('\n');
          } else {
            // 作为文本文件处理
            const decoder = new TextDecoder('utf-8', { fatal: false });
            const textContent = decoder.decode(arrayBuffer);
            contentPreview = textContent.substring(0, 2000); // 限制内容长度
          }

          // 执行产品提取的AI Agent
          const agentResult = await AIAgentService.executeAgent({
            agentName: 'document_product_extractor',
            context: `从文档 ${file.name} 中提取产品信息`,
            variables: {
              document_type: getFileType(file.name),
              document_name: file.name,
              project_id: projectId,
              document_content: contentPreview,
            },
            userId: user.id
          });

          if (agentResult.status === 'failed') {
            return {
              document_id: file.id,
              document_name: file.name,
              success: false,
              error: agentResult.error,
              extraction: null
            };
          }

          return {
            document_id: file.id,
            document_name: file.name,
            success: true,
            error: null,
            extraction: agentResult.result
          };

        } catch (error) {
          console.error(`处理文档 ${file.id} 时出错:`, error);
          return {
            document_id: file.id,
            document_name: file.name,
            success: false,
            error: error instanceof Error ? error.message : '未知错误',
            extraction: null
          };
        }
      })
    );

    // 返回所有结果
    return NextResponse.json({
      success: true,
      results: results
    });

  } catch (error) {
    console.error('提取产品信息失败:', error);
    return NextResponse.json({
      error: '服务器内部错误',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}

function getFileType(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  if (!ext) return 'unknown';

  if (['xlsx', 'xls'].includes(ext)) return 'Excel';
  if (['csv'].includes(ext)) return 'CSV';
  if (['pdf'].includes(ext)) return 'PDF';
  if (['doc', 'docx'].includes(ext)) return 'Word';
  if (['txt'].includes(ext)) return 'Text';
  if (['json'].includes(ext)) return 'JSON';

  return 'Unknown';
}

function formatRowObject(row: Record<string, any>): string {
  return Object.entries(row)
    .map(([key, value]) => `${key}: ${value ?? ""}`)
    .join(" | ");
}