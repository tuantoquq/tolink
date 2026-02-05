# Phase 1: Project Setup & Architecture

## Overview
Initial project structure, architecture decisions, and foundation setup for the URL shortening application.

## Deliverables
- Monorepo directory structure
- Database schema design
- API endpoint specification
- Technology choices and justifications
- Development environment setup guide

## Tasks

### 1.1 Project Structure Setup
```
url-shorten/
├── .plan/                    # Planning documents (current)
├── backend/
│   ├── cmd/
│   │   └── server/
│   ├── internal/
│   │   ├── config/
│   │   ├── handlers/
│   │   ├── models/
│   │   ├── repository/
│   │   ├── services/
│   │   └── middleware/
│   ├── pkg/
│   │   ├── utils/
│   │   └── qr/
│   ├── migrations/
│   ├── docker-compose.yml
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── stores/
│   │   └── types/
│   ├── public/
│   └── Dockerfile
└── docker-compose.yml
```

### 1.2 Database Schema Design (PostgreSQL)

#### Tables:

**users**
- id (UUID, PK)
- email (VARCHAR, UNIQUE, NOT NULL)
- password_hash (VARCHAR, NOT NULL)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

**short_urls**
- id (BIGSERIAL, PK)
- short_code (VARCHAR(10), UNIQUE, NOT NULL, INDEX)
- original_url (TEXT, NOT NULL)
- user_id (UUID, FK -> users.id, NULLABLE)
- custom_alias (VARCHAR(50), UNIQUE, NULLABLE)
- expires_at (TIMESTAMP, NULLABLE, INDEX)
- click_count (BIGINT, DEFAULT 0)
- qr_code_url (TEXT, NULLABLE)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

**click_stats** (optional for analytics)
- id (BIGSERIAL, PK)
- short_url_id (BIGINT, FK -> short_urls.id)
- ip_address (INET)
- user_agent (TEXT)
- referer (TEXT)
- clicked_at (TIMESTAMP)

#### Indexes:
- short_urls.short_code (B-tree for fast lookup)
- short_urls.custom_alias (B-tree for custom lookups)
- short_urls.expires_at (B-tree for cleanup queries)
- short_urls.user_id (for user's links)

### 1.3 API Endpoint Design

**Base URL**: `/api/v1`

#### Authentication Endpoints:
- `POST /auth/register` - User registration
- `POST /auth/login` - User login (returns JWT)
- `POST /auth/logout` - User logout
- `GET /auth/me` - Get current user info

#### URL Shortening Endpoints:
- `POST /urls` - Create short URL (authenticated or guest)
- `GET /urls` - List user's URLs (authenticated)
- `GET /urls/:id` - Get specific URL details
- `DELETE /urls/:id` - Delete URL (authenticated, owner only)
- `GET /urls/:id/stats` - Get URL statistics

#### Redirect Endpoint:
- `GET /:shortCode` - Redirect to original URL

#### QR Code Endpoint:
- `GET /urls/:id/qr` - Get QR code for URL

### 1.4 Technology Stack Details

#### Backend (Go + Gin):
- **Router**: Gin framework
- **ORM**: GORM v2
- **Authentication**: JWT (github.com/golang-jwt/jwt/v5)
- **Password Hashing**: bcrypt
- **Database Driver**: pgx (github.com/jackc/pgx/v5)
- **Redis Client**: go-redis (github.com/redis/go-redis/v9)
- **QR Code**: go-qrcode (github.com/skip2/go-qrcode)
- **Validation**: go-playground/validator/v10
- **Environment**: godotenv

#### Frontend (React + Vite + TypeScript):
- **Build Tool**: Vite 5.x
- **UI Framework**: React 18.x
- **Language**: TypeScript
- **HTTP Client**: Axios
- **State Management**: React Query (TanStack Query) + Zustand
- **Routing**: React Router v6
- **Forms**: React Hook Form + Zod
- **UI Components**: Shadcn/ui or Headless UI
- **Styling**: Tailwind CSS
- **Icons**: Lucide React

#### Infrastructure:
- **Database**: PostgreSQL 16
- **Cache**: Redis 7
- **Containerization**: Docker + Docker Compose
- **Reverse Proxy**: Nginx (optional for production)

### 1.5 URL Shortening Algorithm

#### Short Code Generation:
- Use base62 encoding (a-z, A-Z, 0-9)
- Target length: 6-8 characters for ~3.5 trillion combinations
- Collision handling: Retry with different random seed
- Custom aliases: Allow user-defined codes (1-50 chars, validated)

#### Algorithm Flow:
1. Generate random number (nanosecond timestamp + counter)
2. Encode to base62
3. Check for collision in database
4. If collision, increment counter and retry (max 5 attempts)
5. Store with expiration (default: 30 days, customizable)

### 1.6 Redis Caching Strategy

#### Cache Keys:
- `url:{shortCode}` → Original URL (TTL: 1 hour)
- `url:custom:{alias}` → Original URL (TTL: 1 hour)
- `user:{userId}:urls` → User's URL list (TTL: 5 minutes)
- `stats:{shortCode}` → Click statistics (TTL: 15 minutes)

#### Cache Invalidation:
- On URL update/delete
- On expiration
- Background cleanup job

### 1.7 QR Code Generation

#### Implementation:
- Library: skip2/go-qrcode
- Format: PNG or SVG
- Size: 256x256 pixels (configurable)
- Error Correction: Medium (15%)
- Storage: Base64 encoded in database or file system (configurable)

## Success Criteria
- [ ] Project structure created
- [ ] Database schema documented with SQL scripts
- [ ] API specification documented
- [ ] Technology stack finalized
- [ ] Development environment can be started with docker-compose

## Next Phase
→ Phase 2: Backend Development