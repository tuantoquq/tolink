package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"url-shorten/internal/cache"
)

type HealthHandler struct {
	db    *gorm.DB
	cache *cache.RedisCache
}

func NewHealthHandler(db *gorm.DB, cache *cache.RedisCache) *HealthHandler {
	return &HealthHandler{
		db:    db,
		cache: cache,
	}
}

type HealthResponse struct {
	Status   string            `json:"status"`
	Services map[string]string `json:"services"`
}

func (h *HealthHandler) HealthCheck(c *gin.Context) {
	services := make(map[string]string)

	// Check database
	sqlDB, err := h.db.DB()
	if err != nil || sqlDB.Ping() != nil {
		services["database"] = "error"
	} else {
		services["database"] = "ok"
	}

	// Check Redis
	if h.cache != nil && h.cache.Ping(c.Request.Context()) != nil {
		services["cache"] = "error"
	} else if h.cache != nil {
		services["cache"] = "ok"
	}

	// Determine overall status
	status := "healthy"
	for _, v := range services {
		if v == "error" {
			status = "degraded"
			break
		}
	}

	c.JSON(http.StatusOK, HealthResponse{
		Status:   status,
		Services: services,
	})
}
