# Phase 4: Integration & Testing

## Overview
Integrate frontend and backend, perform comprehensive testing, and ensure smooth operation across all features.

## Deliverables
- End-to-end integration working
- Comprehensive test suite
- API testing documentation
- Security verification
- Performance benchmarks
- Bug fixes and refinements

## Tasks

### 4.1 Integration Testing

#### 4.1.1 API Integration
Test all API endpoints with the frontend:

**Authentication Flow:**
- [ ] Registration with valid data
- [ ] Registration with duplicate email
- [ ] Login with valid credentials
- [ ] Login with invalid credentials
- [ ] Token expiration handling
- [ ] Protected route access control
- [ ] Logout functionality

**URL Operations:**
- [ ] Create short URL (authenticated)
- [ ] Create short URL (guest - if supported)
- [ ] Create with custom alias
- [ ] Create with expiration date
- [ ] Duplicate custom alias handling
- [ ] List user's URLs
- [ ] Delete URL
- [ ] Redirect to original URL
- [ ] Redirect with expired URL
- [ ] QR code generation

#### 4.1.2 Error Handling
Verify error scenarios:
- [ ] 400 - Bad Request (validation errors)
- [ ] 401 - Unauthorized (missing/invalid token)
- [ ] 403 - Forbidden (accessing other's URLs)
- [ ] 404 - Not Found (invalid short code)
- [ ] 429 - Too Many Requests (rate limiting)
- [ ] 500 - Server Error

### 4.2 Backend Testing

#### 4.2.1 Unit Tests (Go)
Create comprehensive unit tests for:

**Services:**
```go
// internal/services/url_service_test.go
func TestGenerateShortCode(t *testing.T)
func TestGenerateUniqueShortCode(t *testing.T)
func TestValidateURL(t *testing.T)
func TestCreateShortURL(t *testing.T)
func TestGetOriginalURL(t *testing.T)
```

**Handlers:**
```go
// internal/handlers/auth_test.go
func TestRegisterHandler(t *testing.T)
func TestLoginHandler(t *testing.T)

// internal/handlers/url_test.go
func TestCreateURLHandler(t *testing.T)
func TestListURLsHandler(t *testing.T)
func TestRedirectHandler(t *testing.T)
```

**Middleware:**
```go
// internal/middleware/auth_test.go
func TestAuthMiddleware(t *testing.T)

// internal/middleware/rate_limit_test.go
func TestRateLimitMiddleware(t *testing.T)
```

#### 4.2.2 Integration Tests (Go)
Test full request/response cycles:
```go
// tests/integration_test.go
func TestCreateAndRetrieveURL(t *testing.T)
func TestURLExpiration(t *testing.T)
func TestCustomAlias(t *testing.T)
func TestClickCountIncrement(t *testing.T)
```

#### 4.2.3 Load Testing
Use tools like Apache Bench or k6:
```bash
# Test redirect endpoint
ab -n 10000 -c 100 http://localhost:8080/abc123

# Test API endpoints
k6 run load-test.js
```

### 4.3 Frontend Testing

#### 4.3.1 Component Tests (React Testing Library)
```typescript
// src/components/url/UrlShortenerForm.test.tsx
test('submits form with valid URL', async () => {
  render(<UrlShortenerForm />);
  // Test implementation
});

test('shows error for invalid URL', async () => {
  render(<UrlShortenerForm />);
  // Test implementation
});
```

#### 4.3.2 E2E Tests (Playwright)
```typescript
// e2e/auth.spec.ts
test('user can register and login', async ({ page }) => {
  await page.goto('/register');
  await page.fill('[name="email"]', 'test@example.com');
  await page.fill('[name="password"]', 'password123');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL('/dashboard');
});
```

#### 4.3.3 Manual Testing Checklist

**Responsive Design:**
- [ ] Mobile (320px - 768px)
- [ ] Tablet (768px - 1024px)
- [ ] Desktop (1024px+)

**Browser Compatibility:**
- [ ] Chrome/Edge (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)

**User Flows:**
- [ ] Guest creates short URL
- [ ] Guest URL appears in dashboard after registration
- [ ] User creates multiple URLs
- [ ] User deletes URL
- [ ] QR code download works
- [ ] Copy to clipboard works

### 4.4 Security Testing

#### 4.4.1 Backend Security
- [ ] SQL Injection prevention (test with malicious input)
- [ ] XSS prevention (test with script tags in URLs)
- [ ] CSRF protection (if using cookies)
- [ ] JWT token security (verify signature, expiration)
- [ ] Password strength validation
- [ ] Rate limiting effectiveness
- [ ] Input validation and sanitization

#### 4.4.2 Frontend Security
- [ ] No sensitive data in localStorage (except token)
- [ ] HTTPS enforcement (production)
- [ ] Content Security Policy headers
- [ ] Secure cookie flags (production)

#### 4.4.3 Penetration Testing
Common vulnerabilities to check:
- [ ] Authentication bypass
- [ ] Authorization flaws (accessing others' URLs)
- [ ] Sensitive data exposure
- [ ] Security misconfiguration
- [ ] Insecure deserialization
- [ ] Using components with known vulnerabilities

### 4.5 Performance Optimization

#### 4.5.1 Backend Optimization
- [ ] Database query optimization (add missing indexes)
- [ ] Redis cache hit rate monitoring
- [ ] Connection pooling efficiency
- [ ] Goroutine leak prevention
- [ ] Memory profiling with pprof

#### 4.5.2 Frontend Optimization
- [ ] Bundle size analysis
- [ ] Code splitting for routes
- [ ] Lazy loading for heavy components
- [ ] Image optimization
- [ ] Debouncing for form inputs
- [ ] Memoization with React.memo

#### 4.5.3 Performance Benchmarks
Target metrics:
- API response time: < 200ms (p95)
- Redirect latency: < 50ms (p95)
- Frontend bundle size: < 200KB (gzipped)
- Time to First Byte: < 100ms
- First Contentful Paint: < 1.5s

### 4.6 Bug Tracking & Fixes

#### 4.6.1 Issue Tracking
Document all bugs found:
```markdown
## Bug #1
**Severity:** High
**Description:** Rate limiting not working for redirect endpoint
**Steps to Reproduce:**
1. Make 1000 requests to /:shortCode
2. All requests succeed
**Expected:** Should return 429 after limit
**Status:** Open
```

#### 4.6.2 Regression Testing
After each fix:
- [ ] Verify fix works
- [ ] Test related functionality
- [ ] Run full test suite
- [ ] Document fix in changelog

### 4.7 Documentation

#### 4.7.1 API Documentation
Create comprehensive API docs:
```markdown
## POST /api/v1/urls
Create a new short URL.

### Request
```json
{
  "original_url": "https://example.com",
  "custom_alias": "my-link",
  "expires_at": "2024-12-31T23:59:59Z"
}
```

### Response
```json
{
  "success": true,
  "data": {
    "id": 1,
    "short_code": "my-link",
    "short_url": "http://localhost:8080/my-link",
    "original_url": "https://example.com",
    "expires_at": "2024-12-31T23:59:59Z",
    "qr_code_url": "http://localhost:8080/api/v1/urls/1/qr"
  }
}
```
```

#### 4.7.2 Test Documentation
Document testing procedures:
- How to run unit tests
- How to run integration tests
- How to run load tests
- Test environment setup

## Success Criteria
- [ ] All unit tests passing (> 80% coverage)
- [ ] Integration tests passing
- [ ] E2E tests passing for critical paths
- [ ] Security vulnerabilities addressed
- [ ] Performance benchmarks met
- [ ] All P0/P1 bugs fixed
- [ ] API documentation complete
- [ ] Frontend and backend fully integrated
- [ ] Manual testing completed on all target devices/browsers

## Next Phase
→ Phase 5: Docker & Deployment