package client

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"trendlens-core/internal/dto"
)

func TestNewPythonAIClient(t *testing.T) {
	t.Setenv("PY_BE_URL", "")
	c := NewPythonAIClient()
	if c.baseURL != "http://127.0.0.1:8001" {
		t.Fatalf("got default baseURL %q, want http://127.0.0.1:8001", c.baseURL)
	}

	t.Setenv("PY_BE_URL", "http://py-be:8001")
	c = NewPythonAIClient()
	if c.baseURL != "http://py-be:8001" {
		t.Fatalf("got baseURL %q, want http://py-be:8001", c.baseURL)
	}
}

func TestPythonAIClient_RunResearch(t *testing.T) {
	t.Run("success", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path != "/api/v1/research/run" || r.Method != http.MethodPost {
				t.Fatalf("unexpected request: %s %s", r.Method, r.URL.Path)
			}
			w.Header().Set("Content-Type", "application/json")
			_ = json.NewEncoder(w).Encode(dto.PythonResearchResponse{
				Success: true,
				Message: "ok",
				Data: dto.PythonReportData{
					Date:        "2026-12-26",
					TargetNiche: "Go",
				},
			})
		}))
		defer srv.Close()

		t.Setenv("PY_BE_URL", srv.URL)
		c := NewPythonAIClient()

		resp, err := c.RunResearch(context.Background(), dto.PythonResearchRequest{Niche: "Go"})
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if resp.TargetNiche != "Go" {
			t.Fatalf("got TargetNiche %q, want Go", resp.TargetNiche)
		}
	})

	t.Run("non-200 status", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.WriteHeader(http.StatusBadGateway)
		}))
		defer srv.Close()

		t.Setenv("PY_BE_URL", srv.URL)
		c := NewPythonAIClient()

		if _, err := c.RunResearch(context.Background(), dto.PythonResearchRequest{}); err == nil {
			t.Fatal("expected error on 502 status")
		}
	})

	t.Run("invalid json response", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			_, _ = w.Write([]byte("{invalid-json"))
		}))
		defer srv.Close()

		t.Setenv("PY_BE_URL", srv.URL)
		c := NewPythonAIClient()

		if _, err := c.RunResearch(context.Background(), dto.PythonResearchRequest{}); err == nil {
			t.Fatal("expected error on invalid json")
		}
	})

	t.Run("connection error", func(t *testing.T) {
		t.Setenv("PY_BE_URL", "http://127.0.0.1:1")
		c := NewPythonAIClient()

		if _, err := c.RunResearch(context.Background(), dto.PythonResearchRequest{}); err == nil {
			t.Fatal("expected connection error")
		}
	})

	t.Run("invalid url for NewRequest", func(t *testing.T) {
		t.Setenv("PY_BE_URL", "http://[::1]:namedport")
		c := NewPythonAIClient()

		if _, err := c.RunResearch(context.Background(), dto.PythonResearchRequest{}); err == nil {
			t.Fatal("expected NewRequest error")
		}
	})
}
