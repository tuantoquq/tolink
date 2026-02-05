package handlers

import (
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"

	"url-shorten/internal/config"
	"url-shorten/internal/middleware"
	"url-shorten/internal/models"
	"url-shorten/internal/services"
	"url-shorten/pkg/utils"
)

type URLHandler struct {
	urlService *services.URLService
	config     *config.Config
	validate   *validator.Validate
}

func NewURLHandler(urlService *services.URLService, cfg *config.Config) *URLHandler {
	return &URLHandler{
		urlService: urlService,
		config:     cfg,
		validate:   validator.New(),
	}
}

// CreateURLRequest represents the request to create a short URL
type CreateURLRequest struct {
	OriginalURL string  `json:"original_url" validate:"required,url,max=2048"`
	CustomAlias *string `json:"custom_alias,omitempty" validate:"omitempty,min=3,max=50,alphanum"`
	ExpiresAt   *string `json:"expires_at,omitempty"`
}

// URLResponse represents a short URL in the response
type URLResponse struct {
	ID          uint64  `json:"id"`
	ShortCode   string  `json:"short_code"`
	ShortURL    string  `json:"short_url"`
	OriginalURL string  `json:"original_url"`
	CustomAlias *string `json:"custom_alias,omitempty"`
	ExpiresAt   *string `json:"expires_at,omitempty"`
	ClickCount  uint64  `json:"click_count"`
	QRCodeURL   string  `json:"qr_code_url"`
	CreatedAt   string  `json:"created_at"`
	UpdatedAt   string  `json:"updated_at"`
}

// ListURLsResponse represents the paginated list response
type ListURLsResponse struct {
	URLs  []URLResponse `json:"urls"`
	Total int64         `json:"total"`
	Page  int           `json:"page"`
	Limit int           `json:"limit"`
}


// CreateURL creates a new short URL
// POST /api/v1/urls
func (h *URLHandler) CreateURL(c *gin.Context) {
	var req CreateURLRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, "Invalid request body", nil)
		return
	}

	// Custom validation for URL
	if err := h.urlService.ValidateURL(req.OriginalURL); err != nil {
		utils.ValidationError(c, err.Error(), nil)
		return
	}

	// Validate custom alias if provided
	if req.CustomAlias != nil && *req.CustomAlias != "" {
		if len(*req.CustomAlias) < 3 || len(*req.CustomAlias) > 50 {
			utils.ValidationError(c, "Custom alias must be between 3 and 50 characters", nil)
			return
		}
	}

	// Parse expiration time if provided
	var expiresAt *time.Time
	if req.ExpiresAt != nil && *req.ExpiresAt != "" {
		parsed, err := time.Parse(time.RFC3339, *req.ExpiresAt)
		if err != nil {
			utils.ValidationError(c, "Invalid expiration date format. Use RFC3339 format", nil)
			return
		}
		if parsed.Before(time.Now()) {
			utils.ValidationError(c, "Expiration date must be in the future", nil)
			return
		}
		expiresAt = &parsed
	}

	// Get user ID if authenticated
	userID := middleware.GetUserIDPtr(c)

	// Create short URL
	shortURL, err := h.urlService.CreateShortURL(c.Request.Context(), req.OriginalURL, userID, req.CustomAlias, expiresAt)
	if err != nil {
		if err == services.ErrAliasExists {
			utils.ConflictError(c, "Custom alias is already taken")
			return
		}
		if err == services.ErrInvalidURL {
			utils.ValidationError(c, "Invalid URL format", nil)
			return
		}
		utils.InternalError(c, "Failed to create short URL")
		return
	}

	response := h.buildURLResponse(shortURL)
	utils.Created(c, response, "Short URL created successfully")
}

// ListURLs returns the authenticated user's URLs
// GET /api/v1/urls
func (h *URLHandler) ListURLs(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		utils.UnauthorizedError(c, "")
		return
	}

	// Parse pagination params
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))

	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 10
	}

	urls, total, err := h.urlService.GetUserURLs(userID, page, limit)
	if err != nil {
		utils.InternalError(c, "Failed to retrieve URLs")
		return
	}

	urlResponses := make([]URLResponse, len(urls))
	for i, url := range urls {
		urlResponses[i] = h.buildURLResponse(&url)
	}

	utils.Success(c, ListURLsResponse{
		URLs:  urlResponses,
		Total: total,
		Page:  page,
		Limit: limit,
	}, "")
}

