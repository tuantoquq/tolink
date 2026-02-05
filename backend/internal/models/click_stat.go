package models

import (
	"net"
	"time"
)

type ClickStat struct {
	ID         uint64    `gorm:"primaryKey;autoIncrement" json:"id"`
	ShortURLID uint64    `gorm:"not null;index" json:"short_url_id"`
	IPAddress  net.IP    `gorm:"type:inet" json:"ip_address,omitempty"`
	UserAgent  string    `gorm:"type:text" json:"user_agent,omitempty"`
	Referer    string    `gorm:"type:text" json:"referer,omitempty"`
	ClickedAt  time.Time `gorm:"autoCreateTime;index" json:"clicked_at"`
	ShortURL   *ShortURL `gorm:"foreignKey:ShortURLID" json:"short_url,omitempty"`
}

func (ClickStat) TableName() string {
	return "click_stats"
}
