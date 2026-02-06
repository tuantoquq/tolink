package cache

import (
	"context"
	"crypto/tls"
	"fmt"
	"log/slog"
	"net/url"
	"strconv"
	"time"

	"github.com/redis/go-redis/v9"

	"url-shorten/internal/config"
)

type RedisCache struct {
	client *redis.Client
}

func NewRedisCache(cfg *config.Config) (*RedisCache, error) {
	var client *redis.Client

	// Log connection info
	if cfg.RedisURL != "" {
		slog.Info("Connecting to Redis using REDIS_URL", "url", maskPassword(cfg.RedisURL))

		// Parse the Redis URL
		redisOpts, err := parseRedisURL(cfg.RedisURL)
		if err != nil {
			return nil, fmt.Errorf("failed to parse Redis URL: %w", err)
		}

		client = redis.NewClient(redisOpts)
	} else {
		addr := cfg.GetRedisAddr()
		password := cfg.GetRedisPassword()

		slog.Info("Connecting to Redis using individual parameters", "addr", addr)

		client = redis.NewClient(&redis.Options{
			Addr:     addr,
			Password: password,
			DB:       0,
		})
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := client.Ping(ctx).Err(); err != nil {
		return nil, fmt.Errorf("failed to connect to Redis: %w", err)
	}

	slog.Info("Redis connected successfully")

	return &RedisCache{client: client}, nil
}

// parseRedisURL parses a Redis URL and returns redis.Options
// Supports both redis:// and rediss:// (TLS) URLs
func parseRedisURL(redisURL string) (*redis.Options, error) {
	u, err := url.Parse(redisURL)
	if err != nil {
		return nil, fmt.Errorf("invalid Redis URL: %w", err)
	}

	opts := &redis.Options{
		Network: "tcp",
	}

	// Set address
	host := u.Hostname()
	port := u.Port()
	if port == "" {
		if u.Scheme == "rediss" {
			port = "6380" // Default TLS port
		} else {
			port = "6379" // Default port
		}
	}
	opts.Addr = fmt.Sprintf("%s:%s", host, port)

	// Set password
	if u.User != nil {
		password, _ := u.User.Password()
		opts.Password = password

		// Username (for Redis ACL)
		if username := u.User.Username(); username != "" {
			opts.Username = username
		}
	}

	// Parse database from path
	if u.Path != "" && u.Path != "/" {
		dbStr := u.Path[1:] // Remove leading slash
		if dbStr != "" {
			db, err := strconv.Atoi(dbStr)
			if err != nil {
				return nil, fmt.Errorf("invalid database number: %w", err)
			}
			opts.DB = db
		}
	}

	// Enable TLS for rediss:// URLs
	if u.Scheme == "rediss" {
		opts.TLSConfig = &tls.Config{
			InsecureSkipVerify: false,
		}
		slog.Info("Redis TLS enabled")
	}

	return opts, nil
}

// maskPassword masks the password in a URL for logging
func maskPassword(redisURL string) string {
	u, err := url.Parse(redisURL)
	if err != nil {
		return redisURL
	}

	if u.User != nil {
		password, _ := u.User.Password()
		if password != "" {
			// Replace password with ***
			maskedURL := redisURL
			maskedURL = maskedURL[:len(u.Scheme)+3] + // rediss:// or redis://
				u.User.Username() + ":***@" +
				u.Host +
				u.Path
			return maskedURL
		}
	}
	return redisURL
}

func (c *RedisCache) Ping(ctx context.Context) error {
	return c.client.Ping(ctx).Err()
}

func (c *RedisCache) Close() error {
	return c.client.Close()
}

// GetURL retrieves original URL from cache
func (c *RedisCache) GetURL(ctx context.Context, shortCode string) (string, error) {
	key := fmt.Sprintf("url:%s", shortCode)
	return c.client.Get(ctx, key).Result()
}

// SetURL stores original URL in cache
func (c *RedisCache) SetURL(ctx context.Context, shortCode, originalURL string, ttl time.Duration) error {
	key := fmt.Sprintf("url:%s", shortCode)
	return c.client.Set(ctx, key, originalURL, ttl).Err()
}

// DeleteURL removes URL from cache
func (c *RedisCache) DeleteURL(ctx context.Context, shortCode string) error {
	key := fmt.Sprintf("url:%s", shortCode)
	return c.client.Del(ctx, key).Err()
}

// GetCustomURL retrieves original URL by custom alias from cache
func (c *RedisCache) GetCustomURL(ctx context.Context, alias string) (string, error) {
	key := fmt.Sprintf("url:custom:%s", alias)
	return c.client.Get(ctx, key).Result()
}

// SetCustomURL stores original URL by custom alias in cache
func (c *RedisCache) SetCustomURL(ctx context.Context, alias, originalURL string, ttl time.Duration) error {
	key := fmt.Sprintf("url:custom:%s", alias)
	return c.client.Set(ctx, key, originalURL, ttl).Err()
}

// DeleteCustomURL removes custom alias URL from cache
func (c *RedisCache) DeleteCustomURL(ctx context.Context, alias string) error {
	key := fmt.Sprintf("url:custom:%s", alias)
	return c.client.Del(ctx, key).Err()
}
