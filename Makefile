.PHONY: dev dev-infra backend frontend build up down logs clean test

# Development with hot reload
dev: dev-infra
	@echo "Starting development servers..."
	@echo "Backend: http://localhost:8080"
	@echo "Frontend: http://localhost:5173"

# Start only infrastructure (DB + Redis)
dev-infra:
	docker-compose -f docker-compose.dev.yml up -d
	@echo "Infrastructure started (PostgreSQL + Redis)"

# Run backend
backend:
	cd backend && go run cmd/server/main.go

# Run frontend
frontend:
	cd frontend && npm run dev

# Install frontend dependencies
frontend-install:
	cd frontend && npm install

# Production build and run
build:
	docker-compose build

up:
	docker-compose up -d

down:
	docker-compose down

logs:
	docker-compose logs -f

# Clean up everything
clean:
	docker-compose down -v
	docker-compose -f docker-compose.dev.yml down -v
	docker system prune -f

# Testing
test-backend:
	cd backend && go test -v ./...

test-frontend:
	cd frontend && npm test

# Database operations
db-shell:
	docker exec -it url-shorten-postgres psql -U urlshort -d urlshort

redis-shell:
	docker exec -it url-shorten-redis redis-cli

# Backup database
db-backup:
	docker exec url-shorten-postgres pg_dump -U urlshort urlshort > backup.sql
