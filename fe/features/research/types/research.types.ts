export const CONTENT_CATEGORIES = [
  "Debate / Hot Take",
  "Utility Hack",
  "Career Reality",
  "Architecture Deep-Dive",
] as const;

export interface ContentIdea {
  id: string;
  report_id: string;
  category: string;
  topic_title: string;
  viral_hooks: string[];
  visual_hook_direction: string;
  content_outline: string[];
  technical_datapoint: string;
  engagement_cta: string;
  why_it_works: string;
  source_technical_topic: string;
  news_source_url: string;
  community_discussion_url: string;
  inspiration_video_url: string;
  created_at: string;
}

export interface SourceNewsItem {
  source: string;
  topic: string;
  article_url: string;
  discussion_url: string;
  engagement_score: number;
  comments_count: number;
}

export interface ResearchReport {
  id: string;
  user_id: string;
  date: string;
  target_niche: string;
  user_positioning: string;
  raw_news?: SourceNewsItem[];
  created_at: string;
  updated_at: string;
  ideas: ContentIdea[];
}

export interface ResearchTriggerRequest {
  niche?: string;
  user_positioning?: string;
  language?: "id" | "en";
}

export interface AllIdeasResponse {
  ideas: ContentIdea[];
  total: number;
  limit: number;
  offset: number;
}
