-- ============================================================================
-- FINAL COMPLETE FIX - Run this to fix ALL remaining issues
-- ============================================================================

-- 1. Add missing 'updated_at' column to zerelion_workspace
-- ============================================================================
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'zerelion_workspace' 
        AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE zerelion_workspace ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
        RAISE NOTICE '✅ Added updated_at column to zerelion_workspace';
    ELSE
        RAISE NOTICE 'ℹ️ Column updated_at already exists in zerelion_workspace';
    END IF;
END $$;

-- 2. Make user_id NULLABLE in chats table (allow anonymous users)
-- ============================================================================
DO $$
BEGIN
    -- Check if user_id has NOT NULL constraint
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'chats' 
        AND column_name = 'user_id' 
        AND is_nullable = 'NO'
    ) THEN
        ALTER TABLE chats ALTER COLUMN user_id DROP NOT NULL;
        RAISE NOTICE '✅ Made user_id NULLABLE in chats table';
    ELSE
        RAISE NOTICE 'ℹ️ user_id is already NULLABLE in chats table';
    END IF;
END $$;

-- 3. Drop ALL existing RLS policies on chats
-- ============================================================================
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE tablename = 'chats'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON chats', pol.policyname);
        RAISE NOTICE 'Dropped policy: %', pol.policyname;
    END LOOP;
END $$;

-- 4. Create new permissive RLS policies for chats
-- ============================================================================

-- Allow ALL users (authenticated and anonymous) to INSERT
CREATE POLICY "chats_insert_policy" 
ON chats FOR INSERT 
WITH CHECK (true);

-- Allow authenticated users to SELECT their own chats
CREATE POLICY "chats_select_authenticated" 
ON chats FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

-- Allow anonymous users to SELECT chats with NULL user_id
CREATE POLICY "chats_select_anonymous" 
ON chats FOR SELECT 
TO anon
USING (user_id IS NULL);

-- Allow authenticated users to UPDATE their own chats
CREATE POLICY "chats_update_authenticated" 
ON chats FOR UPDATE 
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Allow anonymous users to UPDATE chats with NULL user_id
CREATE POLICY "chats_update_anonymous" 
ON chats FOR UPDATE 
TO anon
USING (user_id IS NULL)
WITH CHECK (user_id IS NULL);

-- Allow authenticated users to DELETE their own chats
CREATE POLICY "chats_delete_authenticated" 
ON chats FOR DELETE 
TO authenticated
USING (auth.uid() = user_id);

-- Allow anonymous users to DELETE chats with NULL user_id
CREATE POLICY "chats_delete_anonymous" 
ON chats FOR DELETE 
TO anon
USING (user_id IS NULL);

-- 5. Ensure RLS is enabled on chats
-- ============================================================================
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;

-- 6. Create trigger to auto-update updated_at in zerelion_workspace
-- ============================================================================
CREATE OR REPLACE FUNCTION update_zerelion_workspace_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS trigger_zerelion_workspace_updated_at ON zerelion_workspace;
CREATE TRIGGER trigger_zerelion_workspace_updated_at 
BEFORE UPDATE ON zerelion_workspace 
FOR EACH ROW 
EXECUTE FUNCTION update_zerelion_workspace_updated_at();

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Check zerelion_workspace columns
SELECT '=== ZERELION_WORKSPACE COLUMNS ===' as section;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'zerelion_workspace'
ORDER BY ordinal_position;

-- Check chats table - user_id nullable status
SELECT '=== CHATS user_id NULLABLE STATUS ===' as section;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'chats' AND column_name = 'user_id';

-- Check chats RLS policies
SELECT '=== CHATS RLS POLICIES ===' as section;
SELECT policyname, cmd, roles
FROM pg_policies 
WHERE tablename = 'chats'
ORDER BY policyname;

-- Check messages RLS policies
SELECT '=== MESSAGES RLS POLICIES ===' as section;
SELECT policyname, cmd, roles
FROM pg_policies 
WHERE tablename = 'messages'
ORDER BY policyname;

-- Final status
SELECT '=== ✅ ALL FIXES APPLIED ===' as status;
