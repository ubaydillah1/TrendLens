package service

import (
	"context"
	"errors"
	"fmt"
	"time"
	"trendlens-core/internal/client"
	"trendlens-core/internal/dto"
	"trendlens-core/internal/model"
	"trendlens-core/internal/repository"

	"github.com/google/uuid"
	"gorm.io/datatypes"
	"gorm.io/gorm"
)

type ResearchService interface {
	TriggerResearch(ctx context.Context, userID uuid.UUID, req dto.ResearchTriggerRequest) (*model.ResearchReport, error)
	GetLatestReport(ctx context.Context, userID uuid.UUID) (*model.ResearchReport, error)
	GetReportHistory(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ResearchReport, error)
	GetReportByID(ctx context.Context, userID, reportID uuid.UUID) (*model.ResearchReport, error)
	GetAllIdeas(ctx context.Context, userID uuid.UUID, limit, offset int) (*dto.AllIdeasResponse, error)
	GetAdminUsageSummary(ctx context.Context) (*dto.AdminUsageSummaryResponse, error)
}

type researchService struct {
	researchRepo repository.ResearchRepository
	userRepo     repository.UserRepository
	aiClient     *client.PythonAIClient
}

func NewResearchService(
	researchRepo repository.ResearchRepository,
	userRepo repository.UserRepository,
	aiClient *client.PythonAIClient,
) ResearchService {
	return &researchService{
		researchRepo: researchRepo,
		userRepo:     userRepo,
		aiClient:     aiClient,
	}
}

func (s *researchService) TriggerResearch(ctx context.Context, userID uuid.UUID, req dto.ResearchTriggerRequest) (*model.ResearchReport, error) {
	niche := "AI & Software Engineering"
	positioning := "Pragmatic Senior Backend Engineer, skeptical of AI hype, focuses on real architecture and cost efficiency"
	language := "id"

	settings, err := s.userRepo.GetCreatorSettingsByUserID(ctx, userID)

	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, fmt.Errorf("failed to fetch creator settings: %w", err)
	}

	if settings != nil {
		if settings.Niche != "" {
			niche = settings.Niche
		}
		if settings.UserPositioning != "" {
			positioning = settings.UserPositioning
		}
		if settings.Language != "" {
			language = settings.Language
		}
	}

	if req.Niche != "" {
		niche = req.Niche
	}

	if req.UserPositioning != "" {
		positioning = req.UserPositioning
	}

	if req.Language != "" {
		language = req.Language
	}

	aiResp, err := s.aiClient.RunResearch(ctx, dto.PythonResearchRequest{
		Niche:           niche,
		UserPositioning: positioning,
		Language:        language,
	})

	if err != nil {
		return nil, fmt.Errorf("failed to run AI research: %w", err)
	}

	reportDate := aiResp.Date
	if reportDate == "" {
		reportDate = time.Now().UTC().Format(time.RFC3339)
	}

	ideas := make([]model.ContentIdea, 0, len(aiResp.Ideas))
	for _, item := range aiResp.Ideas {
		ideas = append(ideas, model.ContentIdea{
			Category:               item.Category,
			TopicTitle:             item.TopicTitle,
			ViralHooks:             datatypes.JSONSlice[string](item.ViralHooks),
			VisualHookDirection:    item.VisualHookDirection,
			ContentOutline:         datatypes.JSONSlice[string](item.ContentOutline),
			TechnicalDatapoint:     item.TechnicalDatapoint,
			EngagementCTA:          item.EngagementCTA,
			WhyItWorks:             item.WhyItWorks,
			SourceTechnicalTopic:   item.SourceTechnicalTopic,
			NewsSourceURL:          item.NewsSourceURL,
			CommunityDiscussionURL: item.CommunityDiscussionURL,
			InspirationVideoURL:    item.InspirationVideoURL,
		})
	}

	rawNews := make([]model.SourceNewsItem, 0, len(aiResp.RawNews))
	for _, n := range aiResp.RawNews {
		rawNews = append(rawNews, model.SourceNewsItem{
			Source:          n.Source,
			Topic:           n.Topic,
			ArticleURL:      n.ArticleURL,
			DiscussionURL:   n.DiscussionURL,
			EngagementScore: n.EngagementScore,
			CommentsCount:   n.CommentsCount,
		})
	}

	report := &model.ResearchReport{
		UserID:           userID,
		Date:             reportDate,
		TargetNiche:      aiResp.TargetNiche,
		UserPositioning:  aiResp.UserPositioning,
		RawNews:          datatypes.JSONSlice[model.SourceNewsItem](rawNews),
		PromptTokens:     aiResp.TokenUsage.PromptTokens,
		CompletionTokens: aiResp.TokenUsage.CompletionTokens,
		TotalTokens:      aiResp.TokenUsage.TotalTokens,
		EstimatedCostUSD: aiResp.TokenUsage.EstimatedCostUSD,
		Ideas:            ideas,
	}

	if err := s.researchRepo.CreateReport(ctx, report); err != nil {
		return nil, fmt.Errorf("failed to save research report: %w", err)
	}

	return report, nil
}

func (s *researchService) GetLatestReport(ctx context.Context, userID uuid.UUID) (*model.ResearchReport, error) {
	return s.researchRepo.GetLatestReportByUserID(ctx, userID)
}

func (s *researchService) GetReportHistory(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ResearchReport, error) {
	if limit <= 0 {
		limit = 10
	}
	if limit > 50 {
		limit = 50
	}
	if offset < 0 {
		offset = 0
	}

	return s.researchRepo.GetReportsByUserID(ctx, userID, limit, offset)
}

func (s *researchService) GetReportByID(ctx context.Context, userID, reportID uuid.UUID) (*model.ResearchReport, error) {
	report, err := s.researchRepo.GetReportByID(ctx, reportID)
	if err != nil {
		return nil, err
	}
	if report.UserID != userID {
		return nil, ErrForbidden
	}
	return report, nil
}

func (s *researchService) GetAllIdeas(ctx context.Context, userID uuid.UUID, limit, offset int) (*dto.AllIdeasResponse, error) {
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}
	if offset < 0 {
		offset = 0
	}

	ideas, total, err := s.researchRepo.GetAllIdeasByUserID(ctx, userID, limit, offset)
	if err != nil {
		return nil, err
	}

	return &dto.AllIdeasResponse{
		Ideas:  ideas,
		Total:  total,
		Limit:  limit,
		Offset: offset,
	}, nil
}

func (s *researchService) GetAdminUsageSummary(ctx context.Context) (*dto.AdminUsageSummaryResponse, error) {
	byUser, err := s.researchRepo.GetTokenUsageSummary(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to aggregate token usage: %w", err)
	}

	summary := &dto.AdminUsageSummaryResponse{
		ByUser: byUser,
	}
	if summary.ByUser == nil {
		summary.ByUser = []dto.UserTokenUsage{}
	}

	for _, u := range byUser {
		summary.TotalRuns += u.RunsCount
		summary.TotalPromptTokens += u.PromptTokens
		summary.TotalCompletionTokens += u.CompletionTokens
		summary.TotalTokens += u.TotalTokens
		summary.TotalEstimatedCostUSD += u.EstimatedCostUSD
	}

	return summary, nil
}
