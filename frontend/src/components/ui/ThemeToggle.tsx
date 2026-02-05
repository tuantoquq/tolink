import { useEffect } from 'react'
import { Sun, Moon } from 'lucide-react'
import { Button } from '@/components/ui'
import { useThemeStore, initializeTheme } from '@/stores/theme.store'

function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useThemeStore()
  
  useEffect(() => {
    initializeTheme()
  }, [])
  
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggleTheme}
      aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      title={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {resolvedTheme === 'dark' ? (
        <Sun className="w-5 h-5" aria-hidden="true" />
      ) : (
        <Moon className="w-5 h-5" aria-hidden="true" />
      )}
    </Button>
  )
}

export { ThemeToggle }
