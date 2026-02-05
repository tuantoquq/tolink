# Phase 2: Backend Development (Go + Gin)

## Overview
Implement the complete backend API with URL shortening, authentication, QR generation, and Redis caching.

## Deliverables
- Fully functional Go backend with Gin framework
- Database connection and models
- All API endpoints implemented
- JWT authentication system
- URL shortening with collision handling
- QR code generation
- Redis caching integration
- Background expiration cleanup

## Tasks

### 2.1 Project Initialization

#### 2.1.1 Initialize Go Module
```bash
cd backend
go mod init url-shorten
go get -u github.com/gin-gonic/gin
go get -u gorm.io/gorm
go get -u gorm.io/driver/postgres
go get -u github.com/redis/go-redis/v9
go get -u github.com/golang-jwt/jwt/v5
go get -u golang.org/x/crypto/bcrypt
go get -u github.com/skip2/go-qrcode
go get -u github.com/joho/godotenv
go get -u github.com/go-playground/validator/v10
```

#### 2.1.2 Configuration Setup
Create `internal/config/config.go`:
```go
type Config struct {
    Port        string
    DBHost      string
    DBPort      string
    DBUser      string
    DBPassword  string
    DBName      string
    RedisHost   string
    RedisPort   string
    JWTSecret   string
    JWTExpiry   time.Duration
    BaseURL     string
}
```

### 2.2 Database Layer

#### 2.2.1 Database Connection
Create `internal/database/db.go`:
- Initialize PostgreSQL connection with GORM
- Connection pooling configuration
- Auto-migration for models
- Health check endpoint

#### 2.2.2 Models
Create `internal/models/`:

**user.go:**
```go
type User struct {
    ID           uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
    Email        string    `gorm:"uniqueIndex;not null"`
    PasswordHash string    `gorm:"not null"`
    CreatedAt    time.Time
    UpdatedAt    time.Time
    URLs         []ShortURL
}
```

**short_url.go:**
```go
type ShortURL struct {
    ID          uint      `gorm:"primary_key"`
    ShortCode   string    `gorm:"uniqueIndex;not null;size:10"`
    OriginalURL string    `gorm:"not null"`
    UserID      *uuid.UUID `gorm:"type:uuid;index"`
    CustomAlias *string   `gorm:"uniqueIndex;size:50"`
    ExpiresAt   *time.Time `gorm:"index"`
    ClickCount  uint64    `gorm:"default:0"`
    QRCodeData  string    `gorm:"type:text"`
    CreatedAt   time.Time
    UpdatedAt   time.Time
}
```

### 2.3 Authentication System

#### 2.3.1 Password Hashing
Create `internal/services/auth_service.go`:
- Password hashing with bcrypt (cost: 12)
- Password validation
- Secure comparison

#### 2.3.2 JWT Implementation
Create `internal/utils/jwt.go`:
```go
func GenerateToken(userID uuid.UUID) (string, error)
func ValidateToken(tokenString string) (*Claims, error)
```

Token claims:
- user_id
- exp (expiration)
- iat (issued at)

#### 2.3.3 Auth Middleware
Create `internal/middleware/auth.go`:
- JWT extraction from Authorization header
- Token validation
- User context injection
- Guest access support (optional)

### 2.4 URL Shortening Service

#### 2.4.1 Short Code Generation
Create `internal/services/url_service.go`:
```go
const base62Chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"

func GenerateShortCode(length int) string
func GenerateUniqueShortCode(db *gorm.DB) (string, error)
```

Algorithm:
1. Generate random number using crypto/rand
2. Convert to base62
3. Check for collisions (profanity filter optional)
4. Retry with different code if collision

#### 2.4.2 URL Validation
- URL format validation (regex)
- HTTP/HTTPS protocol check
- Malicious URL check (optional)
- Maximum length validation (2048 chars)

### 2.5 API Handlers

#### 2.5.1 Authentication Handlers
Create `internal/handlers/auth.go`:

**POST /auth/register:**
```go
type RegisterRequest struct {
    Email    string `json:"email" validate:"required,email"`
    Password string `json:"password" validate:"required,min=8"`
}
```
- Validate input
- Check email uniqueness
- Hash password
- Create user
- Return success message

**POST /auth/login:**
```go
type LoginRequest struct {
    Email    string `json:"email" validate:"required,email"`
    Password string `json:"password" validate:"required"`
}
```
- Validate credentials
- Generate JWT
- Return token + user info

#### 2.5.2 URL Handlers
Create `internal/handlers/url.go`:

