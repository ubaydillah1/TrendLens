package service

import (
	"context"
	"errors"
	"testing"

	"trendlens-core/internal/dto"
	"trendlens-core/internal/model"

	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type mockUserRepo struct {
	createUserFn               func(ctx context.Context, user *model.User) error
	getUserByEmailFn           func(ctx context.Context, email string) (*model.User, error)
	getUserByIDFn              func(ctx context.Context, id uuid.UUID) (*model.User, error)
	listUsersFn                func(ctx context.Context) ([]model.User, error)
	getCreatorSettingsByUserFn func(ctx context.Context, userID uuid.UUID) (*model.CreatorSettings, error)
	upsertCreatorSettingsFn    func(ctx context.Context, settings *model.CreatorSettings) error
}

func (m *mockUserRepo) CreateUser(ctx context.Context, user *model.User) error {
	if m.createUserFn != nil {
		return m.createUserFn(ctx, user)
	}
	return nil
}

func (m *mockUserRepo) GetUserByEmail(ctx context.Context, email string) (*model.User, error) {
	if m.getUserByEmailFn != nil {
		return m.getUserByEmailFn(ctx, email)
	}
	return nil, gorm.ErrRecordNotFound
}

func (m *mockUserRepo) GetUserByID(ctx context.Context, id uuid.UUID) (*model.User, error) {
	if m.getUserByIDFn != nil {
		return m.getUserByIDFn(ctx, id)
	}
	return nil, gorm.ErrRecordNotFound
}

func (m *mockUserRepo) ListUsers(ctx context.Context) ([]model.User, error) {
	if m.listUsersFn != nil {
		return m.listUsersFn(ctx)
	}
	return nil, nil
}

func (m *mockUserRepo) GetCreatorSettingsByUserID(ctx context.Context, userID uuid.UUID) (*model.CreatorSettings, error) {
	if m.getCreatorSettingsByUserFn != nil {
		return m.getCreatorSettingsByUserFn(ctx, userID)
	}
	return nil, gorm.ErrRecordNotFound
}

func (m *mockUserRepo) UpsertCreatorSettings(ctx context.Context, settings *model.CreatorSettings) error {
	if m.upsertCreatorSettingsFn != nil {
		return m.upsertCreatorSettingsFn(ctx, settings)
	}
	return nil
}

func TestUserService_Register(t *testing.T) {
	ctx := context.Background()

	t.Run("success", func(t *testing.T) {
		var saved *model.User
		repo := &mockUserRepo{
			getUserByEmailFn: func(ctx context.Context, email string) (*model.User, error) {
				return nil, gorm.ErrRecordNotFound
			},
			createUserFn: func(ctx context.Context, user *model.User) error {
				saved = user
				return nil
			},
		}

		svc := NewUserService(repo, "secret")
		resp, err := svc.Register(ctx, dto.UserRegisterRequest{
			Name:     "Ubay",
			Email:    "ubay@example.com",
			Password: "password123",
		})
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if resp.Email != "ubay@example.com" || resp.Name != "Ubay" || resp.Role != string(model.RoleUser) {
			t.Fatalf("unexpected response: %+v", resp)
		}
		if saved == nil || saved.PasswordHash == "password123" {
			t.Fatal("password was not hashed")
		}
		if err := bcrypt.CompareHashAndPassword([]byte(saved.PasswordHash), []byte("password123")); err != nil {
			t.Fatalf("hashed password mismatch: %v", err)
		}
	})

	t.Run("already exists", func(t *testing.T) {
		repo := &mockUserRepo{
			getUserByEmailFn: func(ctx context.Context, email string) (*model.User, error) {
				return &model.User{ID: uuid.New(), Email: email}, nil
			},
		}

		svc := NewUserService(repo, "secret")
		_, err := svc.Register(ctx, dto.UserRegisterRequest{Email: "ubay@example.com", Password: "password123"})
		if !errors.Is(err, ErrUserAlreadyExists) {
			t.Fatalf("got err %v, want ErrUserAlreadyExists", err)
		}
	})

	t.Run("db error checking email", func(t *testing.T) {
		dbErr := errors.New("db down")
		repo := &mockUserRepo{
			getUserByEmailFn: func(ctx context.Context, email string) (*model.User, error) {
				return nil, dbErr
			},
		}

		svc := NewUserService(repo, "secret")
		if _, err := svc.Register(ctx, dto.UserRegisterRequest{Email: "a@b.com", Password: "password123"}); !errors.Is(err, dbErr) {
			t.Fatalf("got err %v, want %v", err, dbErr)
		}
	})

	t.Run("db error creating user", func(t *testing.T) {
		dbErr := errors.New("insert failed")
		repo := &mockUserRepo{
			createUserFn: func(ctx context.Context, user *model.User) error {
				return dbErr
			},
		}

		svc := NewUserService(repo, "secret")
		if _, err := svc.Register(ctx, dto.UserRegisterRequest{Email: "a@b.com", Password: "password123"}); !errors.Is(err, dbErr) {
			t.Fatalf("got err %v, want %v", err, dbErr)
		}
	})
}

func TestUserService_Login(t *testing.T) {
	ctx := context.Background()
	hashed, _ := bcrypt.GenerateFromPassword([]byte("password123"), bcrypt.MinCost)
	uid := uuid.New()

	t.Run("success", func(t *testing.T) {
		repo := &mockUserRepo{
			getUserByEmailFn: func(ctx context.Context, email string) (*model.User, error) {
				return &model.User{
					ID:           uid,
					Name:         "Ubay",
					Email:        email,
					PasswordHash: string(hashed),
					Role:         model.RoleUser,
				}, nil
			},
		}

		svc := NewUserService(repo, "secret")
		resp, err := svc.Login(ctx, dto.UserLoginRequest{Email: "ubay@example.com", Password: "password123"})
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if resp.Token == nil || *resp.Token == "" {
			t.Fatal("expected non-empty token")
		}
		if resp.User.ID != uid.String() {
			t.Fatalf("got user ID %q, want %q", resp.User.ID, uid.String())
		}
	})

	t.Run("user not found", func(t *testing.T) {
		svc := NewUserService(&mockUserRepo{}, "secret")
		_, err := svc.Login(ctx, dto.UserLoginRequest{Email: "missing@example.com", Password: "password123"})
		if !errors.Is(err, ErrInvalidCredentials) {
			t.Fatalf("got err %v, want ErrInvalidCredentials", err)
		}
	})

	t.Run("db error", func(t *testing.T) {
		dbErr := errors.New("db error")
		repo := &mockUserRepo{
			getUserByEmailFn: func(ctx context.Context, email string) (*model.User, error) {
				return nil, dbErr
			},
		}
		svc := NewUserService(repo, "secret")
		if _, err := svc.Login(ctx, dto.UserLoginRequest{Email: "a@b.com", Password: "123"}); !errors.Is(err, dbErr) {
			t.Fatalf("got err %v, want %v", err, dbErr)
		}
	})

	t.Run("wrong password", func(t *testing.T) {
		repo := &mockUserRepo{
			getUserByEmailFn: func(ctx context.Context, email string) (*model.User, error) {
				return &model.User{ID: uid, PasswordHash: string(hashed)}, nil
			},
		}
		svc := NewUserService(repo, "secret")
		_, err := svc.Login(ctx, dto.UserLoginRequest{Email: "a@b.com", Password: "wrong"})
		if !errors.Is(err, ErrInvalidCredentials) {
			t.Fatalf("got err %v, want ErrInvalidCredentials", err)
		}
	})
}

func TestUserService_GetProfile(t *testing.T) {
	ctx := context.Background()
	uid := uuid.New()

	t.Run("success", func(t *testing.T) {
		repo := &mockUserRepo{
			getUserByIDFn: func(ctx context.Context, id uuid.UUID) (*model.User, error) {
				return &model.User{ID: id, Name: "Ubay"}, nil
			},
		}
		svc := NewUserService(repo, "secret")
		u, err := svc.GetProfile(ctx, uid)
		if err != nil || u.ID != uid {
			t.Fatalf("got (%v, %v), want user %v", u, err, uid)
		}
	})

	t.Run("not found", func(t *testing.T) {
		svc := NewUserService(&mockUserRepo{}, "secret")
		if _, err := svc.GetProfile(ctx, uid); !errors.Is(err, ErrUserNotFound) {
			t.Fatalf("got err %v, want ErrUserNotFound", err)
		}
	})

	t.Run("db error", func(t *testing.T) {
		dbErr := errors.New("db error")
		repo := &mockUserRepo{
			getUserByIDFn: func(ctx context.Context, id uuid.UUID) (*model.User, error) {
				return nil, dbErr
			},
		}
		svc := NewUserService(repo, "secret")
		if _, err := svc.GetProfile(ctx, uid); !errors.Is(err, dbErr) {
			t.Fatalf("got err %v, want %v", err, dbErr)
		}
	})
}

func TestUserService_CreatorSettings(t *testing.T) {
	ctx := context.Background()
	uid := uuid.New()

	t.Run("update success", func(t *testing.T) {
		svc := NewUserService(&mockUserRepo{}, "secret")
		s, err := svc.UpdateCreatorSettings(ctx, uid, dto.UpdateCreatorSettingsRequest{
			Niche:           "Go",
			UserPositioning: "Backend",
			ScheduleHour:    7,
		})
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if s.UserID != uid || s.Niche != "Go" || s.ScheduleHour != 7 {
			t.Fatalf("unexpected settings: %+v", s)
		}
	})

	t.Run("update db error", func(t *testing.T) {
		dbErr := errors.New("upsert failed")
		repo := &mockUserRepo{
			upsertCreatorSettingsFn: func(ctx context.Context, settings *model.CreatorSettings) error {
				return dbErr
			},
		}
		svc := NewUserService(repo, "secret")
		if _, err := svc.UpdateCreatorSettings(ctx, uid, dto.UpdateCreatorSettingsRequest{}); !errors.Is(err, dbErr) {
			t.Fatalf("got err %v, want %v", err, dbErr)
		}
	})

	t.Run("get success", func(t *testing.T) {
		repo := &mockUserRepo{
			getCreatorSettingsByUserFn: func(ctx context.Context, userID uuid.UUID) (*model.CreatorSettings, error) {
				return &model.CreatorSettings{UserID: userID, Niche: "AI"}, nil
			},
		}
		svc := NewUserService(repo, "secret")
		s, err := svc.GetCreatorSettings(ctx, uid)
		if err != nil || s.Niche != "AI" {
			t.Fatalf("got (%v, %v)", s, err)
		}
	})

	t.Run("get not found", func(t *testing.T) {
		svc := NewUserService(&mockUserRepo{}, "secret")
		if _, err := svc.GetCreatorSettings(ctx, uid); !errors.Is(err, ErrCreatorSettingsNotFound) {
			t.Fatalf("got err %v, want ErrCreatorSettingsNotFound", err)
		}
	})

	t.Run("get db error", func(t *testing.T) {
		dbErr := errors.New("select failed")
		repo := &mockUserRepo{
			getCreatorSettingsByUserFn: func(ctx context.Context, userID uuid.UUID) (*model.CreatorSettings, error) {
				return nil, dbErr
			},
		}
		svc := NewUserService(repo, "secret")
		if _, err := svc.GetCreatorSettings(ctx, uid); !errors.Is(err, dbErr) {
			t.Fatalf("got err %v, want %v", err, dbErr)
		}
	})
}

func TestUserService_AdminOperations(t *testing.T) {
	ctx := context.Background()

	t.Run("list users success", func(t *testing.T) {
		uid := uuid.New()
		repo := &mockUserRepo{
			listUsersFn: func(ctx context.Context) ([]model.User, error) {
				return []model.User{
					{ID: uid, Name: "Admin", Email: "admin@test.local", Role: model.RoleAdmin},
				}, nil
			},
		}
		svc := NewUserService(repo, "secret")
		users, err := svc.ListUsers(ctx)
		if err != nil || len(users) != 1 || users[0].Role != "admin" {
			t.Fatalf("unexpected result: (%+v, %v)", users, err)
		}
	})

	t.Run("list users error", func(t *testing.T) {
		dbErr := errors.New("list failed")
		repo := &mockUserRepo{
			listUsersFn: func(ctx context.Context) ([]model.User, error) {
				return nil, dbErr
			},
		}
		svc := NewUserService(repo, "secret")
		if _, err := svc.ListUsers(ctx); !errors.Is(err, dbErr) {
			t.Fatalf("got err %v, want %v", err, dbErr)
		}
	})

	t.Run("ensure admin user creates when missing and skips when exists", func(t *testing.T) {
		var created *model.User
		repo := &mockUserRepo{
			createUserFn: func(ctx context.Context, user *model.User) error {
				created = user
				return nil
			},
		}
		svc := NewUserService(repo, "secret")
		if err := svc.EnsureAdminUser(ctx, "Admin", "admin@test.local", "admin123"); err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if created == nil || created.Role != model.RoleAdmin {
			t.Fatalf("expected admin user to be created, got %+v", created)
		}

		repoExisting := &mockUserRepo{
			getUserByEmailFn: func(ctx context.Context, email string) (*model.User, error) {
				return &model.User{ID: uuid.New(), Email: email, Role: model.RoleAdmin}, nil
			},
		}
		svcExisting := NewUserService(repoExisting, "secret")
		if err := svcExisting.EnsureAdminUser(ctx, "Admin", "admin@test.local", "admin123"); err != nil {
			t.Fatalf("unexpected error when admin exists: %v", err)
		}
	})
}
