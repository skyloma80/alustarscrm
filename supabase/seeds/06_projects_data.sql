-- AluStartsCRM Project Seed Data
-- 2 test projects with different stages and types
-- Based on database structure in 06_project_tables.sql

-- First check what customers exist
DO $$
DECLARE
    customer1_id TEXT;
    customer2_id TEXT;
    user_id UUID;
BEGIN
    -- Get existing customer IDs
    SELECT id INTO customer1_id FROM public.customers LIMIT 1 OFFSET 0;
    SELECT id INTO customer2_id FROM public.customers LIMIT 1 OFFSET 1;
    
    -- Get the admin user ID (should exist after registration)
    SELECT id INTO user_id FROM auth.users WHERE email = 'admin@alustars.com' LIMIT 1;
    
    -- If admin user doesn't exist, use any existing user or skip
    IF user_id IS NULL THEN
        SELECT id INTO user_id FROM auth.users LIMIT 1;
    END IF;
    
    -- If still no user exists, skip project creation
    IF user_id IS NULL THEN
        RAISE NOTICE 'No users found. Please register admin user first.';
        RETURN;
    END IF;

    -- Insert test projects
    INSERT INTO public.projects (
        id,
        project_number,
        name,
        customer_id,
        customer_name,
        type,
        status,
        stage,
        priority,
        incoterm,
        port_of_loading,
        port_of_destination,
        currency,
        exchange_rate,
        estimated_value,
        probability,
        tags,
        notes,
        owner_id,
        created_by,
        expected_close_date,
        created_at,
        updated_at
    ) VALUES
    -- Project 1: Active electronics project
    (
        'proj_electronics_2024_001',
        'PRJ-2024-001',
        'Consumer Electronics Export Project',
        customer1_id,
        'Electronics Export Deal',
        'Standard',
        'Active',
        'Quotation',
        'High',
        'FOB',
        'Shanghai',
        'Los Angeles',
        'USD',
        1.0000,
        125000.00,
        75,
        ARRAY['electronics', 'export', 'consumer'],
        'Large order for consumer electronics. Client showing strong interest.',
        user_id,
        user_id,
        (CURRENT_DATE + INTERVAL '30 days')::TIMESTAMPTZ,
        (CURRENT_TIMESTAMP - INTERVAL '25 days'),
        (CURRENT_TIMESTAMP - INTERVAL '5 days')
    ),

    -- Project 2: Industrial machinery inquiry 
    (
        'proj_machinery_2024_002',
        'PRJ-2024-002',
        'Industrial Machinery Import Deal',
        COALESCE(customer2_id, customer1_id), -- Use second customer or fallback to first
        'Machinery Import Project',
        'Custom',
        'Lead',
        'Inquiry',
        'Normal',
        'CIF',
        'Hamburg',
        'New York',
        'EUR',
        0.9200,
        89000.00,
        45,
        ARRAY['machinery', 'industrial', 'import'],
        'Custom industrial machinery project. Client evaluating multiple suppliers.',
        user_id,
        user_id,
        (CURRENT_DATE + INTERVAL '60 days')::TIMESTAMPTZ,
        (CURRENT_TIMESTAMP - INTERVAL '10 days'),
        (CURRENT_TIMESTAMP - INTERVAL '2 days')
    );

    RAISE NOTICE 'Successfully inserted 2 projects';
    
END $$;

-- Display results
SELECT 
    project_number,
    name,
    customer_name,
    status,
    stage,
    priority,
    estimated_value,
    currency,
    probability || '%' as success_probability,
    expected_close_date
FROM public.projects
ORDER BY created_at DESC;
