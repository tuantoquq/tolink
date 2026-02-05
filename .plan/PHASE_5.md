# Phase 5: Docker & Deployment

## Overview
Containerize the application with Docker and set up local development environment with Docker Compose.

## Deliverables
- Dockerfiles for frontend and backend
- Docker Compose configuration
- Environment configuration
- Database migration scripts
- Development workflow documentation
- Health checks and monitoring

## Tasks

### 5.1 Backend Dockerfile

Create `backend/Dockerfile`:
```dockerfile
# Build stage
FROM golang:1.22-alpine AS builder

WORKDIR /app

# Install dependencies
RUN apk add --no-cache git

# Copy go mod files
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY . .

# Build the application
RUN CGO_ENABLED=0 GOOS=linux go build -a -installsuffix cgo -o server cmd/server/main.go

# Final stage
FROM alpine:latest

RUN apk --no-cache add ca-certificates

WORKDIR /root/

# Copy the binary from builder
COPY --from=builder /app/server .

# Copy migrations
COPY --from=builder /app/migrations ./migrations

# Expose port
EXPOSE 8080

# Run the binary
CMD ["./server"]
```

### 5.2 Frontend Dockerfile

Create `frontend/Dockerfile`:
```dockerfile
# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Production stage
FROM nginx:alpine

# Copy built assets
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

Create `frontend/nginx.conf`:
```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    # API proxy
    location /api/ {
        proxy_pass http://backend:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Redirect endpoint
    location ~ ^/[a-zA-Z0-9]+$ {
        proxy_pass http://backend:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Frontend routes
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### 5.3 Docker Compose Configuration

Create root `docker-compose.yml`:
```yaml
version: '3.8'

services:
  # PostgreSQL Database
  postgres:
    image: postgres:16-alpine
    container_name: url-shorten-postgres
    environment:
      POSTGRES_USER: ${DB_USER:-urlshort}
      POSTGRES_PASSWORD: ${DB_PASSWORD:-secret123}
      POSTGRES_DB: ${DB_NAME:-urlshort}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USER:-urlshort}"]
      interval: 5s
      timeout: 5s
      retries: 5
    networks:
      - url-shorten-network

  # Redis Cache
  redis:
    image: redis:7-alpine
    container_name: url-shorten-redis
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 5
    networks:
      - url-shorten-network

  # Backend API
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: url-shorten-backend
    environment:
      PORT: 8080
      DB_HOST: postgres
      DB_PORT: 5432
      DB_USER: ${DB_USER:-urlshort}
      DB_PASSWORD: ${DB_PASSWORD:-secret123}
      DB_NAME: ${DB_NAME:-urlshort}
      REDIS_HOST: redis
      REDIS_PORT: 6379
      JWT_SECRET: ${JWT_SECRET:-your-super-secret-jwt-key-change-in-production}
      BASE_URL: ${BASE_URL:-http://localhost:8080}
    ports:
      - "8080:8080"
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    volumes:
      - ./backend:/app
    networks:
      - url-shorten-network
    healthcheck:
      test: ["CMD", "wget", "--spider", "-q", "http://localhost:8080/health"]
      interval: 10s
      timeout: 5s
      retries: 3
      start_period: 30s

  # Frontend
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: url-shorten-frontend
    environment:
      VITE_API_URL: /api/v1
    ports:
      - "3000:80"
    depends_on:
      - backend
    networks:
      - url-shorten-network

volumes:
  postgres_data:
  redis_data:

networks:
  url-shorten-network:
    driver: bridge
```

### 5.4 Environment Configuration

Create `.env.example`:
```bash
# Database
DB_USER=urlshort
DB_PASSWORD=your_secure_password_here
DB_NAME=urlshort

# JWT
JWT_SECRET=your_super_secret_jwt_key_here_at_least_32_chars

# App
BASE_URL=http://localhost:8080
```

Create `.env` (gitignored):
```bash
# Copy from .env.example and customize
```

Update `.gitignore`:
```gitignore
# Environment
.env
.env.local
.env.*.local

# Docker
.dockerignore

# Database
*.db
*.sqlite
```

### 5.5 Database Migrations

Create migration system using golang-migrate or GORM auto-migrate:

#### Option 1: GORM Auto-Migrate (Recommended for this project)
In `cmd/server/main.go`:
```go
func main() {
    // ... other initialization
    
    // Auto-migrate database
    db.AutoMigrate(&models.User{}, &models.ShortURL{}, &models.ClickStat{})
    
    // ... rest of the code
}
```

#### Option 2: golang-migrate (For production)
Create `migrations/` directory with SQL files:
```
migrations/
├── 001_create_users_table.up.sql
├── 001_create_users_table.down.sql
├── 002_create_short_urls_table.up.sql
└── 002_create_short_urls_table.down.sql
```

### 5.6 Development Workflow

#### 5.6.1 Local Development
Create `docker-compose.dev.yml`:
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: urlshort
      POSTGRES_PASSWORD: secret123
      POSTGRES_DB: urlshort
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

#### 5.6.2 Development Scripts

Create `Makefile`:
```makefile
.PHONY: dev build up down logs clean migrate

# Development with hot reload
dev:
	docker-compose -f docker-compose.dev.yml up -d
	cd backend && go run cmd/server/main.go &
	cd frontend && npm run dev

# Production build and run
build:
	docker-compose build

up:
	docker-compose up -d

down:
	docker-compose down

logs:
	docker-compose logs -f

clean:
	docker-compose down -v
	docker system prune -f

# Database
migrate-up:
	cd backend && go run cmd/migrate/main.go up

migrate-down:
	cd backend && go run cmd/migrate/main.go down

# Testing
test-backend:
	cd backend && go test -v ./...

test-frontend:
	cd frontend && npm test
```

### 5.7 Health Checks

#### 5.7.1 Backend Health Endpoint
Create `internal/handlers/health.go`:
```go
func HealthCheck(c *gin.Context) {
    // Check database connection
    dbStatus := "ok"
    if err := db.DB().Ping(); err != nil {
        dbStatus = "error"
    }
    
    // Check Redis connection
    redisStatus := "ok"
    if err := cache.Client().Ping(ctx).Err(); err != nil {
        redisStatus = "error"
    }
    
    c.JSON(http.StatusOK, gin.H{
        "status": "healthy",
        "services": gin.H{
            "database": dbStatus,
            "cache": redisStatus,
        },
        "timestamp": time.Now().UTC(),
    })
}
```

Add route:
```go
router.GET("/health", handlers.HealthCheck)
```

### 5.8 Monitoring (Basic)

#### 5.8.1 Logging
Configure structured logging with slog:
```go
logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
slog.SetDefault(logger)
```

#### 5.8.2 Request Logging Middleware
```go
func RequestLogger() gin.HandlerFunc {
    return func(c *gin.Context) {
        start := time.Now()
        path := c.Request.URL.Path
        
        c.Next()
        
        latency := time.Since(start)
        status := c.Writer.Status()
        
        slog.Info("request",
            "method", c.Request.Method,
            "path", path,
            "status", status,
            "latency", latency,
            "ip", c.ClientIP(),
        )
    }
}
```

### 5.9 Development Commands

Create scripts for common tasks:

#### Start Development Environment:
```bash
# Start only infrastructure (DB + Redis)
docker-compose -f docker-compose.dev.yml up -d

# Start backend (in another terminal)
cd backend && go run cmd/server/main.go

# Start frontend (in another terminal)
cd frontend && npm run dev
```

#### Production Deployment:
```bash
# Build and start everything
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop everything
docker-compose down
```

#### Database Management:
```bash
# Access PostgreSQL
docker exec -it url-shorten-postgres psql -U urlshort -d urlshort

# Access Redis
docker exec -it url-shorten-redis redis-cli

# Backup database
docker exec url-shorten-postgres pg_dump -U urlshort urlshort > backup.sql
```

### 5.10 Troubleshooting Guide

Create `TROUBLESHOOTING.md`:
```markdown
## Common Issues

### Port Already in Use
If port 8080 or 3000 is already in use:
```bash
# Find and kill process using port 8080
lsof -ti:8080 | xargs kill -9
```

### Database Connection Failed
1. Check if PostgreSQL is running: `docker ps | grep postgres`
2. Verify credentials in .env
3. Check logs: `docker-compose logs postgres`

### Redis Connection Failed
1. Check if Redis is running: `docker ps | grep redis`
2. Verify Redis is accessible: `redis-cli ping`

### Frontend Can't Connect to Backend
1. Verify backend is running: `curl http://localhost:8080/health`
2. Check CORS configuration
3. Check API URL in frontend .env
```

## Success Criteria
- [ ] Dockerfiles created and optimized
- [ ] Docker Compose working for full stack
- [ ] Health checks implemented and working
- [ ] Database migrations running automatically
- [ ] Environment variables configured properly
- [ ] Development workflow documented
- [ ] Services can communicate over Docker network
- [ ] Data persistence with Docker volumes
- [ ] Application accessible at http://localhost:3000
- [ ] API accessible at http://localhost:8080
- [ ] Logs viewable with `docker-compose logs`
- [ ] Can rebuild and restart with single command

## Project Completion Summary

Once all 5 phases are complete, you'll have:
- **Phase 1**: Project foundation and architecture
- **Phase 2**: Production-ready Go backend with all features
- **Phase 3**: Modern React frontend with TypeScript
- **Phase 4**: Comprehensive testing and integration
- **Phase 5**: Fully containerized local deployment

### Quick Start (After Completion):
```bash
# Clone and enter project
cd url-shorten

# Copy environment variables
cp .env.example .env

# Start everything
docker-compose up -d

# Access application
# Frontend: http://localhost:3000
# Backend API: http://localhost:8080
```

**Ready to begin implementation!**