package services

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"math/big"
	"net/url"
	"strings"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"url-shorten/internal/cache"
	"url-shorten/internal/models"
)

const (
	base62Chars    = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
	defaultCodeLen = 6
	maxRetries     = 5
	maxURLLength   = 2048
	cacheTTL       = time.Hour
)

var (
	ErrURLNotFound    = errors.New("URL not found")
	ErrURLExpired     = errors.New("URL has expired")
	ErrAliasExists    = errors.New("custom alias already exists")
	ErrInvalidURL     = errors.New("invalid URL format")
	ErrURLTooLong     = errors.New("URL exceeds maximum length")
	ErrCodeGeneration = errors.New("failed to generate unique code")
)

type URLService struct {
	db    *gorm.DB
	cache *cache.RedisCache
}

func NewURLService(db *gorm.DB, cache *cache.RedisCache) *URLService {
	return &URLService{
		db:    db,
		cache: cache,
	}
}

// GenerateShortCode generates a random base62 short code
func (s *URLService) GenerateShortCode(length int) (string, error) {
	if length <= 0 {
		length = defaultCodeLen
	}

	result := make([]byte, length)
	charLen := big.NewInt(int64(len(base62Chars)))

	for i := 0; i < length; i++ {
		num, err := rand.Int(rand.Reader, charLen)
		if err != nil {
			return "", err
		}
		result[i] = base62Chars[num.Int64()]
	}

	return string(result), nil
}

// GenerateUniqueShortCode generates a unique short code with collision detection
func (s *URLService) GenerateUniqueShortCode() (string, error) {
	for i := 0; i < maxRetries; i++ {
		code, err := s.GenerateShortCode(defaultCodeLen)
		if err != nil {
			return "", err
		}

		// Check if code exists
		var count int64
		s.db.Model(&models.ShortURL{}).Where("short_code = ?", code).Count(&count)
		if count == 0 {
			return code, nil
		}
	}

	return "", ErrCodeGeneration
}

// ValidateURL validates the URL format and length
func (s *URLService) ValidateURL(rawURL string) error {
	// Trim whitespace
	rawURL = strings.TrimSpace(rawURL)

	if rawURL == "" {
		return ErrInvalidURL
	}

	if len(rawURL) > maxURLLength {
		return ErrURLTooLong
	}

	// Use url.Parse instead of ParseRequestURI for better compatibility
	parsed, err := url.Parse(rawURL)
	if err != nil {
		return ErrInvalidURL
	}

	// Must have http or https scheme
	scheme := strings.ToLower(parsed.Scheme)
	if scheme != "http" && scheme != "https" {
		return ErrInvalidURL
	}

	// Must have a host
	if parsed.Host == "" {
		return ErrInvalidURL
	}

	return nil
}

// CreateShortURL creates a new short URL
func (s *URLService) CreateShortURL(ctx context.Context, originalURL string, userID *uuid.UUID, customAlias *string, expiresAt *time.Time) (*models.ShortURL, error) {
	// Validate URL
	if err := s.ValidateURL(originalURL); err != nil {
		return nil, err
	}

	var shortCode string
	var err error

	// Use custom alias or generate code
	if customAlias != nil && *customAlias != "" {
		// Check if alias already exists
		var count int64
		s.db.Model(&models.ShortURL{}).Where("short_code = ? OR custom_alias = ?", *customAlias, *customAlias).Count(&count)
		if count > 0 {
			return nil, ErrAliasExists
		}
		shortCode = *customAlias
	} else {
		shortCode, err = s.GenerateUniqueShortCode()
		if err != nil {
			return nil, err
		}
	}

	// Create the short URL
	shortURL := &models.ShortURL{
		ShortCode:   shortCode,
		OriginalURL: originalURL,
		UserID:      userID,
		CustomAlias: customAlias,
		ExpiresAt:   expiresAt,
	}

	if err := s.db.Create(shortURL).Error; err != nil {
		return nil, err
	}

	// Cache the URL
	if s.cache != nil {
		_ = s.cache.SetURL(ctx, shortCode, originalURL, cacheTTL)
		if customAlias != nil && *customAlias != "" {
			_ = s.cache.SetCustomURL(ctx, *customAlias, originalURL, cacheTTL)
		}
	}

	return shortURL, nil
}

