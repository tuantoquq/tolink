-- Create click_stats table for analytics (optional feature)
CREATE TABLE IF NOT EXISTS click_stats (
    id BIGSERIAL PRIMARY KEY,
    short_url_id BIGINT NOT NULL REFERENCES short_urls(id) ON DELETE CASCADE,
    ip_address INET,
    user_agent TEXT,
    referer TEXT,
    clicked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create index for faster lookups by short_url_id
CREATE INDEX IF NOT EXISTS idx_click_stats_short_url_id ON click_stats(short_url_id);
CREATE INDEX IF NOT EXISTS idx_click_stats_clicked_at ON click_stats(clicked_at);
