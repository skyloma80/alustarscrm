/**
 * Excel解析工具类
 * 提供多种Excel到JSON的转换方式
 */
import * as XLSX from 'xlsx';

export interface ExcelParseOptions {
  /** 是否包含表头 */
  hasHeader?: boolean;
  /** 从第几行开始读取数据 */
  startRow?: number;
  /** 读取的最大行数 */
  maxRows?: number;
  /** 指定工作表名称或索引 */
  sheetName?: string | number;
  /** 空单元格的默认值 */
  defval?: any;
  /** 是否返回原始值 */
  raw?: boolean;
}

export interface ParsedExcelData {
  /** 工作表名称 */
  sheetName: string;
  /** 数据行数 */
  totalRows: number;
  /** 数据列数 */
  totalCols: number;
  /** 数据范围 */
  range: string;
  /** 解析后的数据 */
  data: any[];
  /** 表头（如果有） */
  headers?: string[];
}

export class ExcelParser {
  /**
   * 过滤掉完全空的列
   */
  private static filterEmptyColumns(data: any[][]): any[][] {
    if (!data || data.length === 0) return data;
    
    // 找出最大列数
    const maxCols = Math.max(...data.map(row => row ? row.length : 0));
    if (maxCols === 0) return data;
    
    // 检查每一列是否完全为空
    const nonEmptyColumns: number[] = [];
    for (let col = 0; col < maxCols; col++) {
      let hasContent = false;
      for (let row = 0; row < data.length; row++) {
        const cell = data[row] && data[row][col];
        if (cell !== null && cell !== undefined && cell !== '') {
          hasContent = true;
          break;
        }
      }
      if (hasContent) {
        nonEmptyColumns.push(col);
      }
    }
    
    // 只保留非空列
    return data.map(row => {
      if (!row) return [];
      return nonEmptyColumns.map(colIndex => row[colIndex] || '');
    });
  }

  /**
   * 将数据转换为JSON格式
   */
  static toJSON(data: ParsedExcelData[]): string {
    return JSON.stringify(data, null, 2);
  }

  /**
   * 验证产品数据质量
   */
  private static validateProductData(productData: any): boolean {
    // 1. 检查必需字段
    if (!productData.sku || !productData.name) {
      return false;
    }

    // 2. 过滤明显的非产品数据
    const invalidPatterns = [
      /^TOTAL[：:]/i,
      /^质量要求/,
      /^供方[：:]/,
      /^需方[：:]/,
      /^地址[：:]/,
      /^电话[：:]/,
      /^传真[：:]/,
      /^联系人[：:]/,
      /^签字盖章/,
      /^\d+[．.]/,  // 编号条款
      /解决争议/,
      /交货.*费用/,
      /提供样品/
    ];

    const skuStr = String(productData.sku || '');
    const nameStr = String(productData.name || '');
    
    // 检查SKU和名称是否匹配无效模式
    for (const pattern of invalidPatterns) {
      if (pattern.test(skuStr) || pattern.test(nameStr)) {
        return false;
      }
    }

    // 3. 检查是否有实际的产品特征
    const hasPrice = productData.price && productData.price > 0;
    const hasQuantity = productData.quantity && productData.quantity > 0;
    const hasModel = productData.model && String(productData.model).length > 2;
    const hasBuyerCode = productData.buyer_code && String(productData.buyer_code).match(/^\d+$/);

    // 至少要有价格或数量或型号或买方编码之一
    return hasPrice || hasQuantity || hasModel || hasBuyerCode;
  }

