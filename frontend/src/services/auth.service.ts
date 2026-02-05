import api from './api'
import type { LoginRequest, RegisterRequest, AuthResponse, User } from '@/types'

interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

export const authService = {
  login: (data: LoginRequest): Promise<AuthResponse> => 
    api.post('/auth/login', data),

  register: (data: RegisterRequest): Promise<AuthResponse> => 
    api.post('/auth/register', data),

  getMe: (): Promise<ApiResponse<User>> => 
    api.get('/auth/me'),

  logout: (): Promise<void> => 
    api.post('/auth/logout'),
}
