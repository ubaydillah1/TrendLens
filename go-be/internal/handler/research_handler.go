package handler

import (
	"errors"
	"io"
	"log"
	"net/http"
	"strconv"
	"strings"

	"trendlens-core/internal/dto"
	"trendlens-core/internal/middleware"
	"trendlens-core/internal/service"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type ResearchHandler struct {
	researchService service.ResearchService
}

func NewResearchHandler(researchService service.ResearchService) *ResearchHandler {
	return &ResearchHandler{
		researchService: researchService,
	}
}

// TriggerResearch godoc
// @Summary      Trigger AI research pipeline via py-be
// @Tags         Research
// @Accept       json
// @Produce      json
// @Security     CookieAuth
// @Param        request  body      dto.ResearchTriggerRequest  false  "Optional niche/positioning overrides"
// @Success      201      {object}  model.ResearchReport
// @Failure      400      {object}  map[string]string
// @Failure      401      {object}  map[string]string
// @Router       /research/trigger [post]
func (h *ResearchHandler) TriggerResearch(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	var req dto.ResearchTriggerRequest
	if err := c.ShouldBindJSON(&req); err != nil && !errors.Is(err, io.EOF) {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	report, err := h.researchService.TriggerResearch(c.Request.Context(), userID, req)
	if err != nil {
		log.Printf("TriggerResearch failed for user %s: %v", userID, err)
		if strings.Contains(err.Error(), "failed to call python ai service") {
			c.JSON(http.StatusBadGateway, gin.H{"error": "AI research service is unavailable (check that py-be is running)"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to run research"})
		return
	}

	c.JSON(http.StatusCreated, report)
}

// GetLatestReport godoc
// @Summary      Get latest research report
// @Tags         Research
// @Produce      json
// @Security     CookieAuth
// @Success      200  {object}  model.ResearchReport
// @Failure      401  {object}  map[string]string
// @Failure      404  {object}  map[string]string
// @Router       /research/latest [get]
func (h *ResearchHandler) GetLatestReport(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	report, err := h.researchService.GetLatestReport(c.Request.Context(), userID)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "no research report found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch latest report"})
		return
	}

	c.JSON(http.StatusOK, report)
}

// GetReportHistory godoc
// @Summary      List research report history
// @Tags         Research
// @Produce      json
// @Security     CookieAuth
// @Param        limit   query     int  false  "Page size (default 10, max 50)"
// @Param        offset  query     int  false  "Offset (default 0)"
// @Success      200     {array}   model.ResearchReport
// @Failure      401     {object}  map[string]string
// @Router       /research/history [get]
func (h *ResearchHandler) GetReportHistory(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))
	offset, _ := strconv.Atoi(c.DefaultQuery("offset", "0"))

	reports, err := h.researchService.GetReportHistory(c.Request.Context(), userID, limit, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch report history"})
		return
	}

	c.JSON(http.StatusOK, reports)
}

// GetReportByID godoc
// @Summary      Get research report by ID
// @Tags         Research
// @Produce      json
// @Security     CookieAuth
// @Param        id   path      string  true  "Report UUID"
// @Success      200  {object}  model.ResearchReport
// @Failure      400  {object}  map[string]string
// @Failure      401  {object}  map[string]string
// @Failure      403  {object}  map[string]string
// @Failure      404  {object}  map[string]string
// @Router       /research/{id} [get]
func (h *ResearchHandler) GetReportByID(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	reportID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid report id"})
		return
	}

	report, err := h.researchService.GetReportByID(c.Request.Context(), userID, reportID)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "research report not found"})
			return
		}
		if errors.Is(err, service.ErrForbidden) {
			c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch report"})
		return
	}

	c.JSON(http.StatusOK, report)
}

// GetAllIdeas godoc
// @Summary      List all synthesized content ideas across reports
// @Tags         Research
// @Produce      json
// @Security     CookieAuth
// @Param        limit   query     int  false  "Page size (default 20, max 100)"
// @Param        offset  query     int  false  "Offset (default 0)"
// @Success      200     {object}  dto.AllIdeasResponse
// @Failure      401     {object}  map[string]string
// @Router       /research/ideas [get]
func (h *ResearchHandler) GetAllIdeas(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	offset, _ := strconv.Atoi(c.DefaultQuery("offset", "0"))

	resp, err := h.researchService.GetAllIdeas(c.Request.Context(), userID, limit, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch ideas"})
		return
	}

	c.JSON(http.StatusOK, resp)
}

// GetAdminUsage godoc
// @Summary      Get aggregated LLM token usage across all users (Admin only)
// @Tags         Admin
// @Produce      json
// @Security     CookieAuth
// @Success      200  {object}  dto.AdminUsageSummaryResponse
// @Failure      401  {object}  map[string]string
// @Failure      403  {object}  map[string]string
// @Router       /admin/usage [get]
func (h *ResearchHandler) GetAdminUsage(c *gin.Context) {
	summary, err := h.researchService.GetAdminUsageSummary(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch token usage"})
		return
	}

	c.JSON(http.StatusOK, summary)
}
