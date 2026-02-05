import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Plus, Link2, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { Layout } from '@/components/layout'
import { Button, Card, SkeletonCard } from '@/components/ui'
import { UrlShortenerForm, LinkCard, UrlResult } from '@/components/url'
import { useListUrls } from '@/hooks/useUrl'
import { useAuthStore } from '@/stores/auth.store'
import type { ShortURL } from '@/types'

function Dashboard() {
  const { isAuthenticated } = useAuthStore()
  const [page, setPage] = useState(1)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [createdUrl, setCreatedUrl] = useState<ShortURL | null>(null)
  const limit = 10

  const { data, isLoading, isError, refetch, isFetching } = useListUrls(page, limit)

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  const handleSuccess = (url: ShortURL) => {
    setCreatedUrl(url)
    setShowCreateForm(false)
  }

  const handleCreateAnother = () => {
    setCreatedUrl(null)
    setShowCreateForm(true)
  }

  const handleRefresh = () => {
    refetch()
  }

  const urls = data?.urls || []
  const total = data?.total || 0
  const totalPages = Math.ceil(total / limit)

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-[hsl(var(--foreground))] tracking-tight">Dashboard</h1>
            <p className="text-[hsl(var(--muted-foreground))] mt-1">
              Manage your shortened URLs
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              isLoading={isFetching}
              className="flex items-center gap-2"
              aria-label="Refresh URL list"
              title="Refresh list"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              onClick={() => {
                setShowCreateForm(!showCreateForm)
                setCreatedUrl(null)
              }}
            >
              <Plus className="w-5 h-5 mr-2" aria-hidden="true" />
              New Link
            </Button>
          </div>
        </div>

        {/* Create Form */}
        {showCreateForm && !createdUrl && (
          <div className="mb-8">
            <UrlShortenerForm onSuccess={handleSuccess} />
          </div>
        )}

        {/* Created URL Result */}
        {createdUrl && (
          <div className="mb-8">
            <UrlResult url={createdUrl} onCreateAnother={handleCreateAnother} />
          </div>
        )}

        {/* URLs List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="space-y-4">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : isError ? (
            <Card className="text-center py-12">
              <div className="w-16 h-16 bg-[hsl(var(--destructive))]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Link2 className="w-8 h-8 text-[hsl(var(--destructive))]" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-semibold text-[hsl(var(--card-foreground))] mb-2">Failed to load URLs</h3>
              <p className="text-[hsl(var(--muted-foreground))] mb-4">
                Please try again or refresh the page.
              </p>
              <Button onClick={handleRefresh}>
                <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
                Retry
              </Button>
            </Card>
          ) : urls.length === 0 ? (
            <Card className="text-center py-16">
              <div className="w-20 h-20 bg-gradient-to-br from-[hsl(var(--primary))]/20 to-[hsl(var(--accent))]/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Link2 className="w-10 h-10 text-[hsl(var(--primary))]" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold text-[hsl(var(--card-foreground))] mb-3">No links yet</h3>
              <p className="text-[hsl(var(--muted-foreground))] mb-6 max-w-sm mx-auto">
                Create your first short link to get started with tracking and analytics.
              </p>
              <Button onClick={() => setShowCreateForm(true)}>
                <Plus className="w-5 h-5 mr-2" aria-hidden="true" />
                Create Your First Link
              </Button>
            </Card>
          ) : (
            <>
              <div className="space-y-4">
                {urls.map((url: ShortURL) => (
                  <LinkCard key={url.id} url={url} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-8 pt-6 border-t border-[hsl(var(--border))]">
                  <p className="text-sm text-[hsl(var(--muted-foreground))]">
                    Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} links
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(page - 1)}
                      disabled={page === 1}
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </Button>
                    <span className="text-sm text-[hsl(var(--muted-foreground))] px-3">
                      Page {page} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(page + 1)}
                      disabled={page === totalPages}
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  )
}

export default Dashboard