**POST /urls:**
```go
type CreateURLRequest struct {
    OriginalURL string     `json:"original_url" validate:"required,url"`
    CustomAlias *string    `json:"custom_alias,omitempty" validate:"omitempty,min=3,max=50,alphanum"`
    ExpiresAt   *time.Time `json:"expires_at,omitempty"`
}

type CreateURLResponse struct {
    ID          uint      `json:"id"`
    ShortCode   string    `json:"short_code"`
    ShortURL    string    `json:"short_url"`
    OriginalURL string    `json:"original_url"`
    ExpiresAt   *time.Time `json:"expires_at,omitempty"`
    QRCodeURL   string    `json:"qr_code_url"`
    CreatedAt   time.Time `json:"created_at"`
}
```

Logic:
- Validate input URL
- Check if custom alias is available (if provided)
- Generate short code (or use custom alias)
- Generate QR code
- Save to database
- Cache in Redis
- Return response with full short URL

**GET /urls:**
- Get authenticated user's URLs
- Support pagination (limit/offset)
- Include click counts
- Cache results in Redis

**GET /urls/:id:**
- Get specific URL details
- Owner verification (if authenticated)
- Return full details including stats

**DELETE /urls/:id:**
- Owner verification
- Soft delete (mark as deleted)
- Remove from cache
- Return success

**GET /:shortCode:**
- Lookup short code in cache first
- If not cached, query database
- Check if expired
- Increment click count (async)
- Redirect to original URL (302)
- Handle 404 for non-existent codes

#### 2.5.3 QR Code Handler
Create `internal/handlers/qr.go`:

**GET /urls/:id/qr:**
- Generate QR code for existing URL
- Return as PNG image
- Content-Type: image/png

### 2.6 Redis Integration

#### 2.6.1 Redis Client Setup
Create `internal/cache/redis.go`:
```go
type RedisCache struct {
    client *redis.Client
}

func NewRedisCache(addr string) *RedisCache
func (c *RedisCache) GetURL(shortCode string) (string, error)
func (c *RedisCache) SetURL(shortCode string, originalURL string, ttl time.Duration) error
func (c *RedisCache) DeleteURL(shortCode string) error
```

#### 2.6.2 Caching Strategy
- Cache URL lookups (TTL: 1 hour)
- Cache user's URL list (TTL: 5 minutes)
- Cache invalidation on update/delete

### 2.7 Background Jobs

#### 2.7.1 Expiration Cleanup
Create `internal/jobs/cleanup.go`:
- Run every hour
- Delete expired URLs
- Clean up orphaned QR codes
- Log cleanup statistics

#### 2.7.2 Click Count Update
Create `internal/jobs/stats.go`:
- Async click count updates
- Batch processing for efficiency
- Prevent blocking on redirects

### 2.8 Middleware

#### 2.8.1 Rate Limiting
Create `internal/middleware/rate_limit.go`:
- IP-based rate limiting
- Redis-backed counters
- Different limits for authenticated vs guest users
- 429 response when limit exceeded

#### 2.8.2 CORS
Enable CORS for frontend:
- Allow origins: http://localhost:5173 (dev), http://localhost:3000 (prod)
- Allow credentials
- Allow headers: Authorization, Content-Type

#### 2.8.3 Error Handling
Create `internal/middleware/error.go`:
- Centralized error handling
- Consistent error response format
- Request ID tracking
- Logging

### 2.9 Main Application

Create `cmd/server/main.go`:
```go
func main() {
    // Load config
    config := loadConfig()
    
    // Initialize database
    db := initDatabase(config)
    
    // Initialize Redis
    cache := initRedis(config)
    
    // Initialize services
    authService := services.NewAuthService(db)
    urlService := services.NewURLService(db, cache)
    
    // Setup Gin router
    router := gin.Default()
    
    // Middleware
    router.Use(middleware.CORS())
    router.Use(middleware.ErrorHandler())
    
    // Routes
    setupRoutes(router, authService, urlService)
    
    // Start server
    router.Run(":" + config.Port)
}
```

## API Response Format

### Success Response:
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful"
}
```

### Error Response:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": { ... }
  }
}
```

## Success Criteria
- [ ] All endpoints working with proper request/response
- [ ] JWT authentication functional
- [ ] URL shortening with collision handling
- [ ] QR code generation working
- [ ] Redis caching operational
- [ ] Rate limiting implemented
- [ ] Database migrations working
- [ ] Background cleanup job running
- [ ] Comprehensive error handling
- [ ] API tested with curl/Postman

## Next Phase
→ Phase 3: Frontend Development