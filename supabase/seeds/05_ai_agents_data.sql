-- WedoCRM AI Agent Document Extractor (Clean English Version)
-- Fixed encoding issues by using English only

-- Insert document product extractor agent
INSERT INTO ai_agents (
  id,
  name,
  display_name,
  description,
  category,
  ai_provider,
  ai_model,
  ai_temperature,
  ai_max_tokens,
  status,
  version,
  created_by,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid(),
  'document_product_extractor',
  'Document Product Extractor',
  'Intelligently extract product information from various documents and store in structured database format',
  'document',
  'deepseek',
  'deepseek-reasoner',
  0.3,
  8000,
  'active',
  '1.0.0',
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', -- Admin user ID from 00_user.sql
  now(),
  now()
) ON CONFLICT (name) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  description = EXCLUDED.description,
  updated_at = now();

-- Get the created Agent ID and insert prompt configuration
DO $$
DECLARE
  agent_uuid TEXT;
BEGIN
  SELECT id::text INTO agent_uuid FROM ai_agents WHERE name = 'document_product_extractor';
  
  -- Delete existing data for this agent first
  DELETE FROM agent_prompts WHERE agent_id = agent_uuid;
  
  -- Insert prompt configuration
  INSERT INTO agent_prompts (
    id,
    agent_id,
    system_prompt,
    user_prompt_template,
    prompt_variables,
    version,
    is_active,
    created_at
  ) VALUES (
    gen_random_uuid(),
    agent_uuid,
    'You are a professional document analysis and product data extraction expert. Your task is to accurately extract product-related information from various types of documents and convert them into standard database format.

Core Capabilities:
1. **Multi-format Document Parsing**: Support Excel, PDF, Word, images and other formats
2. **Intelligent Field Recognition**: Automatically identify product names, specifications, prices, descriptions and other key information
3. **Data Standardization**: Convert extracted data to standardized database field format
4. **Quality Assessment**: Confidence scoring for extraction results
5. **Error Handling**: Identify and flag potential data errors

Output Requirements:
- Must return valid JSON format
- Include products array with complete database fields for each product
- Provide confidence score (0-1)
- Include extraction_details

Important Notes:
- SKU is required and must be unique, prefer using part_number as SKU, if part_number does not exist then generate based on product name
- name is required field, must extract product name
- part_number is usually manufacturer part number, if exists then fill both sku and part_number fields
- For missing fields, set to null rather than empty string
- Price related fields (price, price_with_tax, price_without_tax, cost) must be numeric
- Standardize quantity units: pcs, kg, m, set, box etc
- Unify weight unit to kg, volume unit to m³
- Use standard currency codes: USD, CNY, EUR etc
- specs field stores technical specifications as JSON object
- tags field is string array for product classification tags',

    'Please analyze the following {{document_type}} document and extract product information:

## Document Information
- File name: {{document_name}}
- Project ID: {{project_id}}
- Document type: {{document_type}}

## Target Data Structure
Please convert extracted product information to the following standard format (strictly matching database table structure):
```json
{
  "products": [
    {
      "sku": "Product SKU code (required, unique, prefer part_number)",
      "part_number": "Part number/model (same as sku or null)",
      "name": "Product name (required)", 
      "name_cn": "Chinese product name (optional)",
      "description": "Product description",
      "description_cn": "Chinese description (optional)",
      "category_id": "Product category ID (use existing or null)",
      "supplier_id": "Supplier ID (if identifiable)",
      "specs": {
        "key1": "Technical specification 1",
        "key2": "Technical specification 2"
      },
      "unit": "Measurement unit (pcs, kg, m, set, box, etc.)",
      "moq": 100,
      "price_with_tax": 12.50,
      "price_without_tax": 10.00,
      "tax_refund_rate": 13.00,
      "currency": "USD",
      "packaging_info": "Packaging description",
      "weight": 0.5,
      "volume": 0.001,
      "images": ["image_url1", "image_url2"],
      "attachments": ["attachment_url1"],
      "hs_code": "Customs HS code",
      "tags": ["tag1", "tag2", "tag3"],
      "status": "Active",
      "notes": "Additional notes",
      "ai_status": "completed",
      "ai_result": {
        "quality_score": 95,
        "business_insights": ["insight1", "insight2"],
        "data_completeness": "excellent"
      },
      "extraction_metadata": {
        "source_document": "{{document_name}}",
        "extraction_method": "ai_analysis",
        "confidence": 0.95,
        "extracted_at": "2024-01-01T00:00:00Z"
      }
    }
  ],
  "extraction_summary": {
    "total_products": 1,
    "confidence_average": 0.95,
    "quality_assessment": "excellent",
    "processing_notes": ["Note 1", "Note 2"]
  }
}
```

## Document Content
{{document_content}}

## Instructions
1. Carefully analyze the document content
2. Extract all identifiable products
3. Map data to the exact field structure above
4. Ensure SKUs are unique within the extraction
5. Set confidence scores based on data clarity
6. Include business insights where applicable
7. Return only valid JSON, no additional text',

    jsonb_build_array(
      jsonb_build_object(
        'name', 'document_type',
        'description', 'Document type (Excel, PDF, Word, etc.)',
        'required', true,
        'type', 'string'
      ),
      jsonb_build_object(
        'name', 'document_name',
        'description', 'Original document filename',
        'required', true,
        'type', 'string'
      ),
      jsonb_build_object(
        'name', 'project_id',
        'description', 'Associated project identifier',
        'required', true,
        'type', 'string'
      ),
      jsonb_build_object(
        'name', 'document_content',
        'description', 'Extracted text content from document',
        'required', true,
        'type', 'string'
      ),
      jsonb_build_object(
        'name', 'quality_threshold',
        'description', 'Minimum confidence score for product extraction (0-1)',
        'required', false,
        'type', 'number',
        'default', 0.6
      )
    ),
    '1.0.0',
    true,
    now()
  );


END $$;

-- Display success message
DO $$
BEGIN
    RAISE NOTICE '=====================================';
    RAISE NOTICE '  AI Agent Import Completed Successfully!';
    RAISE NOTICE '=====================================';
    RAISE NOTICE 'Agent: Document Product Extractor';
    RAISE NOTICE 'Provider: DeepSeek';
    RAISE NOTICE 'Model: deepseek-reasoner';
    RAISE NOTICE 'Status: Active';
    RAISE NOTICE '';
    RAISE NOTICE 'The agent is now ready to extract product';
    RAISE NOTICE 'information from various document formats.';
    RAISE NOTICE '=====================================';
END $$;
