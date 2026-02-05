import { Link, Navigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link2, Mail, Lock, AlertCircle } from 'lucide-react'
import { Button, Card } from '@/components/ui'
import { useRegister } from '@/hooks/useAuth'
import { useAuthStore } from '@/stores/auth.store'

const registerSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

type RegisterFormData = z.infer<typeof registerSchema>

function Register() {
  const { isAuthenticated } = useAuthStore()
  const register_ = useRegister()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  })

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  const onSubmit = (data: RegisterFormData) => {
    register_.mutate({
      email: data.email,
      password: data.password,
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 bg-[hsl(var(--primary))] rounded-lg flex items-center justify-center">
              <Link2 className="w-6 h-6 text-[hsl(var(--primary-foreground))]" aria-hidden="true" />
            </div>
            <span className="font-bold text-2xl text-[hsl(var(--foreground))]">ToLink</span>
          </Link>
        </div>

        <Card>
          <h1 className="text-2xl font-bold text-[hsl(var(--card-foreground))] text-center mb-2">
            Create your account
          </h1>
          <p className="text-[hsl(var(--muted-foreground))] text-center mb-6">
            Start shortening URLs for free
          </p>

          {register_.isError && (
            <div className="mb-4 p-3 bg-[hsl(var(--destructive))]/10 border border-[hsl(var(--destructive))] rounded-lg flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-[hsl(var(--destructive))] flex-shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-[hsl(var(--destructive))]">
                This email is already registered. Please try a different one.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[hsl(var(--foreground))] mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[hsl(var(--muted-foreground))]" aria-hidden="true" />
                <input
                  {...register('email')}
                  id="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2 border border-[hsl(var(--border))] rounded-lg bg-[hsl(var(--background))] text-[hsl(var(--foreground))] focus:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] focus-visible:border-transparent placeholder:text-[hsl(var(--muted-foreground))]"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-sm text-[hsl(var(--destructive))]">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[hsl(var(--foreground))] mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[hsl(var(--muted-foreground))]" aria-hidden="true" />
                <input
                  {...register('password')}
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  className="w-full pl-10 pr-4 py-2 border border-[hsl(var(--border))] rounded-lg bg-[hsl(var(--background))] text-[hsl(var(--foreground))] focus:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] focus-visible:border-transparent placeholder:text-[hsl(var(--muted-foreground))]"
                />
              </div>
              {errors.password && (
                <p className="mt-1 text-sm text-[hsl(var(--destructive))]">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-[hsl(var(--foreground))] mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[hsl(var(--muted-foreground))]" aria-hidden="true" />
                <input
                  {...register('confirmPassword')}
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Confirm your password"
                  className="w-full pl-10 pr-4 py-2 border border-[hsl(var(--border))] rounded-lg bg-[hsl(var(--background))] text-[hsl(var(--foreground))] focus:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] focus-visible:border-transparent placeholder:text-[hsl(var(--muted-foreground))]"
                />
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-sm text-[hsl(var(--destructive))]">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              isLoading={register_.isPending}
            >
              Create Account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[hsl(var(--muted-foreground))]">
            Already have an account?{' '}
            <Link to="/login" className="text-[hsl(var(--primary))] hover:text-[hsl(var(--primary))]/80 font-medium">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  )
}

export default Register
