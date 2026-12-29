ALTER TABLE research_reports
ADD COLUMN IF NOT EXISTS raw_news JSONB NOT NULL DEFAULT '[]'::jsonb;
