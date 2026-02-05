import { type ReactNode } from 'react'
import { Header } from './Header'

interface LayoutProps {
  children: ReactNode
  showHeader?: boolean
}

function Layout({ children, showHeader = true }: LayoutProps) {
  return (
    <div className="min-h-screen bg-[hsl(var(--background))] flex flex-col">
      {showHeader && <Header />}
      <main className="flex-1">
        {children}
      </main>
      <footer className="bg-[hsl(var(--card))] border-t border-[hsl(var(--border))] py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-[hsl(var(--muted-foreground))] text-sm">
            &copy; {new Date().getFullYear()} ToLink. Made with by @tuannha
          </p>
        </div>
      </footer>
    </div>
  )
}

export { Layout }
