-- WedoCRM 产品数据种子文件
-- 简化版：1个产品分类，2个产品

-- ==================== 产品分类数据 ====================
INSERT INTO public.product_categories (
    id, name, name_cn, description, parent_id, sort_order, is_active
) VALUES
(
    'cat-001',
    'Electronics',
    'Electronics',
    'Electronic products and components',
    null,
    1,
    true
),
(
    'cat-002',
    'Textiles',
    'Textiles',
    'Textile products and fabrics',
    null,
    2,
    true
)
ON CONFLICT (id) DO NOTHING;

-- ==================== 产品数据 ====================
INSERT INTO public.products (
    id, sku, part_number, name, name_cn, description, description_cn,
    category_id, supplier_id, specs, unit, moq,
    price_with_tax, price_without_tax, tax_refund_rate, currency,
    packaging_info, weight, volume, images, attachments, hs_code,
    tags, status, notes, ai_status, ai_result
) VALUES
(
    'prod-001',
    'ELE-001',
    'PCB-2024-001',
    'High-Quality PCB Board',
    'High-Quality PCB Board',
    'Professional grade PCB board with excellent conductivity',
    'Professional grade PCB board with excellent conductivity',
    'cat-001',
    'sup-001',
    '{"layers": 4, "thickness": "1.6mm", "material": "FR4", "surface_finish": "HASL"}',
    'PCS',
    100,
    12.50,
    10.00,
    13.00,
    'USD',
    'Anti-static bag, 50pcs per box',
    0.025,
    0.001,
    '{"https://example.com/pcb-001-front.jpg", "https://example.com/pcb-001-back.jpg"}',
    '{"https://example.com/pcb-001-spec.pdf"}',
    '8534.00.90',
    '{"pcb", "electronics", "circuit_board"}',
    'Active',
    'Popular PCB board, steady demand from electronics manufacturers',
    'completed',
    '{"quality_score": 95, "business_insights": ["High demand product", "Good profit margin"], "data_completeness": "excellent"}'
),
(
    'prod-002',
    'TEX-001',
    'COT-2024-001',
    'Premium Cotton Fabric',
    'Premium Cotton Fabric',
    '100% organic cotton fabric, suitable for high-end clothing',
    '100% organic cotton fabric, suitable for high-end clothing',
    'cat-002',
    'sup-002',
    '{"composition": "100% cotton", "weight": "200gsm", "width": "150cm", "finish": "pre-shrunk"}',
    'M',
    500,
    8.50,
    7.50,
    13.00,
    'USD',
    'Rolled on cardboard tube, plastic wrapped',
    0.200,
    0.005,
    '{"https://example.com/cotton-001-texture.jpg", "https://example.com/cotton-001-color.jpg"}',
    '{"https://example.com/cotton-001-cert.pdf"}',
    '5208.11.00',
    '{"cotton", "textile", "organic", "premium"}',
    'Active',
    'High-quality organic cotton, popular with fashion brands',
    'completed',
    '{"quality_score": 88, "business_insights": ["Sustainable product", "Premium market segment"], "data_completeness": "good"}'
)
ON CONFLICT (id) DO NOTHING;
