package handler

import (
	"bytes"
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"trendlens-core/internal/dto"
	"trendlens-core/internal/middleware"
	"trendlens-core/internal/model"
	"trendlens-core/internal/service"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func init() {
	gin.SetMode(gin.TestMode)
}

type mockUserService struct {
	registerFn              func(ctx context.Context, req dto.UserRegisterRequest) (*dto.UserResponse, error)
	loginFn                 func(ctx context.Context, req dto.UserLoginRequest) (*dto.AuthResponse, error)
	getProfileFn            func(ctx context.Context, userID uuid.UUID) (*model.User, error)
	listUsersFn             func(ctx context.Context) ([]dto.UserResponse, error)
	ensureAdminUserFn       func(ctx context.Context, name, email, password string) error
	updateCreatorSettingsFn func(ctx context.Context, userID uuid.UUID, req dto.UpdateCreatorSettingsRequest) (*model.CreatorSettings, error)
	getCreatorSettingsFn    func(ctx context.Context, userID uuid.UUID) (*model.CreatorSettings, error)
}

func (m *mockUserService) Register(ctx context.Context, req dto.UserRegisterRequest) (*dto.UserResponse, error) {
	return m.registerFn(ctx, req)
}
func (m *mockUserService) Login(ctx context.Context, req dto.UserLoginRequest) (*dto.AuthResponse, error) {
	return m.loginFn(ctx, req)
}
func (m *mockUserService) GetProfile(ctx context.Context, userID uuid.UUID) (*model.User, error) {
	return m.getProfileFn(ctx, userID)
}
func (m *mockUserService) ListUsers(ctx context.Context) ([]dto.UserResponse, error) {
	return m.listUsersFn(ctx)
}
func (m *mockUserService) EnsureAdminUser(ctx context.Context, name, email, password string) error {
	if m.ensureAdminUserFn != nil {
		return m.ensureAdminUserFn(ctx, name, email, password)
	}
	return nil
}
func (m *mockUserService) UpdateCreatorSettings(ctx context.Context, userID uuid.UUID, req dto.UpdateCreatorSettingsRequest) (*model.CreatorSettings, error) {
	return m.updateCreatorSettingsFn(ctx, userID, req)
}
func (m *mockUserService) GetCreatorSettings(ctx context.Context, userID uuid.UUID) (*model.CreatorSettings, error) {
	return m.getCreatorSettingsFn(ctx, userID)
}

func withAuthUser(uid uuid.UUID) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Set(middleware.ContextUserIDKey, uid)
		c.Next()
	}
}

func TestUserHandler_Register(t *testing.T) {
	t.Run("bad request", func(t *testing.T) {
		h := NewUserHandler(&mockUserService{}, false)
		r := gin.New()
		r.POST("/register", h.Register)

		req := httptest.NewRequest(http.MethodPost, "/register", bytes.NewBufferString(`{}`))
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusBadRequest {
			t.Fatalf("got %d, want 400", w.Code)
		}
	})

	t.Run("conflict", func(t *testing.T) {
		h := NewUserHandler(&mockUserService{
			registerFn: func(ctx context.Context, req dto.UserRegisterRequest) (*dto.UserResponse, error) {
				return nil, service.ErrUserAlreadyExists
			},
		}, false)
		r := gin.New()
		r.POST("/register", h.Register)

		req := httptest.NewRequest(http.MethodPost, "/register", bytes.NewBufferString(`{"name":"Ubay","email":"u@e.com","password":"password123"}`))
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusConflict {
			t.Fatalf("got %d, want 409", w.Code)
		}
	})

	t.Run("internal error", func(t *testing.T) {
		h := NewUserHandler(&mockUserService{
			registerFn: func(ctx context.Context, req dto.UserRegisterRequest) (*dto.UserResponse, error) {
				return nil, errors.New("boom")
			},
		}, false)
		r := gin.New()
		r.POST("/register", h.Register)

		req := httptest.NewRequest(http.MethodPost, "/register", bytes.NewBufferString(`{"name":"Ubay","email":"u@e.com","password":"password123"}`))
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusInternalServerError {
			t.Fatalf("got %d, want 500", w.Code)
		}
	})

	t.Run("created", func(t *testing.T) {
		h := NewUserHandler(&mockUserService{
			registerFn: func(ctx context.Context, req dto.UserRegisterRequest) (*dto.UserResponse, error) {
				return &dto.UserResponse{ID: "1", Name: req.Name, Email: req.Email, Role: "user"}, nil
			},
		}, false)
		r := gin.New()
		r.POST("/register", h.Register)

		req := httptest.NewRequest(http.MethodPost, "/register", bytes.NewBufferString(`{"name":"Ubay","email":"u@e.com","password":"password123"}`))
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusCreated {
			t.Fatalf("got %d, want 201", w.Code)
		}
	})
}

