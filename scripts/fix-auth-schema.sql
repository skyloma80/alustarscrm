-- =====================================================
-- Fix Supabase Auth Schema - Add missing parent column
-- Issue: refresh_tokens.parent does not exist
-- =====================================================

-- Add parent column to refresh_tokens table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'auth' 
        AND table_name = 'refresh_tokens' 
        AND column_name = 'parent'
    ) THEN
        ALTER TABLE auth.refresh_tokens 
        ADD COLUMN parent VARCHAR(255);
        
        RAISE NOTICE 'Added parent column to auth.refresh_tokens';
    ELSE
        RAISE NOTICE 'parent column already exists in auth.refresh_tokens';
    END IF;
END $$;

-- Add index on parent column for performance
CREATE INDEX IF NOT EXISTS refresh_tokens_parent_idx 
ON auth.refresh_tokens(parent);

-- Verify the fix
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'auth' 
  AND table_name = 'refresh_tokens'
ORDER BY ordinal_position;
