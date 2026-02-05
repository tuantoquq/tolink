-- Fix foreign key constraint to properly cascade deletes
-- First, drop the existing constraint if it exists
ALTER TABLE click_stats DROP CONSTRAINT IF EXISTS fk_click_stats_short_url;

-- Add the constraint back with ON DELETE CASCADE
ALTER TABLE click_stats ADD CONSTRAINT fk_click_stats_short_url 
    FOREIGN KEY (short_url_id) REFERENCES short_urls(id) ON DELETE CASCADE;

-- Also ensure any other potential FK constraints are updated
DO $$
BEGIN
    -- Check if constraint exists with different name pattern
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints 
               WHERE constraint_name LIKE '%click_stats%short_url%' 
               AND table_name = 'click_stats') THEN
        -- Get the actual constraint name and drop it
        EXECUTE format('ALTER TABLE click_stats DROP CONSTRAINT %I', 
            (SELECT constraint_name FROM information_schema.table_constraints 
             WHERE constraint_name LIKE '%click_stats%short_url%' 
             AND table_name = 'click_stats' LIMIT 1));
    END IF;
END $$;

-- Add the cascade constraint
ALTER TABLE click_stats ADD CONSTRAINT fk_click_stats_short_url 
    FOREIGN KEY (short_url_id) REFERENCES short_urls(id) ON DELETE CASCADE;