func TestUserHandler_LoginAndLogout(t *testing.T) {
	t.Run("login bad request", func(t *testing.T) {
		h := NewUserHandler(&mockUserService{}, false)
		r := gin.New()
		r.POST("/login", h.Login)

		req := httptest.NewRequest(http.MethodPost, "/login", bytes.NewBufferString(`{}`))
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusBadRequest {
			t.Fatalf("got %d, want 400", w.Code)
		}
	})

	t.Run("login invalid credentials", func(t *testing.T) {
		h := NewUserHandler(&mockUserService{
			loginFn: func(ctx context.Context, req dto.UserLoginRequest) (*dto.AuthResponse, error) {
				return nil, service.ErrInvalidCredentials
			},
		}, false)
		r := gin.New()
		r.POST("/login", h.Login)

		req := httptest.NewRequest(http.MethodPost, "/login", bytes.NewBufferString(`{"email":"u@e.com","password":"wrong"}`))
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusUnauthorized {
			t.Fatalf("got %d, want 401", w.Code)
		}
	})

	t.Run("login internal error", func(t *testing.T) {
		h := NewUserHandler(&mockUserService{
			loginFn: func(ctx context.Context, req dto.UserLoginRequest) (*dto.AuthResponse, error) {
				return nil, errors.New("boom")
			},
		}, false)
		r := gin.New()
		r.POST("/login", h.Login)

		req := httptest.NewRequest(http.MethodPost, "/login", bytes.NewBufferString(`{"email":"u@e.com","password":"123"}`))
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusInternalServerError {
			t.Fatalf("got %d, want 500", w.Code)
		}
	})

	t.Run("login success sets httponly cookie", func(t *testing.T) {
		tok := "jwt-token"
		h := NewUserHandler(&mockUserService{
			loginFn: func(ctx context.Context, req dto.UserLoginRequest) (*dto.AuthResponse, error) {
				return &dto.AuthResponse{Token: &tok, User: dto.UserResponse{ID: "1", Email: req.Email}}, nil
			},
		}, false)
		r := gin.New()
		r.POST("/login", h.Login)
		r.POST("/logout", h.Logout)

		req := httptest.NewRequest(http.MethodPost, "/login", bytes.NewBufferString(`{"email":"u@e.com","password":"123"}`))
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("got %d, want 200", w.Code)
		}
		cookies := w.Result().Cookies()
		if len(cookies) == 0 || cookies[0].Name != middleware.AuthCookieName || !cookies[0].HttpOnly || cookies[0].Value != tok {
			t.Fatalf("unexpected cookies: %+v", cookies)
		}

		reqOut := httptest.NewRequest(http.MethodPost, "/logout", nil)
		wOut := httptest.NewRecorder()
		r.ServeHTTP(wOut, reqOut)
		if wOut.Code != http.StatusOK {
			t.Fatalf("logout got %d, want 200", wOut.Code)
		}
		outCookies := wOut.Result().Cookies()
		if len(outCookies) == 0 || outCookies[0].MaxAge != -1 {
			t.Fatalf("expected cleared cookie on logout, got %+v", outCookies)
		}
	})
}