  /**
   * 解析Excel文件为JSON数组
   * 每行作为一个数组元素
   */
  static parseToArrays(
    fileData: ArrayBuffer | Uint8Array, 
    options: ExcelParseOptions = {}
  ): ParsedExcelData[] {
    const workbook = XLSX.read(fileData, { type: 'array' });
    const results: ParsedExcelData[] = [];

    workbook.SheetNames.forEach((sheetName, index) => {
      // 如果指定了工作表，只处理指定的工作表
      if (options.sheetName !== undefined) {
        if (typeof options.sheetName === 'string' && sheetName !== options.sheetName) return;
        if (typeof options.sheetName === 'number' && index !== options.sheetName) return;
      }

      const worksheet = workbook.Sheets[sheetName];
      const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:A1');
      
      // 转换为数组格式
      const jsonData = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: options.defval || '',
        raw: options.raw || false,
        range: options.startRow ? options.startRow - 1 : undefined
      });

      // 过滤掉完全空的列
      const filteredData = this.filterEmptyColumns(jsonData as any[][]);

      // 限制行数
      const data = options.maxRows ? filteredData.slice(0, options.maxRows) : filteredData;

      results.push({
        sheetName,
        totalRows: range.e.r + 1,
        totalCols: range.e.c + 1,
        range: worksheet['!ref'] || 'A1:A1',
        data: data as any[]
      });
    });

    return results;
  }

  /**
   * 解析Excel文件为对象数组
   * 第一行作为键名，后续行作为值
   */
  static parseToObjects(
    fileData: ArrayBuffer | Uint8Array,
    options: ExcelParseOptions = {}
  ): ParsedExcelData[] {
    const workbook = XLSX.read(fileData, { type: 'array' });
    const results: ParsedExcelData[] = [];

    workbook.SheetNames.forEach((sheetName, index) => {
      // 如果指定了工作表，只处理指定的工作表
      if (options.sheetName !== undefined) {
        if (typeof options.sheetName === 'string' && sheetName !== options.sheetName) return;
        if (typeof options.sheetName === 'number' && index !== options.sheetName) return;
      }

      const worksheet = workbook.Sheets[sheetName];
      const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:A1');
      
      // 转换为对象格式
      const jsonData = XLSX.utils.sheet_to_json(worksheet, {
        defval: options.defval || '',
        raw: options.raw || false,
        range: options.startRow ? options.startRow - 1 : undefined
      });

      // 限制行数
      const data = options.maxRows ? jsonData.slice(0, options.maxRows) : jsonData;

      // 获取表头
      const headers = Object.keys(data[0] || {});

      results.push({
        sheetName,
        totalRows: range.e.r + 1,
        totalCols: range.e.c + 1,
        range: worksheet['!ref'] || 'A1:A1',
        data,
        headers
      });
    });

    return results;
  }

  /**
   * 智能解析Excel文件
   * 自动识别表头和数据结构
   */
  static parseIntelligent(
    fileData: ArrayBuffer | Uint8Array,
    options: ExcelParseOptions = {}
  ): ParsedExcelData[] {
    const workbook = XLSX.read(fileData, { type: 'array' });
    const results: ParsedExcelData[] = [];

    workbook.SheetNames.forEach((sheetName, index) => {
      // 如果指定了工作表，只处理指定的工作表
      if (options.sheetName !== undefined) {
        if (typeof options.sheetName === 'string' && sheetName !== options.sheetName) return;
        if (typeof options.sheetName === 'number' && index !== options.sheetName) return;
      }

      const worksheet = workbook.Sheets[sheetName];
      const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:A1');
      
      // 获取原始数据
      const rawData = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: '',
        raw: false
      });

      // 过滤掉完全空的列
      const filteredRawData = this.filterEmptyColumns(rawData as any[][]);

      // 智能识别表头行
      let headerRowIndex = -1;
      let maxNonEmptyCells = 0;
      
      // 在前20行中查找最可能的表头行，扩大搜索范围
      for (let i = 0; i < Math.min(20, filteredRawData.length); i++) {
        const row = filteredRawData[i] as any[];
        if (row) {
          const nonEmptyCount = row.filter(cell => 
            cell !== null && cell !== undefined && cell !== ''
          ).length;
          
          // 表头行通常有较多非空单元格，且包含文字
          if (nonEmptyCount > maxNonEmptyCells && nonEmptyCount >= 3) {
            const hasText = row.some(cell => 
              typeof cell === 'string' && cell.length > 0
            );
            
            // 检查是否包含常见的表头关键词
            const headerKeywords = ['数量', '单价', '价格', '金额', '型号', 'MODEL', 'ITEM', 'PRICE', 'QTY', 'QUANTITY', '产品', '名称'];
            const hasHeaderKeywords = row.some(cell => 
              typeof cell === 'string' && headerKeywords.some(keyword => 
                cell.includes(keyword)
              )
            );
            
            if (hasText && (hasHeaderKeywords || nonEmptyCount >= 5)) {
              maxNonEmptyCells = nonEmptyCount;
              headerRowIndex = i;
            }
          }
        }
      }

      let data: any[] = [];
      let headers: string[] = [];

      if (headerRowIndex >= 0) {
        // 找到了表头行
        headers = (filteredRawData[headerRowIndex] as any[]).map(cell => 
          cell ? String(cell).trim() : ''
        );
        
        // 数据从表头行的下一行开始
        const dataRows = filteredRawData.slice(headerRowIndex + 1);
        
        // 转换为对象格式
        data = dataRows
          .filter(row => {
            // 过滤空行
            const nonEmptyCount = (row as any[]).filter(cell => 
              cell !== null && cell !== undefined && cell !== ''
            ).length;
            return nonEmptyCount > 0;
          })
          .map(row => {
            const obj: any = {};
            headers.forEach((header, index) => {
              if (header) {
                obj[header] = (row as any[])[index] || '';
              }
            });
            return obj;
          });
      } else {
        // 没有找到明确的表头，返回数组格式
        data = filteredRawData.filter(row => {
          const nonEmptyCount = (row as any[]).filter(cell => 
            cell !== null && cell !== undefined && cell !== ''
          ).length;
          return nonEmptyCount > 0;
        });
      }

      // 限制行数
      if (options.maxRows) {
        data = data.slice(0, options.maxRows);
      }

      results.push({
        sheetName,
        totalRows: range.e.r + 1,
        totalCols: range.e.c + 1,
        range: worksheet['!ref'] || 'A1:A1',
        data,
        headers: headers.length > 0 ? headers : undefined
      });
    });

    return results;
  }

  /**
   * AI驱动的字段映射
   */
  private static async mapFieldsWithAI(headers: string[]): Promise<any> {
    // 这里可以调用AI API来智能映射字段
    // 暂时返回基础映射，后续可以集成AI
    return this.getFieldMappingConfig();
  }

  /**
   * 基于相似度的智能字段映射
   */
  private static intelligentFieldMapping(headers: string[]): any {
    const standardFields = {
      sku: { score: 0, matched_header: '', confidence: 0 },
      name: { score: 0, matched_header: '', confidence: 0 },
      price: { score: 0, matched_header: '', confidence: 0 },
      quantity: { score: 0, matched_header: '', confidence: 0 },
      unit: { score: 0, matched_header: '', confidence: 0 },
      supplier: { score: 0, matched_header: '', confidence: 0 },
      description: { score: 0, matched_header: '', confidence: 0 },
      total_amount: { score: 0, matched_header: '', confidence: 0 },
      buyer_code: { score: 0, matched_header: '', confidence: 0 },
      model: { score: 0, matched_header: '', confidence: 0 }
    };

    // 扩展的关键词库，包含更多变体
    const fieldKeywords = {
      sku: [
        // 中文变体
        'SKU', 'sku', '型号', '编号', '产品编号', '产品型号', '货号', '商品编号', '物料编号',
        '客人编号', '客户编号', '买方编号', '订单编号', '产品代码', '商品代码',
        // 英文变体
        'Model', 'Code', 'MODEL', 'Part Number', 'Item Code', 'Product Code',
        'BUYER CODE', 'Customer Code', 'Article Number', 'Catalog Number'
      ],
      name: [
        // 中文变体
        '产品名称', '名称', '产品', '商品名称', '货物名称', '品名', '商品',
        '产品描述', '物品名称', '商品描述', '货物描述',
        // 英文变体
        'Product', 'Name', 'Item', 'ITEM', 'Product Name', 'Item Name',
        'Description', 'Product Description', 'Goods', 'Merchandise'
      ],
      price: [
        // 中文变体
        '价格', '单价', '报价', '成本价', '含税价', '不含税价', '销售价',
        '出厂价', '批发价', '零售价', '市场价', '参考价',
        // 英文变体
        'Price', 'Unit Price', 'Cost', 'Amount', 'Rate', 'Value',
        'Selling Price', 'List Price', 'Market Price'
      ],
      quantity: [
        // 中文变体
        '数量', '订购量', '采购量', '需求量', '库存量', '发货量',
        // 英文变体
        'Quantity', 'Qty', 'QTY', 'Amount', 'Count', 'Number',
        'Order Qty', 'Purchase Qty', 'Stock'
      ],
      unit: [
        // 中文变体
        '单位', '计量单位', '包装单位', '销售单位',
        // 英文变体
        'Unit', 'UOM', 'Measure', 'Package', 'Packing Unit'
      ]
      // ... 可以继续扩展其他字段
    };

    // 计算每个表头与标准字段的相似度
    headers.forEach(header => {
      if (!header || header.trim() === '') return;
      
      Object.keys(fieldKeywords).forEach(standardField => {
        const keywords = fieldKeywords[standardField] || [];
        let maxScore = 0;
        
        keywords.forEach(keyword => {
          const score = this.calculateSimilarity(header, keyword);
          if (score > maxScore) {
            maxScore = score;
          }
        });
        
        // 如果这个分数比当前记录的更高，更新映射
        if (maxScore > standardFields[standardField].score) {
          standardFields[standardField] = {
            score: maxScore,
            matched_header: header,
            confidence: maxScore
          };
        }
      });
    });

    return standardFields;
  }

  /**
   * 计算字符串相似度
   */
  private static calculateSimilarity(str1: string, str2: string): number {
    const s1 = str1.toLowerCase().trim();
    const s2 = str2.toLowerCase().trim();
    
    // 完全匹配
    if (s1 === s2) return 1.0;
    
    // 包含匹配
    if (s1.includes(s2) || s2.includes(s1)) return 0.8;
    
    // 编辑距离相似度
    const editDistance = this.levenshteinDistance(s1, s2);
    const maxLength = Math.max(s1.length, s2.length);
    const similarity = 1 - (editDistance / maxLength);
    
    return similarity > 0.6 ? similarity : 0;
  }

  /**
   * 计算编辑距离
   */
  private static levenshteinDistance(str1: string, str2: string): number {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  /**
   * 智能字段映射配置
   */
  private static getFieldMappingConfig() {
    return {
      // 标准产品字段
      product_fields: {
        sku: {
          keywords: ['SKU', 'sku', '型号', '编号', '产品编号', 'Model', 'Code', 'MODEL', '客人编号'],
          type: 'string',
          required: true
        },
        name: {
          keywords: ['产品名称', '名称', '产品', 'Product', 'Name', '品名', 'ITEM', 'Item'],
          type: 'string',
          required: true
        },
        price: {
          keywords: ['价格', '单价', 'Price', '报价', '成本价', '含税价', '不含税价'],
          type: 'number',
          required: false
        },
        quantity: {
          keywords: ['数量', 'Quantity', 'Qty', '订购量'],
          type: 'number',
          required: false
        },
        unit: {
          keywords: ['单位', 'Unit', '计量单位'],
          type: 'string',
          required: false
        },
        supplier: {
          keywords: ['供应商', 'Supplier', '厂家', '制造商'],
          type: 'string',
          required: false
        },
        description: {
          keywords: ['描述', '规格', 'Description', 'Spec', '说明', '包装'],
          type: 'string',
          required: false
        },
        total_amount: {
          keywords: ['总金额', '金额', 'Total', 'Amount', '总价'],
          type: 'number',
          required: false
        },
        buyer_code: {
          keywords: ['客人编号', 'BUYER CODE', '买方编号'],
          type: 'string',
          required: false
        },
        model: {
          keywords: ['型号', 'MODEL', 'Model', '工厂代码'],
          type: 'string',
          required: false
        }
      },
      // 标准合同字段
      contract_fields: {
        contract_number: {
          keywords: ['合同编号', 'Contract Number', '合同号'],
          type: 'string'
        },
        supplier_name: {
          keywords: ['供方', '供应商', 'Supplier'],
          type: 'string'
        },
        buyer_name: {
          keywords: ['需方', '买方', 'Buyer'],
          type: 'string'
        },
        sign_date: {
          keywords: ['签约日期', 'Sign Date', '签署日期'],
          type: 'date'
        },
        delivery_date: {
          keywords: ['交货日期', 'Delivery Date', '发货日期'],
          type: 'date'
        },
        payment_terms: {
          keywords: ['付款条件', 'Payment Terms', '付款方式'],
          type: 'string'
        }
      }
    };
  }

  /**
   * 通用数据解析 - 返回标准化JSON结构
   */
  static parseToStandardJson(
    fileData: ArrayBuffer | Uint8Array,
    options: ExcelParseOptions = {}
  ): any {
    const results = this.parseIntelligent(fileData, options);
    const config = this.getFieldMappingConfig();
    
    const standardOutput = {
      metadata: {
        parsed_at: new Date().toISOString(),
        total_sheets: results.length,
        parser_version: '1.0.0'
      },
      sheets: [] as any[],
      extracted_data: {
        products: [] as any[],
        contract_info: {} as any,
        raw_mappings: [] as any[]
      }
    };

    results.forEach((sheet, sheetIndex) => {
      const sheetData: any = {
        sheet_name: sheet.sheetName,
        sheet_index: sheetIndex,
        total_rows: sheet.totalRows,
        total_cols: sheet.totalCols,
        detected_headers: sheet.headers || [],
        field_mappings: {},
        data_rows: []
      };

      if (sheet.headers && sheet.headers.length > 0) {
        // 1. 建立字段映射关系
        const fieldMappings: any = {};
        
        // 映射产品字段
        Object.keys(config.product_fields).forEach(standardField => {
          const fieldConfig = (config.product_fields as any)[standardField];
          const matchedHeader = sheet.headers!.find(header => 
            fieldConfig.keywords.some((keyword: string) => 
              header.includes(keyword) || keyword.includes(header)
            )
          );
          
          if (matchedHeader) {
            fieldMappings[standardField] = {
              original_header: matchedHeader,
              header_index: sheet.headers!.indexOf(matchedHeader),
              data_type: fieldConfig.type,
              required: fieldConfig.required || false
            };
          }
        });

        sheetData.field_mappings = fieldMappings;

        // 2. 转换数据行
        sheet.data.forEach((row: any, rowIndex: number) => {
          const standardRow: any = {
            row_index: rowIndex,
            original_data: row,
            mapped_data: {}
          };

          // 应用字段映射
          Object.keys(fieldMappings).forEach(standardField => {
            const mapping = fieldMappings[standardField];
            const originalValue = row[mapping.original_header];
            
            // 数据类型转换
            let convertedValue = originalValue;
            if (originalValue !== null && originalValue !== undefined && originalValue !== '') {
              switch (mapping.data_type) {
                case 'number':
                  // 提取数字（去除货币符号等）
                  const numStr = String(originalValue).replace(/[^\d.-]/g, '');
                  convertedValue = numStr ? parseFloat(numStr) : null;
                  break;
                case 'date':
                  // 尝试解析日期
                  convertedValue = new Date(originalValue).toISOString();
                  break;
                default:
                  convertedValue = String(originalValue).trim();
              }
            }

            standardRow.mapped_data[standardField] = convertedValue;
          });

          sheetData.data_rows.push(standardRow);

          // 3. 提取产品信息 - 添加智能过滤
          const hasRequiredFields = Object.keys(fieldMappings).some(field => 
            (config.product_fields as any)[field]?.required && standardRow.mapped_data[field]
          );
          
          // 产品数据质量检查
          const isValidProduct = this.validateProductData(standardRow.mapped_data);
          
          if (hasRequiredFields && isValidProduct) {
            standardOutput.extracted_data.products.push({
              sheet_source: sheet.sheetName,
              row_index: rowIndex,
              ...standardRow.mapped_data
            });
          }
        });

        // 4. 提取合同信息（从非表格数据中）
        // 这里可以添加合同信息提取逻辑
      }

      standardOutput.sheets.push(sheetData);
    });

    return standardOutput;
  }

  /**
   * 解析Excel文件为产品数据格式
   * 专门用于产品信息提取
   */
  static parseForProducts(
    fileData: ArrayBuffer | Uint8Array,
    options: ExcelParseOptions = {}
  ): any[] {
    const standardJson = this.parseToStandardJson(fileData, options);
    return standardJson.extracted_data.products;
  }

  /**
   * 获取清洁的产品数据（过滤无效产品）
   */
  static getCleanProducts(
    fileData: ArrayBuffer | Uint8Array,
    options: ExcelParseOptions = {}
  ): any[] {
    const standardJson = this.parseToStandardJson(fileData, options);
    
    // 返回过滤后的产品，并添加数据质量评分
    return standardJson.extracted_data.products.map((product: any) => {
      return {
        ...product,
        data_quality: this.calculateProductQuality(product),
        is_valid: this.validateProductData(product)
      };
    }).filter((product: any) => product.is_valid);
  }

  /**
   * 计算产品数据质量评分
   */
  private static calculateProductQuality(product: any): number {
    let score = 0;
    
    // 基础字段完整性 (40分)
    if (product.sku && String(product.sku).length > 2) score += 10;
    if (product.name && String(product.name).length > 2) score += 10;
    if (product.price && product.price > 0) score += 10;
    if (product.quantity && product.quantity > 0) score += 10;
    
    // 扩展字段完整性 (30分)
    if (product.unit && String(product.unit).length > 0) score += 5;
    if (product.model && String(product.model).length > 5) score += 10;
    if (product.buyer_code && String(product.buyer_code).match(/^\d+$/)) score += 10;
    if (product.description && String(product.description).length > 2) score += 5;
    
    // 数据一致性 (30分)
    if (product.price && product.quantity && product.total_amount) {
      const calculatedTotal = product.price * product.quantity;
      const actualTotal = product.total_amount;
      const accuracy = Math.abs(calculatedTotal - actualTotal) / actualTotal;
      if (accuracy < 0.01) score += 20; // 1%以内误差
      else if (accuracy < 0.05) score += 15; // 5%以内误差
      else if (accuracy < 0.1) score += 10; // 10%以内误差
    }
    
    // SKU格式合理性 (额外分)
    if (product.sku && String(product.sku).match(/^[A-Z0-9-]+$/)) score += 10;
    
    return Math.min(score, 100);
  }
}

// 导出便捷函数
export const parseExcelToJSON = ExcelParser.parseToObjects;
export const parseExcelToArrays = ExcelParser.parseToArrays;
export const parseExcelIntelligent = ExcelParser.parseIntelligent;
export const parseExcelForProducts = ExcelParser.parseForProducts;
export const parseExcelToStandardJson = ExcelParser.parseToStandardJson;
export const getCleanProducts = ExcelParser.getCleanProducts;
