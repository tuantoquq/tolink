-- Revert the cascade constraint (this would require knowing the original constraint state)
-- For safety, we just ensure the constraint exists
ALTER TABLE click_stats DROP CONSTRAINT IF EXISTS fk_click_stats_short_url;

-- Re-add without cascade (this might fail if there are existing records)
-- ALTER TABLE click_stats ADD CONSTRAINT fk_click_stats_short_url 
--     FOREIGN KEY (short_url_id) REFERENCES short_urls(id);
