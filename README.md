# ToLink - Modern URL Shortener

A modern, fast, and feature-rich URL shortening service built with React, Go, and PostgreSQL. ToLink provides an intuitive interface for creating short links with custom aliases, QR codes, and click analytics.

![ToLink Screenshot](./screenshots/home.png)

## Features

- **Fast URL Shortening**: Create short links in milliseconds
- **Custom Aliases**: Create memorable, branded short links
- **QR Code Generation**: Generate QR codes for easy mobile sharing
- **Click Analytics**: Track clicks and monitor link performance
- **Expiration Dates**: Set expiration dates for temporary links
- **User Authentication**: Secure JWT-based authentication
- **Dark Mode Support**: Beautiful dark and light themes
- **Responsive Design**: Works perfectly on desktop and mobile
- **Real-time Updates**: Dashboard updates without page refresh

## Tech Stack

### Frontend
- **React 18** - Modern UI library with hooks
- **TypeScript** - Type-safe JavaScript
- **Vite** - Lightning fast build tool
- **Tailwind CSS** - Utility-first CSS framework
- **TanStack Query** - Powerful data synchronization
- **Zustand** - State management
- **React Hook Form** - Form validation
- **Zod** - Schema validation
- **date-fns** - Date formatting
- **qrcode.react** - QR code generation

### Backend
- **Go 1.22** - High-performance programming language
- **Gin Framework** - Fast HTTP web framework
- **GORM** - ORM for database operations
- **PostgreSQL** - Primary database
- **Redis** - Caching layer
- **JWT** - Authentication tokens
- **bcrypt** - Password hashing

### Infrastructure
- **Docker** - Containerization
- **Docker Compose** - Multi-container orchestration
- **Nginx** - Reverse proxy (production)

## Project Structure

```
url-shorten/
├── .plan/                    # Planning documents
│   ├── PHASE_1.md
│   ├── PHASE_2.md
│   ├── PHASE_3.md
│   ├── PHASE_4.md
│   └── PHASE_5.md
├── backend/
│   ├── cmd/
│   │   └── server/
│   │       └── main.go
│   ├── internal/
│   │   ├── cache/           # Redis caching
│   │   ├── config/          # Configuration
│   │   ├── database/        # Database connection
│   │   ├── handlers/        # HTTP handlers
│   │   ├── jobs/            # Background jobs
│   │   ├── middleware/      # Auth, rate limiting
│   │   ├── models/          # Database models
│   │   └── services/        # Business logic
│   ├── migrations/          # Database migrations
│   ├── Dockerfile
│   └── go.mod
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── hooks/           # Custom hooks
│   │   ├── pages/           # Page components
│   │   ├── services/        # API services
│   │   ├── stores/          # State stores
│   │   └── types/           # TypeScript types
│   ├── public/
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml       # Production compose
├── docker-compose.dev.yml   # Development compose
├── Makefile                 # Build automation
└── README.md
```

