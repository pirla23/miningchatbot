-- ============================================================================
-- FIX SUPABASE TIMEOUT - Increase statement timeout
-- ============================================================================

-- Set statement timeout to 30 seconds for current session
SET statement_timeout = '30s';

-- Set it globally for all connections (requires superuser, might not work)
-- If the above doesn't work, we'll handle it in the application code instead

-- Verify current timeout setting
SHOW statement_timeout;
