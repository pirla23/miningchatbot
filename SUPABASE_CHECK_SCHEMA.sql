-- ============================================================================
-- DIAGNOSTIC QUERY - Run this FIRST to see current database state
-- ============================================================================

-- 1. Check what columns exist in zerelion_workspace
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'zerelion_workspace'
ORDER BY ordinal_position;

-- 2. Check primary keys on zerelion_workspace
SELECT 
    kcu.column_name,
    tc.constraint_type
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_name = 'zerelion_workspace' 
    AND tc.constraint_type = 'PRIMARY KEY';

-- 3. Check if chats table exists and its structure
SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'chats'
ORDER BY ordinal_position;

-- 4. Check RLS policies on chats (if table exists)
SELECT 
    schemaname, 
    tablename, 
    policyname, 
    permissive, 
    roles, 
    cmd
FROM pg_policies 
WHERE tablename = 'chats';

-- 5. Check if chats table has RLS enabled
SELECT 
    tablename, 
    rowsecurity 
FROM pg_tables 
WHERE tablename = 'chats';
