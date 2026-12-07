package repository

import (
	"context"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"trendlens-core/internal/model"
)

type ResearchRepository interface {
	CreateReport(ctx context.Context, report *model.ResearchReport) error
	GetLatestReportByUserID(ctx context.Context, userID uuid.UUID) (*model.ResearchReport, error)
	GetReportsByUserID(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ResearchReport, error)
	GetReportByID(ctx context.Context, id uuid.UUID) (*model.ResearchReport, error)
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
