import { NextResponse } from 'next/server';
import { EmailService, type EmailAttachment } from '@/lib/services/email-service';
import { createClient } from '@/lib/supabase/server';

// 处理单个 Supabase 文件
async function processSupabaseFile(fileData: any, supabase: any) {
  try {
    if (!fileData.path) {
      console.error('文件数据缺少 path 字段:', fileData);
      return null;
    }
    
    // 从 Supabase 存储下载文件内容
    console.log(`正在下载文件: ${fileData.path}`);
    const { data: fileBlob, error } = await supabase.storage
      .from('documents')
      .download(fileData.path);
      
    if (error || !fileBlob) {
      console.error('下载 Supabase 文件失败:', error);
      return null;
    }
    
    const buffer = Buffer.from(await fileBlob.arrayBuffer());
    console.log(`文件下载成功: ${fileData.name}, 大小: ${buffer.length} 字节`);
    
    return {
      filename: fileData.name || fileData.path.split('/').pop() || 'file',
      content: buffer,
      type: fileData.type || fileData.mimeType || 'application/octet-stream',
      size: fileData.size || buffer.length
    } as EmailAttachment;
  } catch (error) {
    console.error('处理文件时出错:', error);
    return null;
  }
}

interface SupabaseFile {
  id: string;
  name: string;
  path: string;
  size: number;
  type?: string;
}

type Attachment = {
  filename?: string;
  name?: string;
  content: Buffer;
  type?: string;
  size?: number;
};

/**
 * 发送测试邮件接口，支持 FormData 多文件上传。
 * 必填：to, subject, content，可传 files 字段多个附件。
 * @param {Request} request - Next.js API 路由标准请求对象，类型为multipart/form-data
 * @returns {NextResponse} 邮件发送结果与提示
 */
export async function POST(request: Request) {
  try {
    /**
     * 从FormData解析参数。
     */
    const formData = await request.formData();
    const to = formData.get('to');
    const subject = formData.get('subject');
    const content = formData.get('content');

    // 附件收集：支持本地文件和 Supabase 文件
    const attachments: Array<{ filename: string, content: Buffer | Uint8Array, contentType: string }> = [];
    
    // 处理本地文件
    const filePromises = Array.from(formData.entries())
      .filter(([key, value]) => key === 'files' && value instanceof File)
      .map(async ([, file]) => {
        if (file instanceof File) {
          const buffer = Buffer.from(await file.arrayBuffer());
          return {
            filename: file.name,
            content: buffer,
            type: file.type || 'application/octet-stream',
            size: file.size
          } as EmailAttachment;
        }
        return null;
      });
    
    // 处理 Supabase 文件
    const supabaseFiles = formData.getAll('supabaseFiles');
    console.log('接收到的 Supabase 文件数据:', supabaseFiles);
    
    const supabase = await createClient();
    
    const supabaseFilePromises = supabaseFiles
      .filter((file): file is string | File => file !== null)
      .map(async (file) => {
        try {
          let fileData: any;
          
          // 处理不同类型的文件数据
          if (typeof file === 'string') {
            // 如果是字符串，直接解析为 JSON
            fileData = JSON.parse(file);
          } else if (file instanceof File) {
            // 如果是 File 对象，读取内容并解析
            const text = await file.text();
            fileData = JSON.parse(text);
          } else if (file && typeof file === 'object' && 'text' in file) {
            // 如果是其他类文件对象，尝试读取文本
            const text = await (file as any).text();
            fileData = JSON.parse(text);
          } else {
            console.error('未知的文件格式:', file);
            return null;
          }
          
          // 如果 fileData 是数组，处理数组中的每个文件
          if (Array.isArray(fileData)) {
            console.log('检测到文件数组，处理每个文件:', fileData);
            const results = [];
            for (const item of fileData) {
              if (item && item.path) {
                results.push(await processSupabaseFile(item, supabase));
              } else {
                console.error('文件数据缺少必要字段:', item);
              }
            }
            return results.flat().filter(Boolean);
          }
          
          console.log('解析后的文件数据:', fileData);
          
          // 处理单个文件
          if (fileData && fileData.path) {
            return await processSupabaseFile(fileData, supabase);
          }
          
          console.error('无效的文件数据格式:', fileData);
          return null;
        } catch (error) {
          console.error('处理 Supabase 文件时出错:', error);
          return null;
        }
      });
    
    // 等待所有文件处理完成
    const localFiles = await Promise.all(filePromises);
    const supabaseAttachments = await Promise.all(supabaseFilePromises);
    
    // 合并所有附件，过滤掉 null 值
    const validLocalFiles = (localFiles || []).filter((file): file is Attachment => file !== null);
    
    // 展平 Supabase 文件数组（因为可能包含嵌套数组）
    const flattenedSupabaseFiles = (supabaseAttachments || [])
      .flat(2)  // 展平两层数组
      .filter((file): file is EmailAttachment => file !== null && file !== undefined && 'content' in file);
    
    console.log('有效的本地文件:', validLocalFiles);
    console.log('有效的 Supabase 文件:', flattenedSupabaseFiles);
    
    // 准备 EmailService 需要的附件格式
    const emailAttachments: EmailAttachment[] = [];
    
    // 添加本地文件
    for (const file of validLocalFiles) {
      if (file?.content) {
        emailAttachments.push({
          filename: file.filename || file.name || 'file',
          content: file.content,
          type: file.type || 'application/octet-stream',
          size: file.size
        });
      }
    }
    
    // 添加 Supabase 文件
    for (const file of flattenedSupabaseFiles) {
      if (file?.content) {
        emailAttachments.push({
          filename: file.filename || file.name || 'file',
          content: file.content,
          type: file.type || 'application/octet-stream',
          size: file.size
        });
      }
    }
    
    console.log('准备发送的附件列表:', emailAttachments.map(a => ({
      filename: a.filename || a.name || 'unnamed',
      type: a.type,
      size: a.size,
      contentLength: a.content?.length || 0
    })));

    const toValue = to?.toString();
    const subjectValue = subject?.toString();
    const contentValue = content?.toString();
    
    if (!toValue || !subjectValue || !contentValue) {
      return NextResponse.json(
        { error: '缺少必填参数' },
        { status: 400 }
      );
    }

    const emailService = await EmailService.getInstance();

    // 发送包含附件的邮件
    const emailOptions = {
      to: toValue,
      subject: subjectValue,
      content: contentValue,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">${subjectValue}</h2>
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
            ${contentValue.replace(/\n/g, '<br>')}
          </div>
          <p style="color: #666; font-size: 0.9em;">
            发送时间: ${new Date().toLocaleString('zh-CN', {
              timeZone: 'Asia/Shanghai'
            })}
          </p>
        </div>
      `,
      attachments: emailAttachments
    };

    console.log('发送邮件参数:', {
      ...emailOptions,
      attachments: emailAttachments.map(a => ({
        filename: a.filename || a.name || 'file',
        type: a.type,
        size: a.size,
        contentLength: a.content?.length || 0
      }))
    });

    const result = await emailService.sendEmail(emailOptions);

    if (!result.success) {
      throw new Error(result.error || '发送邮件失败');
    }

    return NextResponse.json({
      success: true,
      message: '测试邮件已发送',
    });
  } catch (error) {
    console.error('发送测试邮件时出错:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : '发送邮件时出错' 
      },
      { status: 500 }
    );
  }
}
