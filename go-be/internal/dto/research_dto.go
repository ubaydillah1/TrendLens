package dto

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

type PythonReportData struct {
	Date            string              `json:"date"`
	TargetNiche     string              `json:"target_niche"`
	UserPositioning string              `json:"user_positioning"`
	Ideas           []PythonContentIdea `json:"ideas"`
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
