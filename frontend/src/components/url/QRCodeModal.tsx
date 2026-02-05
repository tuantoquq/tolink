import { QRCodeSVG } from 'qrcode.react'
import { X, Download } from 'lucide-react'
import { Button, Card } from '@/components/ui'
import type { ShortURL } from '@/types'

interface QRCodeModalProps {
  isOpen: boolean
  onClose: () => void
  url: ShortURL
}

function QRCodeModal({ isOpen, onClose, url }: QRCodeModalProps) {
  if (!isOpen) return null

  const handleDownload = () => {
    const svg = document.getElementById('qr-code-svg')
    if (!svg) return

    // Create a canvas and draw the SVG
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const img = new Image()
    const svgData = new XMLSerializer().serializeToString(svg)
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
    const svgUrl = URL.createObjectURL(svgBlob)

    img.onload = () => {
      canvas.width = 256
      canvas.height = 256
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, 256, 256)
      ctx.drawImage(img, 0, 0, 256, 256)

      const link = document.createElement('a')
      link.download = `qr-${url.short_code}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()

      URL.revokeObjectURL(svgUrl)
    }

    img.src = svgUrl
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <Card className="relative z-10 w-full max-w-sm mx-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-[hsl(var(--card-foreground))]">QR Code</h3>
          <button
            onClick={onClose}
            className="p-1 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] rounded-full hover:bg-[hsl(var(--muted))]"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* QR Code */}
        <div className="flex flex-col items-center gap-4">
          <div className="p-4 bg-white rounded-lg border border-[hsl(var(--border))]">
            <QRCodeSVG
              id="qr-code-svg"
              value={url.short_url}
              size={200}
              level="M"
              includeMargin
            />
          </div>

          <p className="text-sm text-[hsl(var(--muted-foreground))] text-center break-all">
            {url.short_url}
          </p>

          <Button onClick={handleDownload} className="w-full">
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
            Download PNG
          </Button>
        </div>
      </Card>
    </div>
  )
}

export { QRCodeModal }
