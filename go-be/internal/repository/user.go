package repository

import (
	"context"
	"trendlens-core/internal/model"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type UserRepository interface {
	CreateUser(ctx context.Context, user *model.User) error
	GetUserByEmail(ctx context.Context, email string) (*model.User, error)
	GetUserByID(ctx context.Context, id uuid.UUID) (*model.User, error)
	ListUsers(ctx context.Context) ([]model.User, error)
	GetCreatorSettingsByUserID(ctx context.Context, userID uuid.UUID) (*model.CreatorSettings, error)
	UpsertCreatorSettings(ctx context.Context, settings *model.CreatorSettings) error
}

type userRepository struct {
	db *gorm.DB
}

func NewUserRepository(db *gorm.DB) UserRepository {
	return &userRepository{db: db}
}

func (r *userRepository) CreateUser(ctx context.Context, user *model.User) error {
	return r.db.WithContext(ctx).Create(&user).Error
}

func (r *userRepository) GetUserByEmail(ctx context.Context, email string) (*model.User, error) {
	var user model.User

	err := r.db.WithContext(ctx).Where("email = ?", email).First(&user).Error

	if err != nil {
		return nil, err
	}

	return &user, nil

}

func (r *userRepository) GetUserByID(ctx context.Context, id uuid.UUID) (*model.User, error) {
	var user model.User
	err := r.db.WithContext(ctx).Preload("Settings").Where("id = ?", id).First(&user).Error

	if err != nil {
		return nil, err
	}

	return &user, nil
}

func (r *userRepository) ListUsers(ctx context.Context) ([]model.User, error) {
	var users []model.User
	if err := r.db.WithContext(ctx).Order("created_at DESC").Find(&users).Error; err != nil {
		return nil, err
	}
	return users, nil
}

func (r *userRepository) GetCreatorSettingsByUserID(ctx context.Context, userID uuid.UUID) (*model.CreatorSettings, error) {
	var creatorSettings model.CreatorSettings

	err := r.db.WithContext(ctx).Where("user_id = ?", userID).First(&creatorSettings).Error

	if err != nil {
		return nil, err
	}

	return &creatorSettings, nil
}

func (r *userRepository) UpsertCreatorSettings(ctx context.Context, settings *model.CreatorSettings) error {
	err := r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "user_id"}},
		DoUpdates: clause.AssignmentColumns([]string{"niche", "user_positioning", "language", "schedule_hour", "updated_at"}),
	}).Create(settings).Error

	return err
}
