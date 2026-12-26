//go:build integration

package repository

import (
	"context"
	"errors"
	"fmt"
	"testing"
	"time"

	"trendlens-core/internal/model"

	"github.com/google/uuid"
	"gorm.io/datatypes"
	"gorm.io/gorm"
)

func TestResearchRepository_Integration(t *testing.T) {
	db := openTestDB(t)
	userRepo := NewUserRepository(db)
	researchRepo := NewResearchRepository(db)
	ctx := context.Background()

	uid := uuid.New()
	user := &model.User{
		ID:           uid,
		Name:         "Research Test User",
		Email:        fmt.Sprintf("res-%s@example.com", uid.String()),
		PasswordHash: "hashed",
		Role:         model.RoleUser,
	}

	t.Cleanup(func() {
		_ = db.Exec("DELETE FROM users WHERE id = ?", uid).Error
	})

	if err := userRepo.CreateUser(ctx, user); err != nil {
		t.Fatalf("CreateUser failed: %v", err)
	}

	r1 := &model.ResearchReport{
		UserID:          uid,
		Date:            "2026-12-25",
		TargetNiche:     "Go",
		UserPositioning: "Backend",
		CreatedAt:       time.Now().Add(-time.Hour),
		Ideas: []model.ContentIdea{
			{
				Category:       "Hot Take",
				TopicTitle:     "Old Idea",
				ViralHooks:     datatypes.JSONSlice[string]{"Hook 1"},
				ContentOutline: datatypes.JSONSlice[string]{"Point 1"},
			},
		},
	}
	if err := researchRepo.CreateReport(ctx, r1); err != nil {
		t.Fatalf("CreateReport r1 failed: %v", err)
	}

	r2 := &model.ResearchReport{
		UserID:          uid,
		Date:            "2026-12-26",
		TargetNiche:     "AI",
		UserPositioning: "Staff",
		CreatedAt:       time.Now(),
		Ideas: []model.ContentIdea{
			{
				Category:       "Deep Dive",
				TopicTitle:     "Latest Idea",
				ViralHooks:     datatypes.JSONSlice[string]{"Hook A", "Hook B"},
				ContentOutline: datatypes.JSONSlice[string]{"Step 1", "Step 2"},
			},
		},
	}
	if err := researchRepo.CreateReport(ctx, r2); err != nil {
		t.Fatalf("CreateReport r2 failed: %v", err)
	}

	latest, err := researchRepo.GetLatestReportByUserID(ctx, uid)
	if err != nil {
		t.Fatalf("GetLatestReportByUserID failed: %v", err)
	}
	if latest.ID != r2.ID || len(latest.Ideas) != 1 || latest.Ideas[0].TopicTitle != "Latest Idea" {
		t.Fatalf("unexpected latest report: %+v", latest)
	}

	history, err := researchRepo.GetReportsByUserID(ctx, uid, 1, 0)
	if err != nil {
		t.Fatalf("GetReportsByUserID failed: %v", err)
	}
	if len(history) != 1 || history[0].ID != r2.ID {
		t.Fatalf("unexpected history page: %+v", history)
	}

	byID, err := researchRepo.GetReportByID(ctx, r1.ID)
	if err != nil {
		t.Fatalf("GetReportByID failed: %v", err)
	}
	if byID.ID != r1.ID || len(byID.Ideas) != 1 {
		t.Fatalf("unexpected report by ID: %+v", byID)
	}

	if _, err := researchRepo.GetLatestReportByUserID(ctx, uuid.New()); !errors.Is(err, gorm.ErrRecordNotFound) {
		t.Fatalf("expected ErrRecordNotFound for GetLatestReportByUserID, got %v", err)
	}
	if _, err := researchRepo.GetReportByID(ctx, uuid.New()); !errors.Is(err, gorm.ErrRecordNotFound) {
		t.Fatalf("expected ErrRecordNotFound for GetReportByID, got %v", err)
	}

	canceledCtx, cancel := context.WithCancel(ctx)
	cancel()
	if _, err := researchRepo.GetReportsByUserID(canceledCtx, uid, 10, 0); !errors.Is(err, context.Canceled) {
		t.Fatalf("expected context.Canceled for GetReportsByUserID, got %v", err)
	}
}
