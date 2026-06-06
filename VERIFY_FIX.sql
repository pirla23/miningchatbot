-- Quick verification to see if all fixes were applied

-- 1. Check if 'value' column exists in zerelion_workspace
SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'zerelion_workspace' 
            AND column_name = 'value'
        ) THEN '✅ value column EXISTS in zerelion_workspace'
        ELSE '❌ value column MISSING in zerelion_workspace'
    END as status;

-- 2. Check chats RLS policies
SELECT '--- CHATS RLS POLICIES ---' as section;
SELECT policyname, cmd, roles
FROM pg_policies 
WHERE tablename = 'chats';

-- 3. Check messages RLS policies  
SELECT '--- MESSAGES RLS POLICIES ---' as section;
SELECT policyname, cmd, roles
FROM pg_policies 
WHERE tablename = 'messages';

-- 4. Count policies
SELECT 
    'chats has ' || COUNT(*) || ' RLS policies' as status
FROM pg_policies 
WHERE tablename = 'chats';
