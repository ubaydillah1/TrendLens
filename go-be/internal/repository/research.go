package repository

import (
	"context"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"trendlens-core/internal/dto"
	"trendlens-core/internal/model"
)

type ResearchRepository interface {
	CreateReport(ctx context.Context, report *model.ResearchReport) error
	GetLatestReportByUserID(ctx context.Context, userID uuid.UUID) (*model.ResearchReport, error)
	GetReportsByUserID(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ResearchReport, error)
	GetReportByID(ctx context.Context, id uuid.UUID) (*model.ResearchReport, error)
	GetAllIdeasByUserID(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ContentIdea, int64, error)
	GetTokenUsageSummary(ctx context.Context) ([]dto.UserTokenUsage, error)
}

type researchRepository struct {
	db *gorm.DB
}

func NewResearchRepository(db *gorm.DB) ResearchRepository {
	return &researchRepository{db: db}
}

func (r *researchRepository) CreateReport(ctx context.Context, report *model.ResearchReport) error {
	return r.db.WithContext(ctx).Create(report).Error
}

func (r *researchRepository) GetLatestReportByUserID(ctx context.Context, userID uuid.UUID) (*model.ResearchReport, error) {
	var report model.ResearchReport
	err := r.db.WithContext(ctx).
		Preload("Ideas").
		Where("user_id = ?", userID).
		Order("created_at DESC").
		First(&report).Error

	if err != nil {
		return nil, err
	}
	return &report, nil
}

func (r *researchRepository) GetReportsByUserID(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ResearchReport, error) {
	var reports []model.ResearchReport
	err := r.db.WithContext(ctx).
		Where("user_id = ?", userID).
		Order("created_at DESC").
		Limit(limit).
		Offset(offset).
		Find(&reports).Error

	if err != nil {
		return nil, err
	}
	return reports, nil
}

func (r *researchRepository) GetReportByID(ctx context.Context, id uuid.UUID) (*model.ResearchReport, error) {
	var report model.ResearchReport
	err := r.db.WithContext(ctx).
		Preload("Ideas").
		Where("id = ?", id).
		First(&report).Error

	if err != nil {
		return nil, err
	}
	return &report, nil
}

func (r *researchRepository) GetAllIdeasByUserID(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ContentIdea, int64, error) {
	var total int64
	baseQuery := r.db.WithContext(ctx).
		Model(&model.ContentIdea{}).
		Joins("JOIN research_reports ON research_reports.id = content_ideas.report_id").
		Where("research_reports.user_id = ?", userID)

	if err := baseQuery.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	var ideas []model.ContentIdea
	err := baseQuery.
		Order("content_ideas.created_at DESC").
		Limit(limit).
		Offset(offset).
		Find(&ideas).Error
	if err != nil {
		return nil, 0, err
	}

	return ideas, total, nil
}

func (r *researchRepository) GetTokenUsageSummary(ctx context.Context) ([]dto.UserTokenUsage, error) {
	var rows []dto.UserTokenUsage
	err := r.db.WithContext(ctx).
		Model(&model.ResearchReport{}).
		Select(
			"user_id::text AS user_id, " +
				"COUNT(*) AS runs_count, " +
				"COALESCE(SUM(prompt_tokens), 0) AS prompt_tokens, " +
				"COALESCE(SUM(completion_tokens), 0) AS completion_tokens, " +
				"COALESCE(SUM(total_tokens), 0) AS total_tokens, " +
				"COALESCE(SUM(estimated_cost_usd), 0) AS estimated_cost_usd",
		).
		Group("user_id").
		Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	return rows, nil
}
