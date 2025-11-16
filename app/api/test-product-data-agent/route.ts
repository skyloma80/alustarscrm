import { ExcelParser } from "@/lib/utils/excel-parser";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type FileSummary = {
  filename: string;
  mimetype: string;
  preview: string;
  contextSnippet: string;
};

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";

    let message: string | null = null;
    let fileSummary: FileSummary | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const messageValue = formData.get("message");

      if (typeof messageValue !== "string" || !messageValue.trim()) {
        return NextResponse.json(
          { error: "消息(message)为必填项" },
          { status: 400 }
        );
      }

      message = messageValue.trim();

      const uploadedFile = formData.get("file");
      if (uploadedFile instanceof File && uploadedFile.size > 0) {
        try {
          fileSummary = await summarizeUploadedFile(uploadedFile);
        } catch (fileError) {
          console.error("解析上传文件失败:", fileError);
          fileSummary = {
            filename: uploadedFile.name || "未知文件",
            mimetype: uploadedFile.type || "application/octet-stream",
            preview: `文件名: ${uploadedFile.name}\n大小: ${(uploadedFile.size / 1024).toFixed(1)} KB\n解析失败: ${fileError instanceof Error ? fileError.message : "未知错误"}`,
            contextSnippet: ""
          };
        }
      }
    } else {
      const body = await request.json().catch(() => null);
      const rawMessage = body?.message;

      if (!rawMessage || typeof rawMessage !== "string" || !rawMessage.trim()) {
        return NextResponse.json(
          { error: "Message is required and must be a string" },
          { status: 400 }
        );
      }

      message = rawMessage.trim();
    }

    console.log("Received test message:", message);

    // 直接调用DeepSeek API，不依赖数据库中的Agent配置
    const testResponse = await callTestAgent(message, fileSummary?.contextSnippet);

    return NextResponse.json({
      success: true,
      response: testResponse,
      agent_id: "hardcoded_test_agent",
      timestamp: new Date().toISOString(),
      file_summary: fileSummary
        ? {
            filename: fileSummary.filename,
            mimetype: fileSummary.mimetype,
            preview: fileSummary.preview
          }
        : undefined
    });

  } catch (error) {
    console.error("Test agent API error:", error);
    
    return NextResponse.json(
      { 
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}

async function summarizeUploadedFile(file: File): Promise<FileSummary> {
  const filename = file.name || "附件";
  const mimetype = file.type || "application/octet-stream";
  const sizeKB = (file.size / 1024).toFixed(1);
  const baseInfo = `文件名: ${filename}\n类型: ${mimetype}\n大小: ${sizeKB} KB`;

  const arrayBuffer = await file.arrayBuffer();
  const uint8Array = new Uint8Array(arrayBuffer);

  if (isExcelFile(filename, mimetype)) {
    const parsedSheets = ExcelParser.parseIntelligent(uint8Array, { maxRows: 10 });
    const lines: string[] = [baseInfo, ""];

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

    const preview = lines.join("\n");
    return {
      filename,
      mimetype,
      preview,
      contextSnippet: truncateText(preview, 2000)
    };
  }

  if (isTextLikeFile(mimetype, filename)) {
    const decoder = new TextDecoder("utf-8", { fatal: false });
    const textContent = decoder.decode(uint8Array).replace(/\0/g, "");
    const snippet = truncateText(textContent, 2000);
    const preview = `${baseInfo}\n内容预览:\n${snippet}${textContent.length > snippet.length ? "\n... (内容已截断)" : ""}`;

    return {
      filename,
      mimetype,
      preview,
      contextSnippet: truncateText(preview, 2000)
    };
  }

  const preview = `${baseInfo}\n内容预览: 当前格式暂未集成内容解析，可在回复中提示人工处理。`;

  return {
    filename,
    mimetype,
    preview,
    contextSnippet: preview
  };
}

function isExcelFile(filename: string, mimetype: string): boolean {
  return (
    /\.xlsx$/i.test(filename) ||
    /\.xls$/i.test(filename) ||
    mimetype.includes("spreadsheet") ||
    mimetype.includes("excel")
  );
}

function isTextLikeFile(mimetype: string, filename: string): boolean {
  return (
    mimetype.startsWith("text/") ||
    mimetype === "application/json" ||
    mimetype === "application/xml" ||
    mimetype === "application/csv" ||
    /\.json$/i.test(filename) ||
    /\.csv$/i.test(filename) ||
    /\.txt$/i.test(filename)
  );
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength)}\n... (已截断，原文长度 ${text.length} 字符)`;
}

function formatRowObject(row: Record<string, any>): string {
  return Object.entries(row)
    .map(([key, value]) => `${key}: ${value ?? ""}`)
    .join(" | ");
}

async function callTestAgent(userMessage: string, fileContext?: string): Promise<string> {
  try {
    // 产品智能抽取系统提示
    const systemPrompt = `
    你是WedoCRM系统产品导入AI。请根据下面的字段顺序，严格组装每一行产品为规范的JSON对象数组，字段齐全才能完成导入。
    
    目标结构（每个产品都要有这些字段，参考如下，缺失填空串""/null/[]）：
    
    [
      {
        "sku": "",
        "part_number": "",
        "name": "",
        "name_cn": "",
        "description": "",
        "description_cn": "",
        "category_id": "",
        "supplier_id": "",
        "unit": "",
        "moq": null,
        "price_with_tax": null,
        "price_without_tax": null,
        "tax_refund_rate": null,
        "currency": "",
        "hs_code": "",
        "packaging_info": "",
        "weight": null,
        "volume": null,
        "status": "",
        "notes": "",
        "images": [],
        "attachments": []
      }
    ]
    映射建议（供AI理解，无需输出）：
    - “客人编号”字段请填notes或description的备注信息（如有更好业务字段亦可补充说明）；
    - “ITEM”/产品英文名请填name, 中文品名填name_cn；
    - “BUYER CODE”、“MODEL”可组合填到part_number或description；
    - “数量”-> moq, “单位”->unit；
    - “含税价”->price_with_tax，注意应自动剔除人民币符号，如“￥41.00”应识别为41.00（浮点数）；
    - “总金额”不保存；
    - “包装”->packaging_info;
    - “PICTURE”等涉及图片、附件，如可获取链接则放入images/attachments，否则可为空数组。
    - 其它原表没有但产品主表有字段全留空值
    
    输出要求：  
    1. 只输出标准的JSON数组（不附解释，不需说明），每对象每个字段都要给出。
    2. 跳过统计/合计/空数据等无效产品行。
    3. 严禁输出无JSON数组或字段不全、结构乱序内容。
    
    请根据上述规则解析，并返回结果。
    `

    const attachmentSection = fileContext
      ? `
附加附件内容预览：
${fileContext}

请在回复中说明你已参考附件内容。`
      : "";

    const userPrompt = `测试Agent响应：${userMessage}

时间戳：${new Date().toLocaleString('zh-CN')}
测试模式：是

请提供一个友好的回复，包括：
1. 确认收到消息
2. 当前系统状态
3. 对用户的有用回复
4. 确认AI代理系统正在工作

${attachmentSection}

用户消息：${userMessage}`;

    // 调用通用AI API
    const aiApiKey = process.env.AI_API_KEY;
    const aiBaseUrl = process.env.AI_BASE_URL || "https://api.deepseek.com/v1";
    const aiModel = process.env.AI_MODEL || "deepseek-reasoner";

    if (!aiApiKey) {
      throw new Error("AI_API_KEY not configured");
    }

    const response = await fetch(`${aiBaseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${aiApiKey}`,
      },
      body: JSON.stringify({
        model: aiModel,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      throw new Error(`AI API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.choices && data.choices[0] && data.choices[0].message) {
      return data.choices[0].message.content;
    } else {
      throw new Error("Invalid response format from AI API");
    }

  } catch (error) {
    console.error("AI API call failed:", error);
    
    // 如果API调用失败，返回一个友好的模拟响应
    return `🤖 测试Agent响应 (离线模式)

✅ 消息已收到："${userMessage}"
📅 时间：${new Date().toLocaleString('zh-CN')}
🔧 状态：前端到后端连接正常
⚠️  AI服务：${error instanceof Error ? error.message : "API暂时不可用"}

这是一个测试响应，用于验证前端到后端的连接是否正常工作。
虽然AI API暂时不可用，但系统的基础架构运行正常。

💡 提示：请检查AI_API_KEY环境变量配置。`;
  }
}