// GetURL returns a specific URL by ID
// GET /api/v1/urls/:id
func (h *URLHandler) GetURL(c *gin.Context) {
	idParam := c.Param("id")
	id, err := strconv.ParseUint(idParam, 10, 64)
	if err != nil {
		utils.BadRequestError(c, "Invalid URL ID")
		return
	}

	shortURL, err := h.urlService.GetShortURLByID(id)
	if err != nil {
		if err == services.ErrURLNotFound {
			utils.NotFoundError(c, "URL not found")
			return
		}
		utils.InternalError(c, "Failed to retrieve URL")
		return
	}

	// Check ownership if authenticated
	if userID, ok := middleware.GetUserID(c); ok {
		if shortURL.UserID != nil && *shortURL.UserID != userID {
			utils.ForbiddenError(c, "You don't have permission to access this URL")
			return
		}
	}

	utils.Success(c, h.buildURLResponse(shortURL), "")
}

// DeleteURL deletes a URL
// DELETE /api/v1/urls/:id
func (h *URLHandler) DeleteURL(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		utils.UnauthorizedError(c, "")
		return
	}

	idParam := c.Param("id")
	id, err := strconv.ParseUint(idParam, 10, 64)
	if err != nil {
		utils.BadRequestError(c, "Invalid URL ID")
		return
	}

	if err := h.urlService.DeleteShortURL(c.Request.Context(), id, &userID); err != nil {
		if err == services.ErrURLNotFound {
			utils.NotFoundError(c, "URL not found")
			return
		}
		utils.InternalError(c, "Failed to delete URL")
		return
	}

	utils.Success(c, nil, "URL deleted successfully")
}

// Redirect redirects to the original URL
// GET /:shortCode
func (h *URLHandler) Redirect(c *gin.Context) {
	shortCode := c.Param("shortCode")

	// Get short URL details first (for click tracking)
	shortURL, err := h.urlService.GetShortURLByCode(c.Request.Context(), shortCode)
	if err != nil {
		if err == services.ErrURLNotFound {
			utils.NotFoundError(c, "Short URL not found")
			return
		}
		if err == services.ErrURLExpired {
			utils.ExpiredError(c, "This short URL has expired")
			return
		}
		utils.InternalError(c, "Failed to retrieve URL")
		return
	}

	// Increment click count asynchronously
	go func() {
		_ = h.urlService.IncrementClickCount(shortURL.ID)
		_ = h.urlService.RecordClick(shortURL.ID, c.ClientIP(), c.Request.UserAgent(), c.Request.Referer())
	}()

	// Redirect to original URL
	c.Redirect(302, shortURL.OriginalURL)
}

// GetURLStats returns statistics for a URL
// GET /api/v1/urls/:id/stats
func (h *URLHandler) GetURLStats(c *gin.Context) {
	idParam := c.Param("id")
	id, err := strconv.ParseUint(idParam, 10, 64)
	if err != nil {
		utils.BadRequestError(c, "Invalid URL ID")
		return
	}

	shortURL, err := h.urlService.GetShortURLByID(id)
	if err != nil {
		if err == services.ErrURLNotFound {
			utils.NotFoundError(c, "URL not found")
			return
		}
		utils.InternalError(c, "Failed to retrieve URL")
		return
	}

	// Check ownership
	if userID, ok := middleware.GetUserID(c); ok {
		if shortURL.UserID != nil && *shortURL.UserID != userID {
			utils.ForbiddenError(c, "You don't have permission to access this URL")
			return
		}
	}

	utils.Success(c, gin.H{
		"id":          shortURL.ID,
		"short_code":  shortURL.ShortCode,
		"click_count": shortURL.ClickCount,
		"created_at":  shortURL.CreatedAt.Format(time.RFC3339),
	}, "")
}

// buildURLResponse builds the URL response from a model
func (h *URLHandler) buildURLResponse(url *models.ShortURL) URLResponse {
	response := URLResponse{
		ID:          url.ID,
		ShortCode:   url.ShortCode,
		ShortURL:    h.urlService.BuildShortURL(h.config.BaseURL, url.ShortCode),
		OriginalURL: url.OriginalURL,
		CustomAlias: url.CustomAlias,
		ClickCount:  url.ClickCount,
		QRCodeURL:   h.config.BaseURL + "/api/v1/urls/" + strconv.FormatUint(url.ID, 10) + "/qr",
		CreatedAt:   url.CreatedAt.Format(time.RFC3339),
		UpdatedAt:   url.UpdatedAt.Format(time.RFC3339),
	}

	if url.ExpiresAt != nil {
		expiresAtStr := url.ExpiresAt.Format(time.RFC3339)
		response.ExpiresAt = &expiresAtStr
	}

	return response
}
