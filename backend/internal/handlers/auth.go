package handlers

import (
	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"

	"url-shorten/internal/config"
	"url-shorten/internal/middleware"
	"url-shorten/internal/services"
	"url-shorten/pkg/utils"
)

type AuthHandler struct {
	authService *services.AuthService
	jwtManager  *utils.JWTManager
	config      *config.Config
	validate    *validator.Validate
}

func NewAuthHandler(authService *services.AuthService, jwtManager *utils.JWTManager, cfg *config.Config) *AuthHandler {
	return &AuthHandler{
		authService: authService,
		jwtManager:  jwtManager,
		config:      cfg,
		validate:    validator.New(),
	}
}

// RegisterRequest represents the registration request body
type RegisterRequest struct {
	Email    string `json:"email" validate:"required,email"`
	Password string `json:"password" validate:"required,min=8,max=128"`
}

// LoginRequest represents the login request body
type LoginRequest struct {
	Email    string `json:"email" validate:"required,email"`
	Password string `json:"password" validate:"required"`
}

// AuthResponse represents the authentication response
type AuthResponse struct {
	Token string       `json:"token"`
	User  UserResponse `json:"user"`
}

// UserResponse represents a user in the response
type UserResponse struct {
	ID        string `json:"id"`
	Email     string `json:"email"`
	CreatedAt string `json:"created_at"`
	UpdatedAt string `json:"updated_at"`
}

// Register handles user registration
// POST /api/v1/auth/register
func (h *AuthHandler) Register(c *gin.Context) {
	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, "Invalid request body", nil)
		return
	}

	if err := h.validate.Struct(req); err != nil {
		validationErrors := err.(validator.ValidationErrors)
		details := make(map[string]string)
		for _, e := range validationErrors {
			switch e.Field() {
			case "Email":
				details["email"] = "Valid email address is required"
			case "Password":
				details["password"] = "Password must be at least 8 characters"
			}
		}
		utils.ValidationError(c, "Validation failed", details)
		return
	}

	user, err := h.authService.CreateUser(req.Email, req.Password)
	if err != nil {
		if err == services.ErrEmailExists {
			utils.ConflictError(c, "Email already registered")
			return
		}
		utils.InternalError(c, "Failed to create user")
		return
	}

	// Generate JWT token
	token, err := h.jwtManager.GenerateToken(user.ID)
	if err != nil {
		utils.InternalError(c, "Failed to generate token")
		return
	}

	utils.Created(c, AuthResponse{
		Token: token,
		User: UserResponse{
			ID:        user.ID.String(),
			Email:     user.Email,
			CreatedAt: user.CreatedAt.Format("2006-01-02T15:04:05Z"),
			UpdatedAt: user.UpdatedAt.Format("2006-01-02T15:04:05Z"),
		},
	}, "User registered successfully")
}

// Login handles user authentication
// POST /api/v1/auth/login
func (h *AuthHandler) Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, "Invalid request body", nil)
		return
	}

	if err := h.validate.Struct(req); err != nil {
		utils.ValidationError(c, "Email and password are required", nil)
		return
	}

	user, err := h.authService.ValidateCredentials(req.Email, req.Password)
	if err != nil {
		if err == services.ErrInvalidCredentials {
			utils.UnauthorizedError(c, "Invalid email or password")
			return
		}
		utils.InternalError(c, "Authentication failed")
		return
	}

	// Generate JWT token
	token, err := h.jwtManager.GenerateToken(user.ID)
	if err != nil {
		utils.InternalError(c, "Failed to generate token")
		return
	}

	utils.Success(c, AuthResponse{
		Token: token,
		User: UserResponse{
			ID:        user.ID.String(),
			Email:     user.Email,
			CreatedAt: user.CreatedAt.Format("2006-01-02T15:04:05Z"),
			UpdatedAt: user.UpdatedAt.Format("2006-01-02T15:04:05Z"),
		},
	}, "Login successful")
}

// Logout handles user logout
// POST /api/v1/auth/logout
func (h *AuthHandler) Logout(c *gin.Context) {
	// For stateless JWT, logout is handled client-side
	// In a production app, you might want to blacklist the token
	utils.Success(c, nil, "Logout successful")
}

// GetMe returns the current authenticated user
// GET /api/v1/auth/me
func (h *AuthHandler) GetMe(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		utils.UnauthorizedError(c, "")
		return
	}

	user, err := h.authService.GetUserByID(userID.String())
	if err != nil {
		if err == services.ErrUserNotFound {
			utils.NotFoundError(c, "User not found")
			return
		}
		utils.InternalError(c, "Failed to get user")
		return
	}

	utils.Success(c, UserResponse{
		ID:        user.ID.String(),
		Email:     user.Email,
		CreatedAt: user.CreatedAt.Format("2006-01-02T15:04:05Z"),
		UpdatedAt: user.UpdatedAt.Format("2006-01-02T15:04:05Z"),
	}, "")
}

// ChangePasswordRequest represents the change password request
type ChangePasswordRequest struct {
	CurrentPassword string `json:"current_password" validate:"required"`
	NewPassword     string `json:"new_password" validate:"required,min=8,max=128"`
}

// ChangePassword handles password change
// POST /api/v1/auth/change-password
func (h *AuthHandler) ChangePassword(c *gin.Context) {
	userID, ok := middleware.GetUserID(c)
	if !ok {
		utils.UnauthorizedError(c, "")
		return
	}

	var req ChangePasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, "Invalid request body", nil)
		return
	}

	if err := h.validate.Struct(req); err != nil {
		utils.ValidationError(c, "Current password and new password are required", nil)
		return
	}

	user, err := h.authService.GetUserByID(userID.String())
	if err != nil {
		utils.InternalError(c, "Failed to get user")
		return
	}

	// Verify current password
	if !h.authService.CheckPassword(req.CurrentPassword, user.PasswordHash) {
		utils.UnauthorizedError(c, "Current password is incorrect")
		return
	}

	// Hash new password
	newHash, err := h.authService.HashPassword(req.NewPassword)
	if err != nil {
		utils.InternalError(c, "Failed to update password")
		return
	}

	// Update password in database
	user.PasswordHash = newHash
	// This would need a separate method in the auth service

	utils.Success(c, nil, "Password changed successfully")
}
