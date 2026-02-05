import { useEffect } from 'react'
import { AlertTriangle, X, Trash2, Link2, MousePointer } from 'lucide-react'
import { Button } from '@/components/ui'
import type { ShortURL } from '@/types'

interface DeleteConfirmDialogProps {
  isOpen: boolean
  url: ShortURL | null
  onConfirm: () => void
  onCancel: () => void
  isLoading?: boolean
}

function DeleteConfirmDialog({ isOpen, url, onConfirm, onCancel, isLoading }: DeleteConfirmDialogProps) {
  // Handle escape key to close
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onCancel()
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, onCancel])

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen || !url) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop with blur */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
        onClick={onCancel}
      />

      {/* Modal */}
      <div className="relative w-full max-w-md transform transition-all duration-300 scale-100">
        {/* Decorative gradient border */}
        <div className="absolute -inset-0.5 bg-gradient-to-r from-[hsl(var(--destructive))] to-[hsl(var(--destructive))]/50 rounded-2xl opacity-75 blur-sm" />
        
        <div className="relative bg-[hsl(var(--card))] rounded-xl border border-[hsl(var(--destructive))]/20 shadow-2xl overflow-hidden">
          {/* Warning Header */}
          <div className="relative bg-gradient-to-r from-[hsl(var(--destructive))]/10 to-[hsl(var(--destructive))]/5 px-6 py-5 border-b border-[hsl(var(--destructive))]/10">
            {/* Close button */}
            <button
              onClick={onCancel}
              className="absolute top-4 right-4 p-1.5 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))] rounded-lg transition-colors"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-[hsl(var(--destructive))] to-[hsl(var(--destructive))]/80 rounded-xl flex items-center justify-center shadow-lg shadow-[hsl(var(--destructive))]/30">
                  <AlertTriangle className="w-7 h-7 text-white" strokeWidth={2.5} aria-hidden="true" />
                </div>
                {/* Pulse animation */}
                <div className="absolute inset-0 w-14 h-14 bg-[hsl(var(--destructive))] rounded-xl animate-ping opacity-20" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[hsl(var(--foreground))]">Delete Link?</h2>
                <p className="text-sm text-[hsl(var(--muted-foreground))] mt-0.5">This action cannot be undone</p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="px-6 py-5 space-y-4">
            {/* URL Preview Card */}
            <div className="bg-[hsl(var(--muted))]/50 rounded-xl p-4 border border-[hsl(var(--border))]">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--accent))] rounded-lg flex items-center justify-center flex-shrink-0">
                  <Link2 className="w-5 h-5 text-white" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[hsl(var(--foreground))] truncate">
                    {url.short_url}
                  </p>
                  <p className="text-sm text-[hsl(var(--muted-foreground))] truncate mt-0.5">
                    {url.original_url}
                  </p>
                  {url.click_count > 0 && (
                    <div className="flex items-center gap-1.5 mt-2 text-xs text-[hsl(var(--warning))]">
                      <MousePointer className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>This link has {url.click_count} clicks</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Warning Message */}
            <div className="flex gap-3 p-3 bg-[hsl(var(--destructive))]/5 border border-[hsl(var(--destructive))]/10 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-[hsl(var(--destructive))] flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm text-[hsl(var(--foreground))]">
                <p className="font-medium mb-1">Warning</p>
                <p className="text-[hsl(var(--muted-foreground))]">
                  Deleting this link will permanently remove it and all associated analytics data. Anyone using this short link will no longer be able to access it.
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="px-6 py-5 bg-[hsl(var(--muted))]/30 border-t border-[hsl(var(--border))] flex flex-col-reverse sm:flex-row gap-3">
            <Button
              variant="outline"
              onClick={onCancel}
              className="w-full sm:flex-1"
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={onConfirm}
              isLoading={isLoading}
              className="w-full sm:flex-1"
            >
              <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
              Delete Permanently
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export { DeleteConfirmDialog }
