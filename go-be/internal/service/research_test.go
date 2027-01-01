package service

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"trendlens-core/internal/client"
	"trendlens-core/internal/dto"
	"trendlens-core/internal/model"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type mockResearchRepo struct {
	createReportFn      func(ctx context.Context, report *model.ResearchReport) error
	getLatestByUserIDFn func(ctx context.Context, userID uuid.UUID) (*model.ResearchReport, error)
	getByUserIDFn       func(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ResearchReport, error)
	getByIDFn           func(ctx context.Context, id uuid.UUID) (*model.ResearchReport, error)
	getAllIdeasFn       func(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ContentIdea, int64, error)
	getTokenUsageFn     func(ctx context.Context) ([]dto.UserTokenUsage, error)
}

func (m *mockResearchRepo) CreateReport(ctx context.Context, report *model.ResearchReport) error {
	if m.createReportFn != nil {
		return m.createReportFn(ctx, report)
	}
	return nil
}

func (m *mockResearchRepo) GetLatestReportByUserID(ctx context.Context, userID uuid.UUID) (*model.ResearchReport, error) {
	if m.getLatestByUserIDFn != nil {
		return m.getLatestByUserIDFn(ctx, userID)
	}
	return nil, gorm.ErrRecordNotFound
}

func (m *mockResearchRepo) GetReportsByUserID(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ResearchReport, error) {
	if m.getByUserIDFn != nil {
		return m.getByUserIDFn(ctx, userID, limit, offset)
	}
	return nil, nil
}

func (m *mockResearchRepo) GetReportByID(ctx context.Context, id uuid.UUID) (*model.ResearchReport, error) {
	if m.getByIDFn != nil {
		return m.getByIDFn(ctx, id)
	}
	return nil, gorm.ErrRecordNotFound
}

func (m *mockResearchRepo) GetAllIdeasByUserID(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ContentIdea, int64, error) {
	if m.getAllIdeasFn != nil {
		return m.getAllIdeasFn(ctx, userID, limit, offset)
	}
	return nil, 0, nil
}

func (m *mockResearchRepo) GetTokenUsageSummary(ctx context.Context) ([]dto.UserTokenUsage, error) {
	if m.getTokenUsageFn != nil {
		return m.getTokenUsageFn(ctx)
	}
	return nil, nil
}

func TestResearchService_TriggerResearch(t *testing.T) {
	ctx := context.Background()
	uid := uuid.New()

	t.Run("success with settings and request override and empty date", func(t *testing.T) {
		var receivedReq dto.PythonResearchRequest
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			_ = json.NewDecoder(r.Body).Decode(&receivedReq)
			_ = json.NewEncoder(w).Encode(dto.PythonResearchResponse{
				Success: true,
				Data: dto.PythonReportData{
					Date:            "",
					TargetNiche:     receivedReq.Niche,
					UserPositioning: receivedReq.UserPositioning,
					Ideas: []dto.PythonContentIdea{
						{TopicTitle: "Idea 1", Category: "Hot Take"},
					},
				},
			})
		}))
		defer srv.Close()
		t.Setenv("PY_BE_URL", srv.URL)

		userRepo := &mockUserRepo{
			getCreatorSettingsByUserFn: func(ctx context.Context, userID uuid.UUID) (*model.CreatorSettings, error) {
				return &model.CreatorSettings{
					Niche:           "Saved Niche",
					UserPositioning: "Saved Pos",
					Language:        "id",
				}, nil
			},
		}
		resRepo := &mockResearchRepo{}

		svc := NewResearchService(resRepo, userRepo, client.NewPythonAIClient())
		report, err := svc.TriggerResearch(ctx, uid, dto.ResearchTriggerRequest{
			Niche:           "Override Niche",
			UserPositioning: "Override Pos",
			Language:        "en",
		})
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if receivedReq.Niche != "Override Niche" || receivedReq.UserPositioning != "Override Pos" || receivedReq.Language != "en" {
			t.Fatalf("unexpected request sent to AI: %+v", receivedReq)
		}
		if report.Date == "" || len(report.Ideas) != 1 || report.UserID != uid {
			t.Fatalf("unexpected report: %+v", report)
		}
	})

	t.Run("settings fetch error", func(t *testing.T) {
		dbErr := errors.New("settings error")
		userRepo := &mockUserRepo{
			getCreatorSettingsByUserFn: func(ctx context.Context, userID uuid.UUID) (*model.CreatorSettings, error) {
				return nil, dbErr
			},
		}
		svc := NewResearchService(&mockResearchRepo{}, userRepo, client.NewPythonAIClient())
		if _, err := svc.TriggerResearch(ctx, uid, dto.ResearchTriggerRequest{}); !errors.Is(err, dbErr) {
			t.Fatalf("got err %v, want %v", err, dbErr)
		}
	})

	t.Run("ai client error", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.WriteHeader(http.StatusInternalServerError)
		}))
		defer srv.Close()
		t.Setenv("PY_BE_URL", srv.URL)

		svc := NewResearchService(&mockResearchRepo{}, &mockUserRepo{}, client.NewPythonAIClient())
		if _, err := svc.TriggerResearch(ctx, uid, dto.ResearchTriggerRequest{}); err == nil {
			t.Fatal("expected error from AI client")
		}
	})

	t.Run("save report db error", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			_ = json.NewEncoder(w).Encode(dto.PythonResearchResponse{
				Success: true,
				Data:    dto.PythonReportData{Date: "2026-12-26"},
			})
		}))
		defer srv.Close()
		t.Setenv("PY_BE_URL", srv.URL)

		dbErr := errors.New("save failed")
		resRepo := &mockResearchRepo{
			createReportFn: func(ctx context.Context, report *model.ResearchReport) error {
				return dbErr
			},
		}

		svc := NewResearchService(resRepo, &mockUserRepo{}, client.NewPythonAIClient())
		if _, err := svc.TriggerResearch(ctx, uid, dto.ResearchTriggerRequest{}); !errors.Is(err, dbErr) {
			t.Fatalf("got err %v, want %v", err, dbErr)
		}
	})
}