func TestUserHandler_ProfileAndSettings(t *testing.T) {
	uid := uuid.New()

	t.Run("unauthorized without userID in context", func(t *testing.T) {
		h := NewUserHandler(&mockUserService{}, false)
		r := gin.New()
		r.GET("/me", h.GetProfile)
		r.GET("/settings", h.GetCreatorSettings)
		r.PUT("/settings", h.UpdateCreatorSettings)

		for _, tc := range []struct{ method, path string }{
			{http.MethodGet, "/me"},
			{http.MethodGet, "/settings"},
			{http.MethodPut, "/settings"},
		} {
			w := httptest.NewRecorder()
			r.ServeHTTP(w, httptest.NewRequest(tc.method, tc.path, nil))
			if w.Code != http.StatusUnauthorized {
				t.Fatalf("%s %s got %d, want 401", tc.method, tc.path, w.Code)
			}
		}
	})

	t.Run("get profile branches", func(t *testing.T) {
		for _, tc := range []struct {
			name string
			err  error
			want int
		}{
			{"not found", service.ErrUserNotFound, http.StatusNotFound},
			{"internal", errors.New("db"), http.StatusInternalServerError},
			{"ok", nil, http.StatusOK},
		} {
			h := NewUserHandler(&mockUserService{
				getProfileFn: func(ctx context.Context, userID uuid.UUID) (*model.User, error) {
					if tc.err != nil {
						return nil, tc.err
					}
					return &model.User{ID: userID, Name: "Ubay"}, nil
				},
			}, false)
			r := gin.New()
			r.GET("/me", withAuthUser(uid), h.GetProfile)
			w := httptest.NewRecorder()
			r.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/me", nil))
			if w.Code != tc.want {
				t.Fatalf("%s: got %d, want %d", tc.name, w.Code, tc.want)
			}
		}
	})

	t.Run("get settings branches", func(t *testing.T) {
		for _, tc := range []struct {
			name string
			err  error
			want int
		}{
			{"not found", service.ErrCreatorSettingsNotFound, http.StatusNotFound},
			{"internal", errors.New("db"), http.StatusInternalServerError},
			{"ok", nil, http.StatusOK},
		} {
			h := NewUserHandler(&mockUserService{
				getCreatorSettingsFn: func(ctx context.Context, userID uuid.UUID) (*model.CreatorSettings, error) {
					if tc.err != nil {
						return nil, tc.err
					}
					return &model.CreatorSettings{UserID: userID}, nil
				},
			}, false)
			r := gin.New()
			r.GET("/settings", withAuthUser(uid), h.GetCreatorSettings)
			w := httptest.NewRecorder()
			r.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/settings", nil))
			if w.Code != tc.want {
				t.Fatalf("%s: got %d, want %d", tc.name, w.Code, tc.want)
			}
		}
	})

	t.Run("update settings branches", func(t *testing.T) {
		h := NewUserHandler(&mockUserService{
			updateCreatorSettingsFn: func(ctx context.Context, userID uuid.UUID, req dto.UpdateCreatorSettingsRequest) (*model.CreatorSettings, error) {
				if req.Niche == "fail" {
					return nil, errors.New("db")
				}
				return &model.CreatorSettings{UserID: userID, Niche: req.Niche}, nil
			},
		}, false)
		r := gin.New()
		r.PUT("/settings", withAuthUser(uid), h.UpdateCreatorSettings)

		wBad := httptest.NewRecorder()
		r.ServeHTTP(wBad, httptest.NewRequest(http.MethodPut, "/settings", bytes.NewBufferString(`{}`)))
		if wBad.Code != http.StatusBadRequest {
			t.Fatalf("got %d, want 400", wBad.Code)
		}

		wErr := httptest.NewRecorder()
		r.ServeHTTP(wErr, httptest.NewRequest(http.MethodPut, "/settings", bytes.NewBufferString(`{"niche":"fail","user_positioning":"dev","schedule_hour":6}`)))
		if wErr.Code != http.StatusInternalServerError {
			t.Fatalf("got %d, want 500", wErr.Code)
		}

		wOK := httptest.NewRecorder()
		r.ServeHTTP(wOK, httptest.NewRequest(http.MethodPut, "/settings", bytes.NewBufferString(`{"niche":"Go","user_positioning":"dev","schedule_hour":6}`)))
		if wOK.Code != http.StatusOK {
			t.Fatalf("got %d, want 200", wOK.Code)
		}
	})

	t.Run("list users branches", func(t *testing.T) {
		hErr := NewUserHandler(&mockUserService{
			listUsersFn: func(ctx context.Context) ([]dto.UserResponse, error) {
				return nil, errors.New("db error")
			},
		}, false)
		r := gin.New()
		r.GET("/admin/users", hErr.ListUsers)
		wErr := httptest.NewRecorder()
		r.ServeHTTP(wErr, httptest.NewRequest(http.MethodGet, "/admin/users", nil))
		if wErr.Code != http.StatusInternalServerError {
			t.Fatalf("got %d, want 500", wErr.Code)
		}

		hOK := NewUserHandler(&mockUserService{
			listUsersFn: func(ctx context.Context) ([]dto.UserResponse, error) {
				return []dto.UserResponse{{ID: "1", Name: "Ubay", Email: "u@e.com", Role: "user"}}, nil
			},
		}, false)
		r2 := gin.New()
		r2.GET("/admin/users", hOK.ListUsers)
		wOK := httptest.NewRecorder()
		r2.ServeHTTP(wOK, httptest.NewRequest(http.MethodGet, "/admin/users", nil))
		if wOK.Code != http.StatusOK {
			t.Fatalf("got %d, want 200", wOK.Code)
		}
	})
}
