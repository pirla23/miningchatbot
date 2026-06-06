-- ============================================================================
-- CHECK CURRENT SCHEMA - Run this to see exact table structures
-- ============================================================================

-- 1. Check chats table structure
SELECT 'CHATS TABLE COLUMNS:' as info;
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'chats'
ORDER BY ordinal_position;

-- 2. Check messages table structure
SELECT 'MESSAGES TABLE COLUMNS:' as info;
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'messages'
ORDER BY ordinal_position;

-- 3. Check zerelion_workspace table structure
SELECT 'ZERELION_WORKSPACE TABLE COLUMNS:' as info;
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'zerelion_workspace'
ORDER BY ordinal_position;

-- 4. Check USERS table structure
SELECT 'USERS TABLE COLUMNS:' as info;
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'USERS'
ORDER BY ordinal_position;

-- 5. Check current RLS policies on chats
SELECT 'CHATS RLS POLICIES:' as info;
SELECT 
    schemaname,
    policyname, 
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'chats';

-- 6. Check current RLS policies on messages
SELECT 'MESSAGES RLS POLICIES:' as info;
SELECT 
    schemaname,
    policyname, 
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'messages';

-- 7. Check if RLS is enabled on each table
SELECT 'RLS STATUS:' as info;
SELECT 
    tablename, 
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public'
    AND tablename IN ('chats', 'messages', 'zerelion_workspace', 'USERS')
ORDER BY tablename;
