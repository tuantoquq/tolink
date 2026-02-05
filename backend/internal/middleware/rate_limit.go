package middleware

import (
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"

	"url-shorten/pkg/utils"
)

type RateLimiter struct {
	visitors map[string]*visitor
	mu       sync.RWMutex
	rate     int           // requests per window
	window   time.Duration // time window
}

type visitor struct {
	count    int
	lastSeen time.Time
}

func NewRateLimiter(rate int, window time.Duration) *RateLimiter {
	rl := &RateLimiter{
		visitors: make(map[string]*visitor),
		rate:     rate,
		window:   window,
	}

	// Start cleanup goroutine
	go rl.cleanup()

	return rl
}

func (rl *RateLimiter) cleanup() {
	ticker := time.NewTicker(time.Minute)
	for range ticker.C {
		rl.mu.Lock()
		for ip, v := range rl.visitors {
			if time.Since(v.lastSeen) > rl.window {
				delete(rl.visitors, ip)
			}
		}
		rl.mu.Unlock()
	}
}

func (rl *RateLimiter) isAllowed(ip string) bool {
	rl.mu.Lock()
	defer rl.mu.Unlock()

	v, exists := rl.visitors[ip]
	if !exists {
		rl.visitors[ip] = &visitor{count: 1, lastSeen: time.Now()}
		return true
	}

	if time.Since(v.lastSeen) > rl.window {
		v.count = 1
		v.lastSeen = time.Now()
		return true
	}

	if v.count >= rl.rate {
		return false
	}

	v.count++
	v.lastSeen = time.Now()
	return true
}

// RateLimit middleware limits requests per IP
func (rl *RateLimiter) RateLimit() gin.HandlerFunc {
	return func(c *gin.Context) {
		ip := c.ClientIP()

		if !rl.isAllowed(ip) {
			utils.RateLimitedError(c)
			c.Abort()
			return
		}

		c.Next()
	}
}

// DefaultRateLimiter returns a rate limiter with default settings
// 100 requests per minute for general API
func DefaultRateLimiter() *RateLimiter {
	return NewRateLimiter(100, time.Minute)
}

// StrictRateLimiter returns a stricter rate limiter
// 20 requests per minute for sensitive endpoints
func StrictRateLimiter() *RateLimiter {
	return NewRateLimiter(20, time.Minute)
}

// RedirectRateLimiter returns a rate limiter for redirect endpoints
// 1000 requests per minute (high throughput needed)
func RedirectRateLimiter() *RateLimiter {
	return NewRateLimiter(1000, time.Minute)
}

// SimpleRateLimit is a simpler rate limiting middleware without Redis
func SimpleRateLimit(requestsPerMinute int) gin.HandlerFunc {
	limiter := NewRateLimiter(requestsPerMinute, time.Minute)
	return limiter.RateLimit()
}

// SetRateLimitHeaders sets rate limit headers on the response
func SetRateLimitHeaders(c *gin.Context, limit, remaining int, reset time.Time) {
	c.Header("X-RateLimit-Limit", string(rune(limit)))
	c.Header("X-RateLimit-Remaining", string(rune(remaining)))
	c.Header("X-RateLimit-Reset", reset.Format(http.TimeFormat))
}
