package handlers

import (
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/skip2/go-qrcode"

	"url-shorten/internal/config"
	"url-shorten/internal/services"
	"url-shorten/pkg/utils"
)

type QRHandler struct {
	urlService *services.URLService
	config     *config.Config
}

func NewQRHandler(urlService *services.URLService, cfg *config.Config) *QRHandler {
	return &QRHandler{
		urlService: urlService,
		config:     cfg,
	}
}

// GetQRCode generates and returns a QR code for a short URL
// GET /api/v1/urls/:id/qr
func (h *QRHandler) GetQRCode(c *gin.Context) {
	idParam := c.Param("id")
	id, err := strconv.ParseUint(idParam, 10, 64)
	if err != nil {
		utils.BadRequestError(c, "Invalid URL ID")
		return
	}

	// Get the short URL
	shortURL, err := h.urlService.GetShortURLByID(id)
	if err != nil {
		if err == services.ErrURLNotFound {
			utils.NotFoundError(c, "URL not found")
			return
		}
		utils.InternalError(c, "Failed to retrieve URL")
		return
	}

	// Check if URL is expired
	if shortURL.IsExpired() {
		utils.ExpiredError(c, "This short URL has expired")
		return
	}

	// Build the full short URL
	fullShortURL := h.urlService.BuildShortURL(h.config.BaseURL, shortURL.ShortCode)

	// Get size from query parameter (default: 256)
	size, _ := strconv.Atoi(c.DefaultQuery("size", "256"))
	if size < 64 {
		size = 64
	}
	if size > 1024 {
		size = 1024
	}

	// Generate QR code
	qrCode, err := qrcode.Encode(fullShortURL, qrcode.Medium, size)
	if err != nil {
		utils.InternalError(c, "Failed to generate QR code")
		return
	}

	// Set content type and send the image
	c.Header("Content-Type", "image/png")
	c.Header("Content-Disposition", "inline; filename=\"qr-"+shortURL.ShortCode+".png\"")
	c.Header("Cache-Control", "public, max-age=3600")
	c.Data(200, "image/png", qrCode)
}

// GetQRCodeByCode generates a QR code using the short code directly
// GET /api/v1/qr/:shortCode
func (h *QRHandler) GetQRCodeByCode(c *gin.Context) {
	shortCode := c.Param("shortCode")

	// Verify the short code exists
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

	// Build the full short URL
	fullShortURL := h.urlService.BuildShortURL(h.config.BaseURL, shortURL.ShortCode)

	// Get size from query parameter (default: 256)
	size, _ := strconv.Atoi(c.DefaultQuery("size", "256"))
	if size < 64 {
		size = 64
	}
	if size > 1024 {
		size = 1024
	}

	// Generate QR code
	qrCode, err := qrcode.Encode(fullShortURL, qrcode.Medium, size)
	if err != nil {
		utils.InternalError(c, "Failed to generate QR code")
		return
	}

	// Set content type and send the image
	c.Header("Content-Type", "image/png")
	c.Header("Content-Disposition", "inline; filename=\"qr-"+shortURL.ShortCode+".png\"")
	c.Header("Cache-Control", "public, max-age=3600")
	c.Data(200, "image/png", qrCode)
}