func TestResearchService_Queries(t *testing.T) {
	ctx := context.Background()
	uid := uuid.New()
	rid := uuid.New()

	t.Run("get latest", func(t *testing.T) {
		resRepo := &mockResearchRepo{
			getLatestByUserIDFn: func(ctx context.Context, userID uuid.UUID) (*model.ResearchReport, error) {
				return &model.ResearchReport{ID: rid, UserID: userID}, nil
			},
		}
		svc := NewResearchService(resRepo, &mockUserRepo{}, nil)
		r, err := svc.GetLatestReport(ctx, uid)
		if err != nil || r.ID != rid {
			t.Fatalf("got (%v, %v)", r, err)
		}
	})

	t.Run("get history clamps limit and offset", func(t *testing.T) {
		var gotLimit, gotOffset int
		resRepo := &mockResearchRepo{
			getByUserIDFn: func(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ResearchReport, error) {
				gotLimit, gotOffset = limit, offset
				return []model.ResearchReport{{ID: rid}}, nil
			},
		}
		svc := NewResearchService(resRepo, &mockUserRepo{}, nil)

		_, _ = svc.GetReportHistory(ctx, uid, 0, -5)
		if gotLimit != 10 || gotOffset != 0 {
			t.Fatalf("got (%d, %d), want (10, 0)", gotLimit, gotOffset)
		}

		_, _ = svc.GetReportHistory(ctx, uid, 100, 5)
		if gotLimit != 50 || gotOffset != 5 {
			t.Fatalf("got (%d, %d), want (50, 5)", gotLimit, gotOffset)
		}
	})

	t.Run("get report by id", func(t *testing.T) {
		otherUser := uuid.New()
		resRepo := &mockResearchRepo{
			getByIDFn: func(ctx context.Context, id uuid.UUID) (*model.ResearchReport, error) {
				if id == rid {
					return &model.ResearchReport{ID: rid, UserID: uid}, nil
				}
				return nil, gorm.ErrRecordNotFound
			},
		}
		svc := NewResearchService(resRepo, &mockUserRepo{}, nil)

		if _, err := svc.GetReportByID(ctx, uid, uuid.New()); !errors.Is(err, gorm.ErrRecordNotFound) {
			t.Fatalf("got err %v, want ErrRecordNotFound", err)
		}
		if _, err := svc.GetReportByID(ctx, otherUser, rid); !errors.Is(err, ErrForbidden) {
			t.Fatalf("got err %v, want ErrForbidden", err)
		}
		r, err := svc.GetReportByID(ctx, uid, rid)
		if err != nil || r.ID != rid {
			t.Fatalf("got (%v, %v)", r, err)
		}
	})

	t.Run("get all ideas clamps limit and offset", func(t *testing.T) {
		var gotLimit, gotOffset int
		resRepo := &mockResearchRepo{
			getAllIdeasFn: func(ctx context.Context, userID uuid.UUID, limit, offset int) ([]model.ContentIdea, int64, error) {
				gotLimit, gotOffset = limit, offset
				return []model.ContentIdea{{TopicTitle: "Idea A"}}, 1, nil
			},
		}
		svc := NewResearchService(resRepo, &mockUserRepo{}, nil)
		resp, err := svc.GetAllIdeas(ctx, uid, 0, -2)
		if err != nil || resp.Total != 1 || gotLimit != 20 || gotOffset != 0 {
			t.Fatalf("unexpected response (%+v, %v), gotLimit=%d gotOffset=%d", resp, err, gotLimit, gotOffset)
		}
		_, _ = svc.GetAllIdeas(ctx, uid, 500, 10)
		if gotLimit != 100 || gotOffset != 10 {
			t.Fatalf("got (%d, %d), want (100, 10)", gotLimit, gotOffset)
		}
	})

	t.Run("get admin usage summary aggregates totals", func(t *testing.T) {
		resRepo := &mockResearchRepo{
			getTokenUsageFn: func(ctx context.Context) ([]dto.UserTokenUsage, error) {
				return []dto.UserTokenUsage{
					{UserID: uid.String(), RunsCount: 2, PromptTokens: 1000, CompletionTokens: 500, TotalTokens: 1500, EstimatedCostUSD: 0.00045},
					{UserID: uuid.NewString(), RunsCount: 1, PromptTokens: 2000, CompletionTokens: 1000, TotalTokens: 3000, EstimatedCostUSD: 0.0009},
				}, nil
			},
		}
		svc := NewResearchService(resRepo, &mockUserRepo{}, nil)
		summary, err := svc.GetAdminUsageSummary(ctx)
		if err != nil {
			t.Fatalf("unexpected err: %v", err)
		}
		if summary.TotalRuns != 3 || summary.TotalTokens != 4500 {
			t.Fatalf("unexpected summary: %+v", summary)
		}
	})
}
