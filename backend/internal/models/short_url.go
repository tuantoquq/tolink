package models

import (
	"time"

	"github.com/google/uuid"
)

type ShortURL struct {
	ID          uint64     `gorm:"primaryKey;autoIncrement" json:"id"`
	ShortCode   string     `gorm:"uniqueIndex;not null;size:10" json:"short_code"`
	OriginalURL string     `gorm:"not null;type:text" json:"original_url"`
	UserID      *uuid.UUID `gorm:"type:uuid;index" json:"user_id,omitempty"`
	CustomAlias *string    `gorm:"uniqueIndex;size:50" json:"custom_alias,omitempty"`
	ExpiresAt   *time.Time `gorm:"index" json:"expires_at,omitempty"`
	ClickCount  uint64     `gorm:"default:0" json:"click_count"`
	QRCodeData  string     `gorm:"type:text" json:"qr_code_data,omitempty"`
	CreatedAt   time.Time  `gorm:"autoCreateTime" json:"created_at"`
	UpdatedAt   time.Time  `gorm:"autoUpdateTime" json:"updated_at"`
	User        *User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
}

func (ShortURL) TableName() string {
	return "short_urls"
}

// IsExpired checks if the short URL has expired
func (s *ShortURL) IsExpired() bool {
	if s.ExpiresAt == nil {
		return false
	}
	return time.Now().After(*s.ExpiresAt)
}
