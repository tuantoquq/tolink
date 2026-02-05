# URL Shortener API Test Script (PowerShell)
# Run this after starting the backend server

$BASE_URL = if ($env:BASE_URL) { $env:BASE_URL } else { "http://localhost:8080" }
$API_URL = "$BASE_URL/api/v1"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "URL Shortener API Test Suite" -ForegroundColor Cyan
Write-Host "Base URL: $BASE_URL" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Test 1: Health Check
Write-Host "Test 1: Health Check" -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "$BASE_URL/health" -Method Get
    Write-Host "Response: $($health | ConvertTo-Json -Compress)"
    if ($health.status -eq "healthy") {
        Write-Host "✓ Health check passed" -ForegroundColor Green
    }
} catch {
    Write-Host "✗ Health check failed: $_" -ForegroundColor Red
}
Write-Host ""

# Test 2: Register User
Write-Host "Test 2: Register User" -ForegroundColor Yellow
$registerBody = @{
    email = "test@example.com"
    password = "password123"
} | ConvertTo-Json

try {
    $register = Invoke-RestMethod -Uri "$API_URL/auth/register" -Method Post -Body $registerBody -ContentType "application/json"
    Write-Host "Response: $($register | ConvertTo-Json -Compress)"
    if ($register.data.token) {
        Write-Host "✓ Registration passed" -ForegroundColor Green
        $token = $register.data.token
    }
} catch {
    Write-Host "✗ Registration failed (may already exist)" -ForegroundColor Red
}
Write-Host ""

# Test 3: Login
Write-Host "Test 3: Login" -ForegroundColor Yellow
$loginBody = @{
    email = "test@example.com"
    password = "password123"
} | ConvertTo-Json

try {
    $login = Invoke-RestMethod -Uri "$API_URL/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
    Write-Host "Response: $($login | ConvertTo-Json -Compress)"
    if ($login.data.token) {
        Write-Host "✓ Login passed" -ForegroundColor Green
        $token = $login.data.token
        Write-Host "Token: $($token.Substring(0, [Math]::Min(50, $token.Length)))..."
    }
} catch {
    Write-Host "✗ Login failed: $_" -ForegroundColor Red
}
Write-Host ""

# Test 4: Get Current User
Write-Host "Test 4: Get Current User" -ForegroundColor Yellow
if ($token) {
    $headers = @{ Authorization = "Bearer $token" }
    try {
        $me = Invoke-RestMethod -Uri "$API_URL/auth/me" -Method Get -Headers $headers
        Write-Host "Response: $($me | ConvertTo-Json -Compress)"
        Write-Host "✓ Get me passed" -ForegroundColor Green
    } catch {
        Write-Host "✗ Get me failed: $_" -ForegroundColor Red
    }
} else {
    Write-Host "✗ Skipped (no token)" -ForegroundColor Red
}
Write-Host ""

# Test 5: Create Short URL (Authenticated)
Write-Host "Test 5: Create Short URL (Authenticated)" -ForegroundColor Yellow
if ($token) {
    $headers = @{ Authorization = "Bearer $token" }
    $createBody = @{
        original_url = "https://example.com/very/long/url/path"
    } | ConvertTo-Json

    try {
        $create = Invoke-RestMethod -Uri "$API_URL/urls" -Method Post -Body $createBody -ContentType "application/json" -Headers $headers
        Write-Host "Response: $($create | ConvertTo-Json -Compress)"
        if ($create.data.short_code) {
            Write-Host "✓ Create URL passed" -ForegroundColor Green
            $shortCode = $create.data.short_code
            $urlId = $create.data.id
            Write-Host "Short Code: $shortCode"
            Write-Host "URL ID: $urlId"
        }
    } catch {
        Write-Host "✗ Create URL failed: $_" -ForegroundColor Red
    }
} else {
    Write-Host "✗ Skipped (no token)" -ForegroundColor Red
}
Write-Host ""

