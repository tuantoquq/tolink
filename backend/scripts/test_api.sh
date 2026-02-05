#!/bin/bash

# URL Shortener API Test Script
# Run this after starting the backend server

BASE_URL="${BASE_URL:-http://localhost:8080}"
API_URL="$BASE_URL/api/v1"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "=========================================="
echo "URL Shortener API Test Suite"
echo "Base URL: $BASE_URL"
echo "=========================================="
echo ""

# Test 1: Health Check
echo -e "${YELLOW}Test 1: Health Check${NC}"
HEALTH=$(curl -s "$BASE_URL/health")
echo "Response: $HEALTH"
if echo "$HEALTH" | grep -q '"status":"healthy"'; then
    echo -e "${GREEN}✓ Health check passed${NC}"
else
    echo -e "${RED}✗ Health check failed${NC}"
fi
echo ""

# Test 2: Register User
echo -e "${YELLOW}Test 2: Register User${NC}"
REGISTER=$(curl -s -X POST "$API_URL/auth/register" \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","password":"password123"}')
echo "Response: $REGISTER"
if echo "$REGISTER" | grep -q '"token"'; then
    echo -e "${GREEN}✓ Registration passed${NC}"
    TOKEN=$(echo "$REGISTER" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
else
    echo -e "${RED}✗ Registration failed (may already exist)${NC}"
fi
echo ""

# Test 3: Login
echo -e "${YELLOW}Test 3: Login${NC}"
LOGIN=$(curl -s -X POST "$API_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","password":"password123"}')
echo "Response: $LOGIN"
if echo "$LOGIN" | grep -q '"token"'; then
    echo -e "${GREEN}✓ Login passed${NC}"
    TOKEN=$(echo "$LOGIN" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
    echo "Token: ${TOKEN:0:50}..."
else
    echo -e "${RED}✗ Login failed${NC}"
fi
echo ""

# Test 4: Get Current User
echo -e "${YELLOW}Test 4: Get Current User${NC}"
if [ -n "$TOKEN" ]; then
    ME=$(curl -s "$API_URL/auth/me" \
        -H "Authorization: Bearer $TOKEN")
    echo "Response: $ME"
    if echo "$ME" | grep -q '"email"'; then
        echo -e "${GREEN}✓ Get me passed${NC}"
    else
        echo -e "${RED}✗ Get me failed${NC}"
    fi
else
    echo -e "${RED}✗ Skipped (no token)${NC}"
fi
echo ""

# Test 5: Create Short URL (Authenticated)
echo -e "${YELLOW}Test 5: Create Short URL (Authenticated)${NC}"
if [ -n "$TOKEN" ]; then
    CREATE=$(curl -s -X POST "$API_URL/urls" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $TOKEN" \
        -d '{"original_url":"https://example.com/very/long/url/path"}')
    echo "Response: $CREATE"
    if echo "$CREATE" | grep -q '"short_code"'; then
        echo -e "${GREEN}✓ Create URL passed${NC}"
        SHORT_CODE=$(echo "$CREATE" | grep -o '"short_code":"[^"]*"' | cut -d'"' -f4)
        URL_ID=$(echo "$CREATE" | grep -o '"id":[0-9]*' | cut -d':' -f2)
        echo "Short Code: $SHORT_CODE"
        echo "URL ID: $URL_ID"
    else
        echo -e "${RED}✗ Create URL failed${NC}"
    fi
else
    echo -e "${RED}✗ Skipped (no token)${NC}"
fi
echo ""

# Test 6: Create Short URL with Custom Alias
echo -e "${YELLOW}Test 6: Create Short URL with Custom Alias${NC}"
if [ -n "$TOKEN" ]; then
    CREATE_ALIAS=$(curl -s -X POST "$API_URL/urls" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $TOKEN" \
        -d '{"original_url":"https://github.com","custom_alias":"mygithub"}')
    echo "Response: $CREATE_ALIAS"
    if echo "$CREATE_ALIAS" | grep -q '"short_code":"mygithub"'; then
        echo -e "${GREEN}✓ Create URL with alias passed${NC}"
    else
        echo -e "${RED}✗ Create URL with alias failed${NC}"
    fi
else
    echo -e "${RED}✗ Skipped (no token)${NC}"
fi
echo ""

# Test 7: Create Short URL (Guest)
echo -e "${YELLOW}Test 7: Create Short URL (Guest)${NC}"
GUEST_CREATE=$(curl -s -X POST "$API_URL/urls" \
    -H "Content-Type: application/json" \
    -d '{"original_url":"https://google.com"}')
echo "Response: $GUEST_CREATE"
if echo "$GUEST_CREATE" | grep -q '"short_code"'; then
    echo -e "${GREEN}✓ Guest create URL passed${NC}"
    GUEST_CODE=$(echo "$GUEST_CREATE" | grep -o '"short_code":"[^"]*"' | cut -d'"' -f4)
else
    echo -e "${RED}✗ Guest create URL failed${NC}"
fi
echo ""

# Test 8: List User's URLs
echo -e "${YELLOW}Test 8: List User's URLs${NC}"
if [ -n "$TOKEN" ]; then
    LIST=$(curl -s "$API_URL/urls" \
        -H "Authorization: Bearer $TOKEN")
    echo "Response: $LIST"
    if echo "$LIST" | grep -q '"urls"'; then
        echo -e "${GREEN}✓ List URLs passed${NC}"
    else
        echo -e "${RED}✗ List URLs failed${NC}"
    fi
else
    echo -e "${RED}✗ Skipped (no token)${NC}"
fi
echo ""

# Test 9: Test Redirect
echo -e "${YELLOW}Test 9: Test Redirect${NC}"
if [ -n "$GUEST_CODE" ]; then
    REDIRECT=$(curl -s -I "$BASE_URL/$GUEST_CODE" 2>/dev/null | head -1)
    echo "Response: $REDIRECT"
    if echo "$REDIRECT" | grep -q "302"; then
        echo -e "${GREEN}✓ Redirect passed${NC}"
    else
        echo -e "${RED}✗ Redirect failed${NC}"
    fi
else
    echo -e "${RED}✗ Skipped (no guest code)${NC}"
fi
echo ""

# Test 10: Get QR Code
echo -e "${YELLOW}Test 10: Get QR Code${NC}"
if [ -n "$URL_ID" ]; then
    QR_RESPONSE=$(curl -s -I "$API_URL/urls/$URL_ID/qr" | head -5)
    echo "Response Headers:"
    echo "$QR_RESPONSE"
    if echo "$QR_RESPONSE" | grep -q "image/png"; then
        echo -e "${GREEN}✓ QR Code generation passed${NC}"
    else
        echo -e "${RED}✗ QR Code generation failed${NC}"
    fi
else
    echo -e "${RED}✗ Skipped (no URL ID)${NC}"
fi
echo ""

echo "=========================================="
echo "Test Suite Complete"
echo "=========================================="
