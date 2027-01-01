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

type PythonTokenUsage struct {
	PromptTokens     int     `json:"prompt_tokens"`
	CompletionTokens int     `json:"completion_tokens"`
	TotalTokens      int     `json:"total_tokens"`
	EstimatedCostUSD float64 `json:"estimated_cost_usd"`
}

type PythonReportData struct {
	Date            string                 `json:"date"`
	TargetNiche     string                 `json:"target_niche"`
	UserPositioning string                 `json:"user_positioning"`
	Ideas           []PythonContentIdea    `json:"ideas"`
	RawNews         []PythonSourceNewsItem `json:"raw_news"`
	TokenUsage      PythonTokenUsage       `json:"token_usage"`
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

type UserTokenUsage struct {
	UserID           string  `json:"user_id"`
	RunsCount        int64   `json:"runs_count"`
	PromptTokens     int64   `json:"prompt_tokens"`
	CompletionTokens int64   `json:"completion_tokens"`
	TotalTokens      int64   `json:"total_tokens"`
	EstimatedCostUSD float64 `json:"estimated_cost_usd"`
}

type AdminUsageSummaryResponse struct {
	TotalRuns             int64            `json:"total_runs"`
	TotalPromptTokens     int64            `json:"total_prompt_tokens"`
	TotalCompletionTokens int64            `json:"total_completion_tokens"`
	TotalTokens           int64            `json:"total_tokens"`
	TotalEstimatedCostUSD float64          `json:"total_estimated_cost_usd"`
	ByUser                []UserTokenUsage `json:"by_user"`
}
