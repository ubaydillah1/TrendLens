package handler

import (
	"errors"
	"net/http"

	"trendlens-core/internal/dto"
	"trendlens-core/internal/middleware"
	"trendlens-core/internal/service"

	"github.com/gin-gonic/gin"
)

type UserHandler struct {
	userService  service.UserService
	secureCookie bool
}

func NewUserHandler(userService service.UserService, secureCookie bool) *UserHandler {
	return &UserHandler{
		userService:  userService,
		secureCookie: secureCookie,
	}
}

// Register godoc
// @Summary      Create a new user account (Admin only)
// @Tags         Admin
// @Accept       json
// @Produce      json
// @Security     CookieAuth
// @Param        request  body      dto.UserRegisterRequest  true  "Create user payload"
// @Success      201      {object}  map[string]any
// @Failure      400      {object}  map[string]string
// @Failure      401      {object}  map[string]string
// @Failure      403      {object}  map[string]string
// @Failure      409      {object}  map[string]string
// @Router       /admin/users [post]
func (h *UserHandler) Register(c *gin.Context) {
	var req dto.UserRegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	user, err := h.userService.Register(c.Request.Context(), req)
	if err != nil {
		if errors.Is(err, service.ErrUserAlreadyExists) {
			c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to register user"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "user registered successfully",
		"user":    user,
	})
}

// Login godoc
// @Summary      Login and set HttpOnly JWT cookie
// @Tags         Auth
// @Accept       json
// @Produce      json
// @Param        request  body      dto.UserLoginRequest  true  "Login payload"
// @Success      200      {object}  map[string]any
// @Failure      400      {object}  map[string]string
// @Failure      401      {object}  map[string]string
// @Router       /auth/login [post]
func (h *UserHandler) Login(c *gin.Context) {
	var req dto.UserLoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	resp, err := h.userService.Login(c.Request.Context(), req)
	if err != nil {
		if errors.Is(err, service.ErrInvalidCredentials) {
			c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to login"})
		return
	}

	if resp.Token != nil {
		c.SetSameSite(http.SameSiteLaxMode)
		c.SetCookie(middleware.AuthCookieName, *resp.Token, 72*3600, "/", "", h.secureCookie, true)
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "login successful",
		"user":    resp.User,
	})
}

// Logout godoc
// @Summary      Clear authentication cookie
// @Tags         Auth
// @Produce      json
// @Success      200  {object}  map[string]string
// @Router       /auth/logout [post]
func (h *UserHandler) Logout(c *gin.Context) {
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie(middleware.AuthCookieName, "", -1, "/", "", h.secureCookie, true)
	c.JSON(http.StatusOK, gin.H{"message": "logged out successfully"})
}

// ListUsers godoc
// @Summary      List all user accounts (Admin only)
// @Tags         Admin
// @Produce      json
// @Security     CookieAuth
// @Success      200  {array}   dto.UserResponse
// @Failure      401  {object}  map[string]string
// @Failure      403  {object}  map[string]string
// @Router       /admin/users [get]
func (h *UserHandler) ListUsers(c *gin.Context) {
	users, err := h.userService.ListUsers(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to list users"})
		return
	}

	c.JSON(http.StatusOK, users)
}

// GetProfile godoc
// @Summary      Get current user profile
// @Tags         User
// @Produce      json
// @Security     CookieAuth
// @Success      200  {object}  model.User
// @Failure      401  {object}  map[string]string
// @Failure      404  {object}  map[string]string
// @Router       /me [get]
func (h *UserHandler) GetProfile(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	user, err := h.userService.GetProfile(c.Request.Context(), userID)
	if err != nil {
		if errors.Is(err, service.ErrUserNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch profile"})
		return
	}

	c.JSON(http.StatusOK, user)
}

// GetCreatorSettings godoc
// @Summary      Get creator settings
// @Tags         Settings
// @Produce      json
// @Security     CookieAuth
// @Success      200  {object}  model.CreatorSettings
// @Failure      401  {object}  map[string]string
// @Failure      404  {object}  map[string]string
// @Router       /settings [get]
func (h *UserHandler) GetCreatorSettings(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	settings, err := h.userService.GetCreatorSettings(c.Request.Context(), userID)
	if err != nil {
		if errors.Is(err, service.ErrCreatorSettingsNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch creator settings"})
		return
	}

	c.JSON(http.StatusOK, settings)
}

// UpdateCreatorSettings godoc
// @Summary      Create or update creator settings
// @Tags         Settings
// @Accept       json
// @Produce      json
// @Security     CookieAuth
// @Param        request  body      dto.UpdateCreatorSettingsRequest  true  "Creator settings payload"
// @Success      200      {object}  model.CreatorSettings
// @Failure      400      {object}  map[string]string
// @Failure      401      {object}  map[string]string
// @Router       /settings [put]
func (h *UserHandler) UpdateCreatorSettings(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	var req dto.UpdateCreatorSettingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	settings, err := h.userService.UpdateCreatorSettings(c.Request.Context(), userID, req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to update creator settings"})
		return
	}

	c.JSON(http.StatusOK, settings)
}
