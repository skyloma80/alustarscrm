import { createClient } from '@supabase/supabase-js';

interface DatabaseResult {
  success: boolean;
  inserted_count: number;
  updated_count: number;
  failed_count: number;
  errors: string[];
  inserted_ids: string[];
}

export class ProductDatabaseService {
  /**
   * 保存产品到数据库
   */
  static async saveProductsToDatabase(
    products: any[],
    projectId: string,
    documentId: string,
    updateExisting: boolean,
    supabase: any
  ): Promise<DatabaseResult> {
    const result: DatabaseResult = {
      success: true,
      inserted_count: 0,
      updated_count: 0,
      failed_count: 0,
      errors: [],
      inserted_ids: []
    };

    for (const product of products) {
      try {
        // 转换为数据库格式
        const dbProduct = this.transformToDbFormat(product, projectId, documentId);

        if (updateExisting && product.sku) {
          // 尝试更新现有产品
          const { data: existingProduct } = await supabase
            .from('products')
            .select('id')
            .eq('sku', product.sku)
            .single();

          if (existingProduct) {
            const { error: updateError } = await supabase
              .from('products')
              .update(dbProduct)
              .eq('id', existingProduct.id);

            if (updateError) {
              result.errors.push(`更新产品失败 ${product.sku}: ${updateError.message}`);
              result.failed_count++;
            } else {
              result.updated_count++;
            }
            continue;
          }
        }

        // 插入新产品
        const { data: insertedProduct, error: insertError } = await supabase
          .from('products')
          .insert(dbProduct)
          .select('id')
          .single();

        if (insertError) {
          result.errors.push(`插入产品失败 ${product.name}: ${insertError.message}`);
          result.failed_count++;
        } else {
          result.inserted_count++;
          if (insertedProduct?.id) {
            result.inserted_ids.push(insertedProduct.id);

            // 关联到项目
            await supabase
              .from('products_projects')
              .insert({
                product_id: insertedProduct.id,
                project_id: projectId,
                added_by: 'ai_extraction',
                added_at: new Date().toISOString()
              });
          }
        }

      } catch (error) {
        result.errors.push(`处理产品失败 ${product.name}: ${error instanceof Error ? error.message : '未知错误'}`);
        result.failed_count++;
      }
    }

    result.success = result.failed_count === 0;
    return result;
  }

  /**
   * 转换为数据库格式
   */
  private static transformToDbFormat(product: any, projectId: string, documentId: string): any {
    return {
      sku: product.sku || `AUTO_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      part_number: product.part_number,
      name: product.name,
      name_cn: product.name_cn,
      description: product.description,
      description_cn: product.description_cn,
      specs: product.specs,
      unit: product.unit,
      moq: product.moq,
      price_with_tax: product.price_with_tax,
      price_without_tax: product.price_without_tax,
      tax_refund_rate: product.tax_refund_rate,
      currency: product.currency || 'USD',
      weight: product.weight,
      volume: product.volume,
      packaging_info: product.packaging_info,
      hs_code: product.hs_code,
      tags: product.tags,
      images: product.images,
      attachments: product.attachments,
      notes: product.notes,
      supplier_id: product.supplier_id,
      category_id: product.category_id,
      project_id: projectId, // 保持向后兼容
      ai_status: 'completed',
      ai_result: {
        confidence: product.confidence,
        source_info: product.source_info,
        extracted_from: documentId,
        extracted_at: new Date().toISOString()
      },
      extraction_metadata: {
        source_document_id: documentId,
        extraction_method: 'ai_agent',
        confidence_score: product.confidence || 0.8,
        extracted_at: new Date().toISOString(),
        extractor_version: '1.0.0'
      },
      status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
  }

  /**
   * 获取提取历史
   */
  static async getExtractionHistory(projectId: string, limit: number = 10, supabase: any) {
    const { data, error } = await supabase
      .from('document_processing_jobs')
      .select(`
        *,
        extracted_records (*)
      `)
      .eq('project_id', projectId)
      .eq('agent_name', 'document_product_extractor')
      .order('started_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`获取提取历史失败: ${error.message}`);
    }

    return data || [];
  }

}
