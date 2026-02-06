import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { authService } from '@/services/auth.service'
import { useAuthStore } from '@/stores/auth.store'

export function useLogin() {
  const navigate = useNavigate()
  const { login } = useAuthStore()

  return useMutation({
    mutationFn: authService.login,
    onSuccess: (response) => {
      const { token, user } = response.data
      login(user, token)
      navigate('/dashboard')
    },
    onError: (error: any) => {
      // Error is already handled by the component via login.isError
      console.error('Login failed:', error.message || 'Invalid credentials')
    },
  })
}

export function useRegister() {
  const navigate = useNavigate()
  const { login } = useAuthStore()

  return useMutation({
    mutationFn: authService.register,
    onSuccess: (response) => {
      const { token, user } = response.data
      login(user, token)
      navigate('/dashboard')
    },
    onError: (error: any) => {
      console.error('Registration failed:', error.message || 'Registration error')
    },
  })
}

export function useLogout() {
  const navigate = useNavigate()
  const { logout } = useAuthStore()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: authService.logout,
    onSettled: () => {
      logout()
      queryClient.clear()
      navigate('/')
    },
  })
}
