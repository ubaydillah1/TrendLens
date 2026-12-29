package dto

import "trendlens-core/internal/model"

type PythonResearchRequest struct {
	Niche           string `json:"niche"`
	UserPositioning string `json:"user_positioning"`
	Language        string `json:"language,omitempty"`
}

type PythonResearchResponse struct {
	Success bool             `json:"success"`
	Message string           `json:"message"`
	Data    PythonReportData `json:"data"`
}

type PythonSourceNewsItem struct {
	Source          string `json:"source"`
	Topic           string `json:"topic"`
	ArticleURL      string `json:"article_url"`
	DiscussionURL   string `json:"discussion_url"`
	EngagementScore int    `json:"engagement_score"`
	CommentsCount   int    `json:"comments_count"`
}

type PythonReportData struct {
	Date            string                 `json:"date"`
	TargetNiche     string                 `json:"target_niche"`
	UserPositioning string                 `json:"user_positioning"`
	Ideas           []PythonContentIdea    `json:"ideas"`
	RawNews         []PythonSourceNewsItem `json:"raw_news"`
}

type PythonContentIdea struct {
	Category               string   `json:"category"`
	TopicTitle             string   `json:"topic_title"`
	ViralHooks             []string `json:"viral_hooks"`
	VisualHookDirection    string   `json:"visual_hook_direction"`
	ContentOutline         []string `json:"content_outline"`
	TechnicalDatapoint     string   `json:"technical_datapoint"`
	EngagementCTA          string   `json:"engagement_cta"`
	WhyItWorks             string   `json:"why_it_works"`
	SourceTechnicalTopic   string   `json:"source_technical_topic"`
	NewsSourceURL          string   `json:"news_source_url"`
	CommunityDiscussionURL string   `json:"community_discussion_url"`
	InspirationVideoURL    string   `json:"inspiration_video_url"`
}

type ResearchTriggerRequest struct {
	Niche           string `json:"niche,omitempty"`
	UserPositioning string `json:"user_positioning,omitempty"`
	Language        string `json:"language,omitempty" binding:"omitempty,oneof=id en"`
}

type AllIdeasResponse struct {
	Ideas  []model.ContentIdea `json:"ideas"`
	Total  int64               `json:"total"`
	Limit  int                 `json:"limit"`
	Offset int                 `json:"offset"`
}
