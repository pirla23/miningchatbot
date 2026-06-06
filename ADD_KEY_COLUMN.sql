-- ============================================================================
-- ADD KEY COLUMN TO zerelion_workspace
-- ============================================================================

-- 1. First, let's see what columns currently exist
SELECT 'Current zerelion_workspace columns:' as info;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'zerelion_workspace'
ORDER BY ordinal_position;

-- 2. Check if there's already a primary key
SELECT 'Current primary key:' as info;
SELECT kcu.column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_name = 'zerelion_workspace' 
    AND tc.constraint_type = 'PRIMARY KEY';

-- 3. Add 'key' column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'zerelion_workspace' 
        AND column_name = 'key'
    ) THEN
        -- Check if there's already a primary key constraint
        IF EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE table_name = 'zerelion_workspace' 
            AND constraint_type = 'PRIMARY KEY'
        ) THEN
            -- If primary key exists, add column without PRIMARY KEY constraint
            ALTER TABLE zerelion_workspace ADD COLUMN key VARCHAR(255) UNIQUE NOT NULL;
            RAISE NOTICE 'Added key column with UNIQUE constraint (table already has a primary key)';
        ELSE
            -- If no primary key exists, add column with PRIMARY KEY constraint
            ALTER TABLE zerelion_workspace ADD COLUMN key VARCHAR(255) PRIMARY KEY;
            RAISE NOTICE 'Added key column as PRIMARY KEY';
        END IF;
    ELSE
        RAISE NOTICE 'Column key already exists';
    END IF;
END $$;

-- 4. Verify the fix
SELECT 'After fix - zerelion_workspace columns:' as info;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'zerelion_workspace'
ORDER BY ordinal_position;
