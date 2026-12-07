package client

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"time"

	"trendlens-core/internal/dto"
)

type PythonAIClient struct {
	baseURL    string
	httpClient *http.Client
}

func NewPythonAIClient() *PythonAIClient {
	baseURL := os.Getenv("PY_BE_URL")
	if baseURL == "" {
		baseURL = "http://127.0.0.1:8000"
	}

	return &PythonAIClient{
		baseURL: baseURL,
		httpClient: &http.Client{
			Timeout: 120 * time.Second,
		},
	}
}

func (c *PythonAIClient) RunResearch(ctx context.Context, req dto.PythonResearchRequest) (*dto.PythonReportData, error) {
	jsonData, err := json.Marshal(req)
	if err != nil {
		return nil, fmt.Errorf("failed to marshal request: %w", err)
	}

	url := fmt.Sprintf("%s/api/v1/research/run", c.baseURL)
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewBuffer(jsonData))
	if err != nil {
		return nil, fmt.Errorf("failed to create http request: %w", err)
	}
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := c.httpClient.Do(httpReq)
	if err != nil {
		return nil, fmt.Errorf("failed to call python ai service: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("python ai service returned non-200 status: %d", resp.StatusCode)
	}

	var apiResp dto.PythonResearchResponse
	if err := json.NewDecoder(resp.Body).Decode(&apiResp); err != nil {
		return nil, fmt.Errorf("failed to decode python response: %w", err)
	}

	return &apiResp.Data, nil
}
