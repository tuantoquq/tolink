-- Drop indexes
DROP INDEX IF EXISTS idx_click_stats_clicked_at;
DROP INDEX IF EXISTS idx_click_stats_short_url_id;

-- Drop table
DROP TABLE IF EXISTS click_stats;