# Test 6: Create Short URL with Custom Alias
Write-Host "Test 6: Create Short URL with Custom Alias" -ForegroundColor Yellow
if ($token) {
    $headers = @{ Authorization = "Bearer $token" }
    $aliasBody = @{
        original_url = "https://github.com"
        custom_alias = "mygithub"
    } | ConvertTo-Json

    try {
        $createAlias = Invoke-RestMethod -Uri "$API_URL/urls" -Method Post -Body $aliasBody -ContentType "application/json" -Headers $headers
        Write-Host "Response: $($createAlias | ConvertTo-Json -Compress)"
        Write-Host "✓ Create URL with alias passed" -ForegroundColor Green
    } catch {
        Write-Host "✗ Create URL with alias failed: $_" -ForegroundColor Red
    }
} else {
    Write-Host "✗ Skipped (no token)" -ForegroundColor Red
}
Write-Host ""

# Test 7: Create Short URL (Guest)
Write-Host "Test 7: Create Short URL (Guest)" -ForegroundColor Yellow
$guestBody = @{
    original_url = "https://google.com"
} | ConvertTo-Json

try {
    $guestCreate = Invoke-RestMethod -Uri "$API_URL/urls" -Method Post -Body $guestBody -ContentType "application/json"
    Write-Host "Response: $($guestCreate | ConvertTo-Json -Compress)"
    if ($guestCreate.data.short_code) {
        Write-Host "✓ Guest create URL passed" -ForegroundColor Green
        $guestCode = $guestCreate.data.short_code
    }
} catch {
    Write-Host "✗ Guest create URL failed: $_" -ForegroundColor Red
}
Write-Host ""

# Test 8: List User's URLs
Write-Host "Test 8: List User's URLs" -ForegroundColor Yellow
if ($token) {
    $headers = @{ Authorization = "Bearer $token" }
    try {
        $list = Invoke-RestMethod -Uri "$API_URL/urls" -Method Get -Headers $headers
        Write-Host "Response: $($list | ConvertTo-Json -Compress)"
        Write-Host "✓ List URLs passed" -ForegroundColor Green
    } catch {
        Write-Host "✗ List URLs failed: $_" -ForegroundColor Red
    }
} else {
    Write-Host "✗ Skipped (no token)" -ForegroundColor Red
}
Write-Host ""

# Test 9: Test Redirect
Write-Host "Test 9: Test Redirect" -ForegroundColor Yellow
if ($guestCode) {
    try {
        $redirect = Invoke-WebRequest -Uri "$BASE_URL/$guestCode" -MaximumRedirection 0 -ErrorAction SilentlyContinue
        Write-Host "Status: $($redirect.StatusCode)"
    } catch {
        if ($_.Exception.Response.StatusCode -eq 302) {
            Write-Host "✓ Redirect passed (302 Found)" -ForegroundColor Green
        } else {
            Write-Host "✗ Redirect failed" -ForegroundColor Red
        }
    }
} else {
    Write-Host "✗ Skipped (no guest code)" -ForegroundColor Red
}
Write-Host ""

# Test 10: Get QR Code
Write-Host "Test 10: Get QR Code" -ForegroundColor Yellow
if ($urlId) {
    try {
        $qr = Invoke-WebRequest -Uri "$API_URL/urls/$urlId/qr" -Method Get
        Write-Host "Content-Type: $($qr.Headers['Content-Type'])"
        Write-Host "Content-Length: $($qr.Content.Length) bytes"
        if ($qr.Headers['Content-Type'] -like "*image/png*") {
            Write-Host "✓ QR Code generation passed" -ForegroundColor Green
        }
    } catch {
        Write-Host "✗ QR Code generation failed: $_" -ForegroundColor Red
    }
} else {
    Write-Host "✗ Skipped (no URL ID)" -ForegroundColor Red
}
Write-Host ""

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Test Suite Complete" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
