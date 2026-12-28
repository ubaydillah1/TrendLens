package service

import (
	"context"
	"errors"
	"fmt"
	"time"
	"trendlens-core/internal/dto"
	"trendlens-core/internal/model"
	"trendlens-core/internal/repository"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type UserService interface {
	Register(ctx context.Context, req dto.UserRegisterRequest) (*dto.UserResponse, error)
	Login(ctx context.Context, req dto.UserLoginRequest) (*dto.AuthResponse, error)
	GetProfile(ctx context.Context, userID uuid.UUID) (*model.User, error)
	ListUsers(ctx context.Context) ([]dto.UserResponse, error)
	EnsureAdminUser(ctx context.Context, name, email, password string) error
	UpdateCreatorSettings(ctx context.Context, userID uuid.UUID, req dto.UpdateCreatorSettingsRequest) (*model.CreatorSettings, error)
	GetCreatorSettings(ctx context.Context, userID uuid.UUID) (*model.CreatorSettings, error)
}

type userService struct {
	userRepository repository.UserRepository
	jwtSecret      string
}

func NewUserService(
	userRepo repository.UserRepository,
	jwtSecret string,
) UserService {
	return &userService{
		userRepository: userRepo,
		jwtSecret:      jwtSecret,
	}
}

func (s *userService) Register(ctx context.Context, req dto.UserRegisterRequest) (*dto.UserResponse, error) {
	existingUser, err := s.userRepository.GetUserByEmail(ctx, req.Email)
	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, fmt.Errorf("failed to check existing user: %w", err)
	}
	if existingUser != nil {
		return nil, ErrUserAlreadyExists
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("failed to hash password: %w", err)
	}

	user := &model.User{
		ID:           uuid.New(),
		Name:         req.Name,
		Email:        req.Email,
		PasswordHash: string(hashedPassword),
		Role:         model.RoleUser,
	}

	if err := s.userRepository.CreateUser(ctx, user); err != nil {
		return nil, fmt.Errorf("failed to create user: %w", err)
	}

	return &dto.UserResponse{
		ID:    user.ID.String(),
		Name:  user.Name,
		Email: user.Email,
		Role:  string(user.Role),
	}, nil
}

func (s *userService) Login(ctx context.Context, req dto.UserLoginRequest) (*dto.AuthResponse, error) {
	user, err := s.userRepository.GetUserByEmail(ctx, req.Email)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrInvalidCredentials
		}
		return nil, fmt.Errorf("failed to fetch user: %w", err)
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		return nil, ErrInvalidCredentials
	}

	token, err := s.generateToken(user)
	if err != nil {
		return nil, fmt.Errorf("failed to generate token: %w", err)
	}

	return &dto.AuthResponse{
		Token: &token,
		User: dto.UserResponse{
			ID:    user.ID.String(),
			Name:  user.Name,
			Email: user.Email,
			Role:  string(user.Role),
		},
	}, nil
}

func (s *userService) GetProfile(ctx context.Context, userID uuid.UUID) (*model.User, error) {
	user, err := s.userRepository.GetUserByID(ctx, userID)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrUserNotFound
		}
		return nil, fmt.Errorf("failed to fetch user profile: %w", err)
	}

	return user, nil
}

func (s *userService) ListUsers(ctx context.Context) ([]dto.UserResponse, error) {
	users, err := s.userRepository.ListUsers(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to list users: %w", err)
	}

	res := make([]dto.UserResponse, 0, len(users))
	for _, u := range users {
		res = append(res, dto.UserResponse{
			ID:    u.ID.String(),
			Name:  u.Name,
			Email: u.Email,
			Role:  string(u.Role),
		})
	}
	return res, nil
}

func (s *userService) EnsureAdminUser(ctx context.Context, name, email, password string) error {
	existing, err := s.userRepository.GetUserByEmail(ctx, email)
	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		return fmt.Errorf("failed to check admin user: %w", err)
	}
	if existing != nil {
		return nil
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return fmt.Errorf("failed to hash admin password: %w", err)
	}

	admin := &model.User{
		ID:           uuid.New(),
		Name:         name,
		Email:        email,
		PasswordHash: string(hashedPassword),
		Role:         model.RoleAdmin,
	}
	if err := s.userRepository.CreateUser(ctx, admin); err != nil {
		return fmt.Errorf("failed to seed admin user: %w", err)
	}
	return nil
}

func (s *userService) UpdateCreatorSettings(ctx context.Context, userID uuid.UUID, req dto.UpdateCreatorSettingsRequest) (*model.CreatorSettings, error) {
	lang := req.Language
	if lang == "" {
		lang = "id"
	}

	settings := &model.CreatorSettings{
		UserID:          userID,
		Niche:           req.Niche,
		UserPositioning: req.UserPositioning,
		Language:        lang,
		ScheduleHour:    req.ScheduleHour,
	}

	if err := s.userRepository.UpsertCreatorSettings(ctx, settings); err != nil {
		return nil, fmt.Errorf("failed to update creator settings: %w", err)
	}

	return settings, nil
}

func (s *userService) GetCreatorSettings(ctx context.Context, userID uuid.UUID) (*model.CreatorSettings, error) {
	settings, err := s.userRepository.GetCreatorSettingsByUserID(ctx, userID)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrCreatorSettingsNotFound
		}
		return nil, fmt.Errorf("failed to fetch creator settings: %w", err)
	}

	return settings, nil
}

func (s *userService) generateToken(user *model.User) (string, error) {
	claims := jwt.MapClaims{
		"sub":  user.ID.String(),
		"role": string(user.Role),
		"exp":  time.Now().Add(72 * time.Hour).Unix(),
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(s.jwtSecret))
}
