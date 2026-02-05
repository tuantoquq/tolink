export interface User {
  id: string
  email: string
  createdAt: string
  updatedAt: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
}

export interface AuthResponse {
  success: boolean
  data: {
    token: string
    user: User
  }
  message?: string
}
