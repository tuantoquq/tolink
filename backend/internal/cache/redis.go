package cache

import (
	"context"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"

	"url-shorten/internal/config"
)

type RedisCache struct {
	client *redis.Client
}

func NewRedisCache(cfg *config.Config) (*RedisCache, error) {
	client := redis.NewClient(&redis.Options{
		Addr:     fmt.Sprintf("%s:%s", cfg.RedisHost, cfg.RedisPort),
		Password: "",
		DB:       0,
	})

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := client.Ping(ctx).Err(); err != nil {
		return nil, fmt.Errorf("failed to connect to Redis: %w", err)
	}

	return &RedisCache{client: client}, nil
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
