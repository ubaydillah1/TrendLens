package handler

import (
	"bytes"
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"trendlens-core/internal/dto"
	"trendlens-core/internal/model"
	"trendlens-core/internal/service"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type mockResearchService struct {
	triggerFn     func(ctx context.Context, userID uuid.UUID, req dto.ResearchTriggerRequest) (*model.ResearchReport, error)
	getLatestFn   func(ctx context.Context, userID uuid.UUID) (*model.ResearchReport, error)
	getHistoryFn  func(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ResearchReport, error)
	getByIDFn       func(ctx context.Context, userID, reportID uuid.UUID) (*model.ResearchReport, error)
	getAllIdeasFn   func(ctx context.Context, userID uuid.UUID, limit, offset int) (*dto.AllIdeasResponse, error)
	getAdminUsageFn func(ctx context.Context) (*dto.AdminUsageSummaryResponse, error)
}

func (m *mockResearchService) TriggerResearch(ctx context.Context, userID uuid.UUID, req dto.ResearchTriggerRequest) (*model.ResearchReport, error) {
	return m.triggerFn(ctx, userID, req)
}
func (m *mockResearchService) GetLatestReport(ctx context.Context, userID uuid.UUID) (*model.ResearchReport, error) {
	return m.getLatestFn(ctx, userID)
}
func (m *mockResearchService) GetReportHistory(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ResearchReport, error) {
	return m.getHistoryFn(ctx, userID, limit, offset)
}
func (m *mockResearchService) GetReportByID(ctx context.Context, userID, reportID uuid.UUID) (*model.ResearchReport, error) {
	return m.getByIDFn(ctx, userID, reportID)
}
func (m *mockResearchService) GetAllIdeas(ctx context.Context, userID uuid.UUID, limit, offset int) (*dto.AllIdeasResponse, error) {
	if m.getAllIdeasFn != nil {
		return m.getAllIdeasFn(ctx, userID, limit, offset)
	}
	return &dto.AllIdeasResponse{}, nil
}
func (m *mockResearchService) GetAdminUsageSummary(ctx context.Context) (*dto.AdminUsageSummaryResponse, error) {
	if m.getAdminUsageFn != nil {
		return m.getAdminUsageFn(ctx)
	}
	return &dto.AdminUsageSummaryResponse{ByUser: []dto.UserTokenUsage{}}, nil
}

func TestResearchHandler_Unauthorized(t *testing.T) {
	h := NewResearchHandler(&mockResearchService{})
	r := gin.New()
	r.POST("/trigger", h.TriggerResearch)
	r.GET("/latest", h.GetLatestReport)
	r.GET("/history", h.GetReportHistory)
	r.GET("/:id", h.GetReportByID)

	for _, tc := range []struct{ method, path string }{
		{http.MethodPost, "/trigger"},
		{http.MethodGet, "/latest"},
		{http.MethodGet, "/history"},
		{http.MethodGet, "/" + uuid.New().String()},
	} {
		w := httptest.NewRecorder()
		r.ServeHTTP(w, httptest.NewRequest(tc.method, tc.path, nil))
		if w.Code != http.StatusUnauthorized {
			t.Fatalf("%s %s got %d, want 401", tc.method, tc.path, w.Code)
		}
	}
}

func TestResearchHandler_TriggerResearch(t *testing.T) {
	uid := uuid.New()

	t.Run("bad json", func(t *testing.T) {
		h := NewResearchHandler(&mockResearchService{})
		r := gin.New()
		r.POST("/trigger", withAuthUser(uid), h.TriggerResearch)

		w := httptest.NewRecorder()
		r.ServeHTTP(w, httptest.NewRequest(http.MethodPost, "/trigger", bytes.NewBufferString(`{invalid`)))
		if w.Code != http.StatusBadRequest {
			t.Fatalf("got %d, want 400", w.Code)
		}
	})

	t.Run("service error", func(t *testing.T) {
		h := NewResearchHandler(&mockResearchService{
			triggerFn: func(ctx context.Context, userID uuid.UUID, req dto.ResearchTriggerRequest) (*model.ResearchReport, error) {
				return nil, errors.New("ai down")
			},
		})
		r := gin.New()
		r.POST("/trigger", withAuthUser(uid), h.TriggerResearch)

		w := httptest.NewRecorder()
		r.ServeHTTP(w, httptest.NewRequest(http.MethodPost, "/trigger", nil))
		if w.Code != http.StatusInternalServerError {
			t.Fatalf("got %d, want 500", w.Code)
		}
	})

	t.Run("created with empty body", func(t *testing.T) {
		h := NewResearchHandler(&mockResearchService{
			triggerFn: func(ctx context.Context, userID uuid.UUID, req dto.ResearchTriggerRequest) (*model.ResearchReport, error) {
				return &model.ResearchReport{ID: uuid.New(), UserID: userID}, nil
			},
		})
		r := gin.New()
		r.POST("/trigger", withAuthUser(uid), h.TriggerResearch)

		w := httptest.NewRecorder()
		r.ServeHTTP(w, httptest.NewRequest(http.MethodPost, "/trigger", nil))
		if w.Code != http.StatusCreated {
			t.Fatalf("got %d, want 201", w.Code)
		}
	})
}

func TestResearchHandler_Queries(t *testing.T) {
	uid := uuid.New()
	rid := uuid.New()

	t.Run("get latest", func(t *testing.T) {
		for _, tc := range []struct {
			name string
			err  error
			want int
		}{
			{"not found", gorm.ErrRecordNotFound, http.StatusNotFound},
			{"internal", errors.New("db"), http.StatusInternalServerError},
			{"ok", nil, http.StatusOK},
		} {
			h := NewResearchHandler(&mockResearchService{
				getLatestFn: func(ctx context.Context, userID uuid.UUID) (*model.ResearchReport, error) {
					if tc.err != nil {
						return nil, tc.err
					}
					return &model.ResearchReport{ID: rid}, nil
				},
			})
			r := gin.New()
			r.GET("/latest", withAuthUser(uid), h.GetLatestReport)
			w := httptest.NewRecorder()
			r.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/latest", nil))
			if w.Code != tc.want {
				t.Fatalf("%s: got %d, want %d", tc.name, w.Code, tc.want)
			}
		}
	})

	t.Run("get history", func(t *testing.T) {
		h := NewResearchHandler(&mockResearchService{
			getHistoryFn: func(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ResearchReport, error) {
				if limit == 99 {
					return nil, errors.New("db")
				}
				return []model.ResearchReport{{ID: rid}}, nil
			},
		})
		r := gin.New()
		r.GET("/history", withAuthUser(uid), h.GetReportHistory)

		wErr := httptest.NewRecorder()
		r.ServeHTTP(wErr, httptest.NewRequest(http.MethodGet, "/history?limit=99", nil))
		if wErr.Code != http.StatusInternalServerError {
			t.Fatalf("got %d, want 500", wErr.Code)
		}

		wOK := httptest.NewRecorder()
		r.ServeHTTP(wOK, httptest.NewRequest(http.MethodGet, "/history?limit=10&offset=0", nil))
		if wOK.Code != http.StatusOK {
			t.Fatalf("got %d, want 200", wOK.Code)
		}
	})

	t.Run("get by id", func(t *testing.T) {
		h := NewResearchHandler(&mockResearchService{
			getByIDFn: func(ctx context.Context, userID, reportID uuid.UUID) (*model.ResearchReport, error) {
				return &model.ResearchReport{ID: reportID, UserID: userID}, nil
			},
		})
		r := gin.New()
		r.GET("/:id", withAuthUser(uid), h.GetReportByID)

		wBad := httptest.NewRecorder()
		r.ServeHTTP(wBad, httptest.NewRequest(http.MethodGet, "/not-a-uuid", nil))
		if wBad.Code != http.StatusBadRequest {
			t.Fatalf("got %d, want 400", wBad.Code)
		}

		for _, tc := range []struct {
			name string
			err  error
			want int
		}{
			{"not found", gorm.ErrRecordNotFound, http.StatusNotFound},
			{"forbidden", service.ErrForbidden, http.StatusForbidden},
			{"internal", errors.New("db"), http.StatusInternalServerError},
			{"ok", nil, http.StatusOK},
		} {
			h2 := NewResearchHandler(&mockResearchService{
				getByIDFn: func(ctx context.Context, userID, reportID uuid.UUID) (*model.ResearchReport, error) {
					if tc.err != nil {
						return nil, tc.err
					}
					return &model.ResearchReport{ID: reportID}, nil
				},
			})
			r2 := gin.New()
			r2.GET("/:id", withAuthUser(uid), h2.GetReportByID)
			w := httptest.NewRecorder()
			r2.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/"+rid.String(), nil))
			if w.Code != tc.want {
				t.Fatalf("%s: got %d, want %d", tc.name, w.Code, tc.want)
			}
		}
	})

	t.Run("get all ideas", func(t *testing.T) {
		h := NewResearchHandler(&mockResearchService{
			getAllIdeasFn: func(ctx context.Context, userID uuid.UUID, limit, offset int) (*dto.AllIdeasResponse, error) {
				if limit == 99 {
					return nil, errors.New("db")
				}
				return &dto.AllIdeasResponse{Total: 1}, nil
			},
		})
		r := gin.New()
		r.GET("/ideas", withAuthUser(uid), h.GetAllIdeas)

		wErr := httptest.NewRecorder()
		r.ServeHTTP(wErr, httptest.NewRequest(http.MethodGet, "/ideas?limit=99", nil))
		if wErr.Code != http.StatusInternalServerError {
			t.Fatalf("got %d, want 500", wErr.Code)
		}

		wOK := httptest.NewRecorder()
		r.ServeHTTP(wOK, httptest.NewRequest(http.MethodGet, "/ideas?limit=20&offset=0", nil))
		if wOK.Code != http.StatusOK {
			t.Fatalf("got %d, want 200", wOK.Code)
		}
	})

	t.Run("get admin usage", func(t *testing.T) {
		h := NewResearchHandler(&mockResearchService{
			getAdminUsageFn: func(ctx context.Context) (*dto.AdminUsageSummaryResponse, error) {
				return &dto.AdminUsageSummaryResponse{TotalRuns: 2, TotalTokens: 1200, ByUser: []dto.UserTokenUsage{}}, nil
			},
		})
		r := gin.New()
		r.GET("/admin/usage", h.GetAdminUsage)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/admin/usage", nil))
		if w.Code != http.StatusOK {
			t.Fatalf("got %d, want 200", w.Code)
		}
	})
}