## Getting Started

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) & Docker Compose
- [Go 1.22+](https://go.dev/doc/install) (for local development)
- [Node.js 20+](https://nodejs.org/) (for local development)
- Make (optional, for Makefile commands)

### Quick Start with Docker

1. Clone the repository:
```bash
git clone <repository-url>
cd url-shorten
```

2. Create environment files:
```bash
cp .env.example .env
```

3. Start the application:
```bash
docker-compose up -d
```

4. Access the application:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8080

### Local Development

#### Start Infrastructure

```bash
# Start PostgreSQL and Redis
docker-compose -f docker-compose.dev.yml up -d
```

#### Backend

```bash
cd backend

# Install dependencies
go mod download

# Run the server
go run cmd/server/main.go
```

The backend will be available at http://localhost:8080

#### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will be available at http://localhost:5173

### Makefile Commands

```bash
# Development mode (starts infrastructure + backend + frontend)
make dev

# Start only infrastructure (DB + Redis)
make dev-infra

# Run backend
make backend

# Run frontend
make frontend

# Production build
make build

# Run tests
make test-backend
make test-frontend

# Clean up
docker-compose down -v
make clean
```

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login user |
| POST | `/api/v1/auth/logout` | Logout user |
| GET | `/api/v1/auth/me` | Get current user |

### URL Shortening

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/urls` | Create short URL |
| GET | `/api/v1/urls` | List user's URLs |
| GET | `/api/v1/urls/:id` | Get URL details |
| DELETE | `/api/v1/urls/:id` | Delete URL |
| GET | `/api/v1/urls/:id/qr` | Get QR code |
| GET | `/:shortCode` | Redirect to original URL |

### Request/Response Examples

#### Create Short URL

**Request:**
```bash
curl -X POST http://localhost:8080/api/v1/urls \
  -H "Content-Type: application/json" \
  -d '{
    "original_url": "https://example.com/very/long/url",
    "custom_alias": "my-link",
    "expires_at": "2024-12-31T23:59:59Z"
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "short_code": "my-link",
    "short_url": "http://localhost:8080/my-link",
    "original_url": "https://example.com/very/long/url",
    "custom_alias": "my-link",
    "expires_at": "2024-12-31T23:59:59Z",
    "click_count": 0,
    "created_at": "2024-01-01T00:00:00Z"
  },
  "message": "Short URL created successfully"
}
```

## Environment Variables

### Backend (.env)

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=urlshort
DB_PASSWORD=secret123
DB_NAME=urlshort

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your-super-secret-jwt-key

# Application
PORT=8080
BASE_URL=http://localhost:8080
ENV=development
```

### Frontend (.env)

```env
VITE_API_URL=http://localhost:8080/api/v1
```

## Database Schema

### Users Table
- `id` (UUID, PK)
- `email` (VARCHAR, UNIQUE)
- `password_hash` (VARCHAR)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

### Short URLs Table
- `id` (BIGSERIAL, PK)
- `short_code` (VARCHAR, UNIQUE)
- `original_url` (TEXT)
- `user_id` (UUID, FK)
- `custom_alias` (VARCHAR, UNIQUE, NULLABLE)
- `expires_at` (TIMESTAMP, NULLABLE)
- `click_count` (BIGINT)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

### Click Stats Table
- `id` (BIGSERIAL, PK)
- `short_url_id` (BIGINT, FK)
- `ip_address` (INET)
- `user_agent` (TEXT)
- `referer` (TEXT)
- `clicked_at` (TIMESTAMP)

## Features in Detail

### URL Shortening Algorithm

The service uses a base62 encoding algorithm to generate short codes:
- Character set: a-z, A-Z, 0-9
- Default length: 6 characters
- Collision-resistant with retry mechanism
- Optional custom aliases (3-50 characters)

### Caching Strategy

Redis is used for caching with the following strategy:
- URL lookups cached for 1 hour
- User's URL list cached for 5 minutes
- Automatic cache invalidation on updates

### Background Jobs

- **Cleanup Job**: Runs hourly to delete expired URLs
- **Click Tracking**: Async click count updates

## Testing

### Backend Tests

```bash
cd backend
go test -v ./...
```

### Frontend Tests

```bash
cd frontend
npm test
```

### API Testing

Use the provided test scripts:

```bash
# Bash
cd backend/scripts
./test_api.sh

# PowerShell
cd backend/scripts
.\test_api.ps1
```

## Deployment

### Production Build

```bash
# Build all services
docker-compose build

# Start in production mode
docker-compose up -d
```

### Environment Configuration

1. Update `.env` with production values
2. Set strong JWT secret
3. Configure PostgreSQL with strong password
4. Set up SSL certificates
5. Configure Nginx reverse proxy

## Screenshots

### Home Page
![Home Page](./screenshots/home.png)

### Dashboard
![Dashboard](./screenshots/dashboard.png)

### Create URL with Advanced Options
![Create URL](./screenshots/create-url.png)

### URL Result Card
![URL Result](./screenshots/url-result.png)

### Delete Confirmation
![Delete Dialog](./screenshots/delete-dialog.png)

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style

- **Frontend**: ESLint + Prettier
- **Backend**: gofmt
- **Commits**: Follow conventional commits

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- Design inspired by modern SaaS applications
- Icons by [Lucide](https://lucide.dev/)
- Built with ❤️ by @tuannha

## Support

If you encounter any issues or have questions, please [open an issue](https://github.com/yourusername/url-shorten/issues).

---

**Made with ❤️ by @tuannha**
