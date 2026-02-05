package main

import (
	"log"
	"log/slog"
	"os"
	"time"

	"github.com/gin-gonic/gin"

	"url-shorten/internal/cache"
	"url-shorten/internal/config"
	"url-shorten/internal/database"
	"url-shorten/internal/handlers"
	"url-shorten/internal/jobs"
	"url-shorten/internal/middleware"
	"url-shorten/internal/services"
	"url-shorten/pkg/utils"
)

func main() {
	// Setup structured logging
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{
		Level: slog.LevelInfo,
	}))
	slog.SetDefault(logger)

	// Load configuration
	cfg := config.Load()
	slog.Info("Configuration loaded", "env", cfg.Env, "port", cfg.Port)

	// Connect to database
	db, err := database.Connect(cfg)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	// Run migrations
	if err := database.AutoMigrate(db); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	// Connect to Redis (optional - continue if fails)
	var redisCache *cache.RedisCache
	redisCache, err = cache.NewRedisCache(cfg)
	if err != nil {
		slog.Warn("Failed to connect to Redis, caching disabled", "error", err)
	} else {
		slog.Info("Redis connected successfully")
		defer redisCache.Close()
	}

	// Initialize JWT Manager
	jwtManager := utils.NewJWTManager(cfg.JWTSecret, cfg.JWTExpiry)

	// Initialize services
	authService := services.NewAuthService(db)
	urlService := services.NewURLService(db, redisCache)

	// Initialize handlers
	healthHandler := handlers.NewHealthHandler(db, redisCache)
	authHandler := handlers.NewAuthHandler(authService, jwtManager, cfg)
	urlHandler := handlers.NewURLHandler(urlService, cfg)
	qrHandler := handlers.NewQRHandler(urlService, cfg)

	// Initialize middleware
	authMiddleware := middleware.NewAuthMiddleware(jwtManager)
	rateLimiter := middleware.DefaultRateLimiter()
	strictRateLimiter := middleware.StrictRateLimiter()

	// Start background cleanup job
	cleanupJob := jobs.NewCleanupJob(urlService, time.Hour)
	cleanupJob.StartAsync()

	// Setup Gin
	if cfg.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	router := gin.New()

	// Global middleware
	router.Use(middleware.Recovery())
	router.Use(middleware.RequestID())
	router.Use(middleware.Logger())
	router.Use(middleware.CORS())

	// Health check (no rate limiting)
	router.GET("/health", healthHandler.HealthCheck)

	// API v1 routes
	v1 := router.Group("/api/v1")
	v1.Use(rateLimiter.RateLimit())
	{
		// Auth routes
		auth := v1.Group("/auth")
		auth.Use(strictRateLimiter.RateLimit())
		{
			auth.POST("/register", authHandler.Register)
			auth.POST("/login", authHandler.Login)
			auth.POST("/logout", authHandler.Logout)
			auth.GET("/me", authMiddleware.RequireAuth(), authHandler.GetMe)
			auth.POST("/change-password", authMiddleware.RequireAuth(), authHandler.ChangePassword)
		}

		// URL routes
		urls := v1.Group("/urls")
		{
			// Create URL (optional auth - guests can create too)
			urls.POST("", authMiddleware.OptionalAuth(), urlHandler.CreateURL)

			// List user's URLs (requires auth)
			urls.GET("", authMiddleware.RequireAuth(), urlHandler.ListURLs)

			// Get specific URL (optional auth)
			urls.GET("/:id", authMiddleware.OptionalAuth(), urlHandler.GetURL)

			// Delete URL (requires auth)
			urls.DELETE("/:id", authMiddleware.RequireAuth(), urlHandler.DeleteURL)

			// Get URL stats (optional auth)
			urls.GET("/:id/stats", authMiddleware.OptionalAuth(), urlHandler.GetURLStats)

			// Get QR code for URL
			urls.GET("/:id/qr", qrHandler.GetQRCode)
		}

		// Direct QR code by short code
		v1.GET("/qr/:shortCode", qrHandler.GetQRCodeByCode)
	}

	// Redirect route (high throughput, separate rate limiter)
	redirectLimiter := middleware.RedirectRateLimiter()
	router.GET("/:shortCode", redirectLimiter.RateLimit(), urlHandler.Redirect)

	// Start server
	slog.Info("Starting server", "port", cfg.Port, "base_url", cfg.BaseURL)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
