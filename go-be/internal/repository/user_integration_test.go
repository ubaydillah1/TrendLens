//go:build integration

package repository

import (
	"context"
	"errors"
	"fmt"
	"testing"

	"trendlens-core/internal/model"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

func TestUserRepository_Integration(t *testing.T) {
	db := openTestDB(t)
	repo := NewUserRepository(db)
	ctx := context.Background()

	uid := uuid.New()
	email := fmt.Sprintf("inttest-%s@example.com", uid.String())

	user := &model.User{
		ID:           uid,
		Name:         "Integration User",
		Email:        email,
		PasswordHash: "hashed-secret",
		Role:         model.RoleUser,
	}

	t.Cleanup(func() {
		_ = db.Exec("DELETE FROM users WHERE id = ?", uid).Error
	})

	if err := repo.CreateUser(ctx, user); err != nil {
		t.Fatalf("CreateUser failed: %v", err)
	}

	byEmail, err := repo.GetUserByEmail(ctx, email)
	if err != nil {
		t.Fatalf("GetUserByEmail failed: %v", err)
	}
	if byEmail.ID != uid || byEmail.Role != model.RoleUser {
		t.Fatalf("unexpected user from GetUserByEmail: %+v", byEmail)
	}

	if _, err := repo.GetUserByEmail(ctx, "nonexistent-"+email); !errors.Is(err, gorm.ErrRecordNotFound) {
		t.Fatalf("expected ErrRecordNotFound, got %v", err)
	}

	// UpsertCreatorSettings: insert first
	settings := &model.CreatorSettings{
		UserID:          uid,
		Niche:           "Go Backend",
		UserPositioning: "Pragmatic Engineer",
		ScheduleHour:    6,
	}
	if err := repo.UpsertCreatorSettings(ctx, settings); err != nil {
		t.Fatalf("UpsertCreatorSettings (insert) failed: %v", err)
	}

	// UpsertCreatorSettings: update on conflict(user_id)
	updatedSettings := &model.CreatorSettings{
		UserID:          uid,
		Niche:           "AI Systems",
		UserPositioning: "Staff Engineer",
		Language:        "en",
		ScheduleHour:    9,
	}
	if err := repo.UpsertCreatorSettings(ctx, updatedSettings); err != nil {
		t.Fatalf("UpsertCreatorSettings (update) failed: %v", err)
	}

	gotSettings, err := repo.GetCreatorSettingsByUserID(ctx, uid)
	if err != nil {
		t.Fatalf("GetCreatorSettingsByUserID failed: %v", err)
	}
	if gotSettings.Niche != "AI Systems" || gotSettings.Language != "en" || gotSettings.ScheduleHour != 9 {
		t.Fatalf("unexpected settings after upsert: %+v", gotSettings)
	}

	// GetUserByID should preload Settings
	byID, err := repo.GetUserByID(ctx, uid)
	if err != nil {
		t.Fatalf("GetUserByID failed: %v", err)
	}
	if byID.Settings == nil || byID.Settings.Niche != "AI Systems" {
		t.Fatalf("expected preloaded Settings, got %+v", byID.Settings)
	}

	if _, err := repo.GetUserByID(ctx, uuid.New()); !errors.Is(err, gorm.ErrRecordNotFound) {
		t.Fatalf("expected ErrRecordNotFound for GetUserByID, got %v", err)
	}
	if _, err := repo.GetCreatorSettingsByUserID(ctx, uuid.New()); !errors.Is(err, gorm.ErrRecordNotFound) {
		t.Fatalf("expected ErrRecordNotFound for GetCreatorSettingsByUserID, got %v", err)
	}

	users, err := repo.ListUsers(ctx)
	if err != nil {
		t.Fatalf("ListUsers failed: %v", err)
	}
	found := false
	for _, u := range users {
		if u.ID == uid {
			found = true
			break
		}
	}
	if !found {
		t.Fatalf("expected created user %v in ListUsers output", uid)
	}
}