// GetShortURLByCode retrieves a short URL by its code
func (s *URLService) GetShortURLByCode(ctx context.Context, code string) (*models.ShortURL, error) {
	var shortURL models.ShortURL
	result := s.db.Where("short_code = ? OR custom_alias = ?", code, code).First(&shortURL)
	if result.Error != nil {
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			return nil, ErrURLNotFound
		}
		return nil, result.Error
	}

	// Check if expired
	if shortURL.IsExpired() {
		return nil, ErrURLExpired
	}

	return &shortURL, nil
}

// GetOriginalURL retrieves the original URL, using cache first
func (s *URLService) GetOriginalURL(ctx context.Context, code string) (string, error) {
	// Try cache first
	if s.cache != nil {
		if url, err := s.cache.GetURL(ctx, code); err == nil {
			return url, nil
		}
	}

	// Fallback to database
	shortURL, err := s.GetShortURLByCode(ctx, code)
	if err != nil {
		return "", err
	}

	// Cache for next time
	if s.cache != nil {
		_ = s.cache.SetURL(ctx, code, shortURL.OriginalURL, cacheTTL)
	}

	return shortURL.OriginalURL, nil
}

// GetShortURLByID retrieves a short URL by its ID
func (s *URLService) GetShortURLByID(id uint64) (*models.ShortURL, error) {
	var shortURL models.ShortURL
	result := s.db.First(&shortURL, id)
	if result.Error != nil {
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			return nil, ErrURLNotFound
		}
		return nil, result.Error
	}
	return &shortURL, nil
}

// GetUserURLs retrieves all URLs for a user with pagination
func (s *URLService) GetUserURLs(userID uuid.UUID, page, limit int) ([]models.ShortURL, int64, error) {
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 10
	}

	offset := (page - 1) * limit

	var urls []models.ShortURL
	var total int64

	// Get total count
	s.db.Model(&models.ShortURL{}).Where("user_id = ?", userID).Count(&total)

	// Get paginated results
	result := s.db.Where("user_id = ?", userID).
		Order("created_at DESC").
		Offset(offset).
		Limit(limit).
		Find(&urls)

	if result.Error != nil {
		return nil, 0, result.Error
	}

	return urls, total, nil
}

// DeleteShortURL deletes a short URL
func (s *URLService) DeleteShortURL(ctx context.Context, id uint64, userID *uuid.UUID) error {
	var shortURL models.ShortURL

	query := s.db.Where("id = ?", id)
	if userID != nil {
		query = query.Where("user_id = ?", *userID)
	}

	result := query.First(&shortURL)
	if result.Error != nil {
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			return ErrURLNotFound
		}
		return result.Error
	}

	// Delete associated click stats first (in case FK constraint doesn't have CASCADE)
	if err := s.db.Where("short_url_id = ?", id).Delete(&models.ClickStat{}).Error; err != nil {
		return fmt.Errorf("failed to delete click stats: %w", err)
	}

	// Delete from database
	if err := s.db.Delete(&shortURL).Error; err != nil {
		return err
	}

	// Remove from cache
	if s.cache != nil {
		_ = s.cache.DeleteURL(ctx, shortURL.ShortCode)
		if shortURL.CustomAlias != nil {
			_ = s.cache.DeleteCustomURL(ctx, *shortURL.CustomAlias)
		}
	}

	return nil
}

// IncrementClickCount increments the click count for a URL
func (s *URLService) IncrementClickCount(id uint64) error {
	return s.db.Model(&models.ShortURL{}).Where("id = ?", id).
		UpdateColumn("click_count", gorm.Expr("click_count + ?", 1)).Error
}

// RecordClick records a click event for analytics
func (s *URLService) RecordClick(shortURLID uint64, ipAddress, userAgent, referer string) error {
	click := &models.ClickStat{
		ShortURLID: shortURLID,
		UserAgent:  userAgent,
		Referer:    referer,
	}

	return s.db.Create(click).Error
}

// UpdateQRCode updates the QR code data for a short URL
func (s *URLService) UpdateQRCode(id uint64, qrCodeData string) error {
	return s.db.Model(&models.ShortURL{}).Where("id = ?", id).
		Update("qr_code_data", qrCodeData).Error
}

// CleanupExpiredURLs removes expired URLs
func (s *URLService) CleanupExpiredURLs(ctx context.Context) (int64, error) {
	result := s.db.Where("expires_at IS NOT NULL AND expires_at < ?", time.Now()).
		Delete(&models.ShortURL{})
	return result.RowsAffected, result.Error
}

// BuildShortURL builds the full short URL
func (s *URLService) BuildShortURL(baseURL, shortCode string) string {
	baseURL = strings.TrimSuffix(baseURL, "/")
	return fmt.Sprintf("%s/%s", baseURL, shortCode)
}
