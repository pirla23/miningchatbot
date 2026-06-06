-- ============================================================================
-- COMPLETE SUPABASE FIX - Run this to fix all issues
-- ============================================================================

-- 1. Add the missing 'value' JSONB column to zerelion_workspace
-- ============================================================================
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'zerelion_workspace' 
        AND column_name = 'value'
    ) THEN
        ALTER TABLE zerelion_workspace ADD COLUMN value JSONB;
        RAISE NOTICE 'Added value JSONB column to zerelion_workspace';
    ELSE
        RAISE NOTICE 'Column value already exists in zerelion_workspace';
    END IF;
END $$;

-- 2. Drop ALL existing RLS policies on chats table
-- ============================================================================
DROP POLICY IF EXISTS "Users can insert their own chats" ON chats;
DROP POLICY IF EXISTS "Users can view their own chats" ON chats;
DROP POLICY IF EXISTS "Users can update their own chats" ON chats;
DROP POLICY IF EXISTS "Users can delete their own chats" ON chats;
DROP POLICY IF EXISTS "Allow anonymous inserts to chats" ON chats;
DROP POLICY IF EXISTS "Allow all inserts to chats" ON chats;
DROP POLICY IF EXISTS "Allow all operations on chats" ON chats;

-- 3. Create NEW RLS policies that allow BOTH authenticated and anonymous users
-- ============================================================================

-- Allow ANYONE (authenticated or anonymous) to insert chats
CREATE POLICY "Allow all inserts to chats" 
ON chats FOR INSERT 
WITH CHECK (true);

-- Allow authenticated users to view their own chats
CREATE POLICY "Authenticated users view own chats" 
ON chats FOR SELECT 
TO authenticated 
USING (auth.uid() = user_id);

-- Allow anonymous users to view chats where user_id is NULL
CREATE POLICY "Anonymous users view unassigned chats" 
ON chats FOR SELECT 
TO anon
USING (user_id IS NULL);

-- Allow authenticated users to update their own chats
CREATE POLICY "Authenticated users update own chats" 
ON chats FOR UPDATE 
TO authenticated 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Allow anonymous users to update chats where user_id is NULL
CREATE POLICY "Anonymous users update unassigned chats" 
ON chats FOR UPDATE 
TO anon
USING (user_id IS NULL)
WITH CHECK (user_id IS NULL);

-- Allow authenticated users to delete their own chats
CREATE POLICY "Authenticated users delete own chats" 
ON chats FOR DELETE 
TO authenticated 
USING (auth.uid() = user_id);

-- Allow anonymous users to delete chats where user_id is NULL
CREATE POLICY "Anonymous users delete unassigned chats" 
ON chats FOR DELETE 
TO anon
USING (user_id IS NULL);

-- 4. Do the same for 'messages' table (if it exists)
-- ============================================================================

-- Check if messages table exists and enable RLS
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'messages') THEN
        -- Enable RLS on messages table
        ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on messages table';
        
        -- Drop existing policies
        DROP POLICY IF EXISTS "Users can insert messages" ON messages;
        DROP POLICY IF EXISTS "Users can view messages" ON messages;
        DROP POLICY IF EXISTS "Users can update messages" ON messages;
        DROP POLICY IF EXISTS "Users can delete messages" ON messages;
        DROP POLICY IF EXISTS "Allow all operations on messages" ON messages;
        
        -- Create permissive policy for all operations
        CREATE POLICY "Allow all operations on messages" 
        ON messages FOR ALL 
        USING (true)
        WITH CHECK (true);
        
        RAISE NOTICE 'Created permissive policies on messages table';
    ELSE
        RAISE NOTICE 'Messages table does not exist, skipping';
    END IF;
END $$;

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Check zerelion_workspace columns
SELECT 'zerelion_workspace columns:' as info;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'zerelion_workspace'
ORDER BY ordinal_position;

-- Check chats RLS policies
SELECT 'chats RLS policies:' as info;
SELECT policyname, cmd, roles
FROM pg_policies 
WHERE tablename = 'chats';

-- Check messages RLS policies (if table exists)
SELECT 'messages RLS policies:' as info;
SELECT policyname, cmd, roles
FROM pg_policies 
WHERE tablename = 'messages';

-- ============================================================================
-- DONE! All issues should be fixed now.
-- ============================================================================
