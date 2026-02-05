import { useState } from 'react'
import { ExternalLink, Trash2, QrCode, Clock, MousePointer } from 'lucide-react'
import { Card, Button, CopyButton } from '@/components/ui'
import { useDeleteUrl } from '@/hooks/useUrl'
import type { ShortURL } from '@/types'
import { QRCodeModal } from './QRCodeModal'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'
import { formatDistanceToNow } from 'date-fns'

interface LinkCardProps {
  url: ShortURL
  showActions?: boolean
}

function LinkCard({ url, showActions = true }: LinkCardProps) {
  const [showQR, setShowQR] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const deleteUrl = useDeleteUrl()

  const handleDelete = () => {
    setShowDeleteDialog(true)
  }

  const handleConfirmDelete = () => {
    deleteUrl.mutate(url.id, {
      onSuccess: () => {
        setShowDeleteDialog(false)
      },
      onError: () => {
        setShowDeleteDialog(false)
      }
    })
  }

  const isExpired = url.expires_at && new Date(url.expires_at) < new Date()

  return (
    <>
      <Card className={`${isExpired ? 'opacity-60' : ''}`}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          {/* URL Info */}
          <div className="flex-1 min-w-0">
            {/* Short URL */}
            <div className="flex items-center gap-2 mb-1">
              <a
                href={url.short_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[hsl(var(--primary))] hover:text-[hsl(var(--primary))]/80 font-medium truncate"
              >
                {url.short_url}
              </a>
              <CopyButton text={url.short_url} />
              <a
                href={url.short_url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
                aria-label="Open link in new tab"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>

            {/* Original URL */}
            <p className="text-[hsl(var(--muted-foreground))] text-sm truncate" title={url.original_url}>
              {url.original_url}
            </p>

            {/* Meta Info */}
            <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-[hsl(var(--muted-foreground))]">
              <span className="flex items-center gap-1">
                <MousePointer className="w-3 h-3" aria-hidden="true" />
                {url.click_count} clicks
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" aria-hidden="true" />
                {formatDistanceToNow(new Date(url.created_at), { addSuffix: true })}
              </span>
              {url.expires_at && (
                <span className={`flex items-center gap-1 ${isExpired ? 'text-[hsl(var(--destructive))]' : ''}`}>
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  {isExpired ? 'Expired' : `Expires ${formatDistanceToNow(new Date(url.expires_at), { addSuffix: true })}`}
                </span>
              )}
              {url.custom_alias && (
                <span className="px-2 py-0.5 bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))] rounded-full">
                  Custom
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          {showActions && (
            <div className="flex items-center gap-2 sm:ml-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowQR(true)}
                aria-label="Show QR code"
                title="Show QR Code"
              >
                <QrCode className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleDelete}
                isLoading={deleteUrl.isPending}
                aria-label="Delete link"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* QR Code Modal */}
      <QRCodeModal
        isOpen={showQR}
        onClose={() => setShowQR(false)}
        url={url}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={showDeleteDialog}
        url={url}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteDialog(false)}
        isLoading={deleteUrl.isPending}
      />
    </>
  )
}

export { LinkCard }
