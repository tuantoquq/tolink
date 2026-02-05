import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Link2, Zap, Shield, QrCode, BarChart3, Clock, ArrowRight, Sparkles } from 'lucide-react'
import { Layout } from '@/components/layout'
import { UrlShortenerForm, UrlResult } from '@/components/url'
import { useAuthStore } from '@/stores/auth.store'
import type { ShortURL } from '@/types'

function Home() {
  const [createdUrl, setCreatedUrl] = useState<ShortURL | null>(null)
  const { isAuthenticated } = useAuthStore()

  const handleSuccess = (url: ShortURL) => {
    setCreatedUrl(url)
  }

  const handleCreateAnother = () => {
    setCreatedUrl(null)
  }

  const features = [
    {
      icon: Zap,
      title: 'Lightning Fast',
      description: 'Shorten your URLs in milliseconds with our optimized global infrastructure.',
    },
    {
      icon: Shield,
      title: 'Secure & Private',
      description: 'Enterprise-grade security with HTTPS encryption and privacy-focused analytics.',
    },
    {
      icon: QrCode,
      title: 'QR Codes',
      description: 'Generate beautiful QR codes instantly for easy mobile sharing and print materials.',
    },
    {
      icon: BarChart3,
      title: 'Click Analytics',
      description: 'Track clicks, geographic data, and referral sources in real-time.',
    },
    {
      icon: Clock,
      title: 'Expiring Links',
      description: 'Set expiration dates for temporary campaigns and time-sensitive content.',
    },
    {
      icon: Link2,
      title: 'Custom Aliases',
      description: 'Create memorable, branded short links that reflect your identity.',
    },
  ]

  return (
    <Layout>
      {/* Hero Section - Minimal Single Column */}
      <section className="relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(var(--primary))] via-[hsl(var(--primary))]/90 to-[hsl(var(--accent))]" />
        
        {/* Decorative elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-white/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-[hsl(var(--accent))]/20 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
          <div className="text-center">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 mb-8">
              <Sparkles className="w-4 h-4 text-white" aria-hidden="true" />
              <span className="text-sm font-medium text-white/90">Free forever for personal use</span>
            </div>

            {/* Main headline */}
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white mb-6 tracking-tight">
              Shorten Your Links,
              <br />
              <span className="text-white/80">Expand Your Reach</span>
            </h1>
            
            {/* Description */}
            <p className="text-xl sm:text-2xl text-white/80 mb-12 max-w-2xl mx-auto leading-relaxed">
              Create short, memorable links in seconds. Track clicks, generate QR codes, 
              and manage all your links in one beautiful place.
            </p>

            {/* URL Shortener Form */}
            <div className="max-w-2xl mx-auto mb-8">
              {createdUrl ? (
                <UrlResult url={createdUrl} onCreateAnother={handleCreateAnother} />
              ) : (
                <UrlShortenerForm onSuccess={handleSuccess} />
              )}
            </div>

            {/* Trust indicators */}
            <div className="flex flex-wrap items-center justify-center gap-6 text-white/70 text-sm">
              <span className="flex items-center gap-2">
                <Zap className="w-4 h-4" aria-hidden="true" />
                Instant shortening
              </span>
              <span className="flex items-center gap-2">
                <Shield className="w-4 h-4" aria-hidden="true" />
                100% secure
              </span>
              <span className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4" aria-hidden="true" />
                Real-time analytics
              </span>
            </div>

            {/* CTA for non-authenticated users */}
            {!isAuthenticated && (
              <p className="mt-8 text-white/70">
                <Link 
                  to="/register" 
                  className="inline-flex items-center gap-1 text-white font-semibold hover:underline underline-offset-4"
                >
                  Create a free account
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>{' '}
                to manage your links and access advanced features.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Features Section - Minimal Cards */}
      <section className="py-24 bg-[hsl(var(--muted))]/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold text-[hsl(var(--foreground))] mb-4 tracking-tight">
              Everything You Need
            </h2>
            <p className="text-xl text-[hsl(var(--muted-foreground))] max-w-2xl mx-auto">
              Powerful features to help you manage and track your shortened URLs with ease.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="group bg-[hsl(var(--card))] p-8 rounded-2xl border border-[hsl(var(--border))] hover:shadow-xl hover:shadow-[hsl(var(--foreground))]/5 hover:-translate-y-1 transition-all duration-300"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="w-14 h-14 bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--accent))] rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                  <feature.icon className="w-7 h-7 text-white" aria-hidden="true" />
                </div>
                <h3 className="text-xl font-bold text-[hsl(var(--card-foreground))] mb-3">
                  {feature.title}
                </h3>
                <p className="text-[hsl(var(--muted-foreground))] leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      {!isAuthenticated && (
        <section className="py-24 bg-[hsl(var(--background))]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-4xl sm:text-5xl font-bold text-[hsl(var(--foreground))] mb-6 tracking-tight">
              Ready to Get Started?
            </h2>
            <p className="text-xl text-[hsl(var(--muted-foreground))] mb-10 max-w-xl mx-auto">
              Join thousands of users who trust ToLink for their link management needs.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] font-semibold rounded-xl hover:bg-[hsl(var(--primary))]/90 hover:shadow-lg hover:shadow-[hsl(var(--primary))]/25 hover:-translate-y-0.5 transition-all duration-200"
              >
                Get Started Free
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-8 py-4 bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))] font-semibold rounded-xl hover:bg-[hsl(var(--muted))]/80 transition-all duration-200"
              >
                Sign In
              </Link>
            </div>
          </div>
        </section>
      )}
    </Layout>
  )
}

export default Home
