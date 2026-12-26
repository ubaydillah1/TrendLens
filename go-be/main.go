package main

import (
	"log"
	"net/http"
	"os"

	"trendlens-core/config"
	_ "trendlens-core/docs"
	"trendlens-core/internal/client"
	"trendlens-core/internal/handler"
	"trendlens-core/internal/middleware"
	"trendlens-core/internal/repository"
	"trendlens-core/internal/service"

	"github.com/gin-gonic/gin"
	swaggerFiles "github.com/swaggo/files"
	ginSwagger "github.com/swaggo/gin-swagger"
)

// @title           TrendLens Core API
// @version         1.0
// @description     Core backend service for TrendLens (Auth, Creator Settings, Research Orchestration).
// @BasePath        /api/v1
// @securityDefinitions.apikey CookieAuth
// @in              cookie
// @name            access_token
func main() {
	// Initialize database connection (loads .env via config.ConnectDB)
	db := config.ConnectDB()

	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		log.Fatal("JWT_SECRET environment variable is required")
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	secureCookie := os.Getenv("COOKIE_SECURE") == "true"

	// Initialize repositories, clients, services, and handlers
	userRepo := repository.NewUserRepository(db)
	researchRepo := repository.NewResearchRepository(db)
	aiClient := client.NewPythonAIClient()

	userService := service.NewUserService(userRepo, jwtSecret)
	researchService := service.NewResearchService(researchRepo, userRepo, aiClient)

	userHandler := handler.NewUserHandler(userService, secureCookie)
	researchHandler := handler.NewResearchHandler(researchService)

	r := gin.Default()

	r.GET("/ping", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"message":  "pong",
			"database": "connected",
		})
	})

	swaggerUser := os.Getenv("SWAGGER_USER")
	if swaggerUser == "" {
		swaggerUser = "admin"
	}
	swaggerPass := os.Getenv("SWAGGER_PASS")

	swaggerHandlers := []gin.HandlerFunc{}
	if swaggerPass != "" {
		swaggerHandlers = append(swaggerHandlers, gin.BasicAuth(gin.Accounts{
			swaggerUser: swaggerPass,
		}))
	}
	swaggerHandlers = append(swaggerHandlers, func(c *gin.Context) {
		if c.Param("any") == "/" || c.Param("any") == "" {
			c.Redirect(http.StatusMovedPermanently, "/swagger/index.html")
			return
		}
		ginSwagger.WrapHandler(swaggerFiles.Handler)(c)
	})
	r.GET("/swagger/*any", swaggerHandlers...)

	r.NoRoute(func(c *gin.Context) {
		c.JSON(http.StatusNotFound, gin.H{
			"error":  "route not found",
			"method": c.Request.Method,
			"path":   c.Request.URL.Path,
		})
	})

	v1 := r.Group("/api/v1")
	{
		auth := v1.Group("/auth")
		{
			auth.POST("/register", userHandler.Register)
			auth.POST("/login", userHandler.Login)
			auth.POST("/logout", userHandler.Logout)
		}

		protected := v1.Group("")
		protected.Use(middleware.AuthMiddleware(jwtSecret))
		{
			protected.GET("/me", userHandler.GetProfile)
			protected.GET("/settings", userHandler.GetCreatorSettings)
			protected.PUT("/settings", userHandler.UpdateCreatorSettings)

			research := protected.Group("/research")
			{
				research.POST("/trigger", researchHandler.TriggerResearch)
				research.GET("/latest", researchHandler.GetLatestReport)
				research.GET("/history", researchHandler.GetReportHistory)
				research.GET("/:id", researchHandler.GetReportByID)
			}
		}
	}

	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
