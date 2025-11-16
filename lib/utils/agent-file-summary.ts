import { ExcelParser } from "./excel-parser";

export interface AgentFileSummary {
  filename: string;
  mimetype: string;
  sizeKB: string;
  preview: string;
  contextSnippet: string;
}

interface AgentFileSummaryInput {
  filename: string;
  mimetype: string;
  size: number;
  arrayBuffer: () => Promise<ArrayBuffer>;
}

export async function summarizeFileForAgent({
  filename,
  mimetype,
  size,
  arrayBuffer,
}: AgentFileSummaryInput): Promise<AgentFileSummary> {
  const safeFilename = filename || "附件";
  const safeMimetype = mimetype || "application/octet-stream";
  const sizeKB = (size / 1024).toFixed(1);
  const baseInfo = `文件名: ${safeFilename}\n类型: ${safeMimetype}\n大小: ${sizeKB} KB`;

  const buffer = await arrayBuffer();
  const uint8Array = new Uint8Array(buffer);

  if (isExcelFile(safeFilename, safeMimetype)) {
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
      filename: safeFilename,
      mimetype: safeMimetype,
      sizeKB,
      preview,
      contextSnippet: truncateText(preview, 2000),
    };
  }

  if (isTextLikeFile(safeMimetype, safeFilename)) {
    const decoder = new TextDecoder("utf-8", { fatal: false });
    const textContent = decoder.decode(uint8Array).replace(/\0/g, "");
    const snippet = truncateText(textContent, 2000);
    const preview = `${baseInfo}\n内容预览:\n${snippet}${textContent.length > snippet.length ? "\n... (内容已截断)" : ""}`;

    return {
      filename: safeFilename,
      mimetype: safeMimetype,
      sizeKB,
      preview,
      contextSnippet: truncateText(preview, 2000),
    };
  }

  const preview = `${baseInfo}\n内容预览: 当前格式暂未集成内容解析，可在回复中提示人工处理。`;

  return {
    filename: safeFilename,
    mimetype: safeMimetype,
    sizeKB,
    preview,
    contextSnippet: preview,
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
