-- Create products storage bucket for product images and attachments

-- Create the products bucket if it doesn't exist
INSERT INTO storage.buckets (id, name)
VALUES (
  'products',
  'products'
)
ON CONFLICT (id) DO NOTHING;

-- Drop existing policies if they exist (to make migration idempotent)
DROP POLICY IF EXISTS "Authenticated users can upload products" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can read products" ON storage.objects;
DROP POLICY IF EXISTS "Public can read products" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update products" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete products" ON storage.objects;

-- Policy: Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload products"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'products'
);

-- Policy: Allow authenticated users to read all products
CREATE POLICY "Authenticated users can read products"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'products'
);

-- Policy: Allow public read access (for product images display)
CREATE POLICY "Public can read products"
ON storage.objects FOR SELECT
TO public
USING (
  bucket_id = 'products'
);

-- Policy: Allow authenticated users to update product files
CREATE POLICY "Authenticated users can update products"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'products'
)
WITH CHECK (
  bucket_id = 'products'
);

-- Policy: Allow authenticated users to delete product files
CREATE POLICY "Authenticated users can delete products"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'products'
);

-- Note: Policy descriptions:
-- - "Authenticated users can upload products": Allow authenticated users to upload product images and documents
-- - "Public can read products": Allow public read access for displaying product images
