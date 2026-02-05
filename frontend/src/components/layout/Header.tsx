import { Link, useNavigate } from 'react-router-dom'
import { Link2, LogOut, User, LayoutDashboard } from 'lucide-react'
import { useAuthStore } from '@/stores/auth.store'
import { Button } from '@/components/ui'
import { ThemeToggle } from '@/components/ui/ThemeToggle'

function Header() {
  const navigate = useNavigate()
  const { isAuthenticated, user, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-50 bg-[hsl(var(--card))]/80 backdrop-blur-xl border-b border-[hsl(var(--border))]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--accent))] rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
              <Link2 className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <span className="font-bold text-xl text-[hsl(var(--card-foreground))] tracking-tight">ToLink</span>
          </Link>

          {/* Navigation */}
          <nav className="flex items-center gap-2">
            <ThemeToggle />
            
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2 px-3 py-2 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--card-foreground))] hover:bg-[hsl(var(--muted))] rounded-lg transition-all duration-200"
                >
                  <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline font-medium">Dashboard</span>
                </Link>
                <div className="hidden md:flex items-center gap-2 px-3 py-2 text-[hsl(var(--muted-foreground))]">
                  <User className="w-4 h-4" aria-hidden="true" />
                  <span className="text-sm font-medium max-w-[150px] truncate">{user?.email}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="flex items-center gap-2"
                  aria-label="Logout"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Logout</span>
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  )
}

export { Header }
