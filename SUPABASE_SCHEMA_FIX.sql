-- ============================================================================
-- SUPABASE SCHEMA FIX
-- Run this SQL in your Supabase SQL Editor to fix the database errors
-- ============================================================================

-- 1. Fix zerelion_workspace table (add missing 'key' and 'value' columns)
-- ============================================================================
-- First, check if the table exists and add missing columns
DO $$ 
BEGIN
    -- Add 'key' column if it doesn't exist (without PRIMARY KEY constraint)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'zerelion_workspace' 
        AND column_name = 'key'
    ) THEN
        ALTER TABLE zerelion_workspace ADD COLUMN key TEXT;
    END IF;

    -- Add 'value' JSONB column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'zerelion_workspace' 
        AND column_name = 'value'
    ) THEN
        ALTER TABLE zerelion_workspace ADD COLUMN value JSONB;
    END IF;
END $$;

-- Add unique constraint on 'key' column if it doesn't already exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'zerelion_workspace_key_unique'
    ) THEN
        ALTER TABLE zerelion_workspace ADD CONSTRAINT zerelion_workspace_key_unique UNIQUE (key);
    END IF;
END $$;

-- 2. Create 'chats' table if it doesn't exist
-- ============================================================================
CREATE TABLE IF NOT EXISTS chats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id TEXT NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    messages JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create index on session_id for faster lookups
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_chats_session_id ON chats(session_id);
CREATE INDEX IF NOT EXISTS idx_chats_user_id ON chats(user_id);

-- 4. Enable Row Level Security (RLS) on chats table
-- ============================================================================
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;

-- 5. Drop existing policies (if any) to avoid conflicts
-- ============================================================================
DROP POLICY IF EXISTS "Users can insert their own chats" ON chats;
DROP POLICY IF EXISTS "Users can view their own chats" ON chats;
DROP POLICY IF EXISTS "Users can update their own chats" ON chats;
DROP POLICY IF EXISTS "Users can delete their own chats" ON chats;
DROP POLICY IF EXISTS "Allow anonymous inserts to chats" ON chats;

-- 6. Create RLS policies for authenticated users
-- ============================================================================
-- Allow users to insert their own chats
CREATE POLICY "Users can insert their own chats" 
ON chats FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = user_id);

-- Allow users to view their own chats
CREATE POLICY "Users can view their own chats" 
ON chats FOR SELECT 
TO authenticated 
USING (auth.uid() = user_id);

-- Allow users to update their own chats
CREATE POLICY "Users can update their own chats" 
ON chats FOR UPDATE 
TO authenticated 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Allow users to delete their own chats
CREATE POLICY "Users can delete their own chats" 
ON chats FOR DELETE 
TO authenticated 
USING (auth.uid() = user_id);

-- 7. OPTIONAL: Allow anonymous inserts (if you want to allow unauthenticated chat)
-- ============================================================================
-- Uncomment this if you want to allow users to chat without logging in
-- CREATE POLICY "Allow anonymous inserts to chats" 
-- ON chats FOR INSERT 
-- TO anon 
-- WITH CHECK (true);

-- 8. Create function to update updated_at timestamp
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 9. Create trigger to auto-update updated_at
-- ============================================================================
DROP TRIGGER IF EXISTS update_chats_updated_at ON chats;
CREATE TRIGGER update_chats_updated_at 
BEFORE UPDATE ON chats 
FOR EACH ROW 
EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- VERIFICATION QUERIES (Run these to verify the fix)
-- ============================================================================

-- Check zerelion_workspace columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'zerelion_workspace';

-- Check chats table structure
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'chats';

-- Check RLS policies on chats table
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'chats';

-- ============================================================================
-- DONE! Your Supabase database schema is now fixed.
-- ============================================================================
