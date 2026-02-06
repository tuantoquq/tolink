package config

import (
	"fmt"
	"net/url"
	"os"
	"strconv"
	"time"

	"github.com/joho/godotenv"
)

type Config struct {
	// Server
	Port    string
	BaseURL string
	Env     string

	// Database
	DatabaseURL string
	DBHost      string
	DBPort      string
	DBUser      string
	DBPassword  string
	DBName      string

	// Redis
	RedisURL      string
	RedisHost     string
	RedisPort     string
	RedisPassword string

	// JWT
	JWTSecret string
	JWTExpiry time.Duration
}

func Load() *Config {
	// Load .env file if exists
	_ = godotenv.Load()

	jwtExpiry := 24 * time.Hour
	if exp := os.Getenv("JWT_EXPIRY_HOURS"); exp != "" {
		if hours, err := strconv.Atoi(exp); err == nil {
			jwtExpiry = time.Duration(hours) * time.Hour
		}
	}

	return &Config{
		Port:          getEnv("PORT", "8080"),
		BaseURL:       getEnv("BASE_URL", "http://localhost:8080"),
		Env:           getEnv("ENV", "development"),
		DatabaseURL:   getEnv("DATABASE_URL", ""),
		DBHost:        getEnv("DB_HOST", "localhost"),
		DBPort:        getEnv("DB_PORT", "5432"),
		DBUser:        getEnv("DB_USER", "urlshort"),
		DBPassword:    getEnv("DB_PASSWORD", "secret123"),
		DBName:        getEnv("DB_NAME", "urlshort"),
		RedisURL:      getEnv("REDIS_URL", ""),
		RedisHost:     getEnv("REDIS_HOST", "localhost"),
		RedisPort:     getEnv("REDIS_PORT", "6379"),
		RedisPassword: getEnv("REDIS_PASSWORD", ""),
		JWTSecret:     getEnv("JWT_SECRET", "dev_jwt_secret_key_for_local_development_only"),
		JWTExpiry:     jwtExpiry,
	}
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}

// GetDatabaseDSN returns the database connection string
// Priority: DATABASE_URL > individual parameters
func (c *Config) GetDatabaseDSN() string {
	if c.DatabaseURL != "" {
		return c.DatabaseURL
	}

	return fmt.Sprintf(
		"host=%s port=%s user=%s password=%s dbname=%s sslmode=disable TimeZone=UTC",
		c.DBHost,
		c.DBPort,
		c.DBUser,
		c.DBPassword,
		c.DBName,
	)
}

// GetRedisAddr returns the Redis address
// Priority: REDIS_URL > individual parameters
func (c *Config) GetRedisAddr() string {
	if c.RedisURL != "" {
		// Parse Redis URL
		u, err := url.Parse(c.RedisURL)
		if err == nil {
			host := u.Hostname()
			port := u.Port()
			if port == "" {
				// Default port based on scheme
				if u.Scheme == "rediss" {
					port = "6380"
				} else {
					port = "6379"
				}
			}
			return fmt.Sprintf("%s:%s", host, port)
		}
	}

	return fmt.Sprintf("%s:%s", c.RedisHost, c.RedisPort)
}

// GetRedisPassword returns the Redis password from URL or env
func (c *Config) GetRedisPassword() string {
	if c.RedisURL != "" {
		u, err := url.Parse(c.RedisURL)
		if err == nil && u.User != nil {
			password, _ := u.User.Password()
			if password != "" {
				return password
			}
		}
	}
	return c.RedisPassword
}

// IsRedisTLS returns true if Redis URL uses TLS (rediss://)
func (c *Config) IsRedisTLS() bool {
	if c.RedisURL != "" {
		return c.RedisURL[:8] == "rediss://"
	}
	return false
}
