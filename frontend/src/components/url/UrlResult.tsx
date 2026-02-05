import { useState } from 'react'
import { Check, Copy, ExternalLink, QrCode, Link2, Sparkles, Clock, Hash, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { Button } from '@/components/ui'
import type { ShortURL } from '@/types'
import { formatDistanceToNow } from 'date-fns'

interface UrlResultProps {
  url: ShortURL
  onCreateAnother?: () => void
}

function UrlResult({ url, onCreateAnother }: UrlResultProps) {
  const [showQR, setShowQR] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url.short_url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const isExpired = url.expires_at && new Date(url.expires_at) < new Date()
  const hasCustomAlias = url.custom_alias && url.custom_alias.length > 0

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[hsl(var(--success))]/20 bg-gradient-to-br from-[hsl(var(--success))]/5 via-[hsl(var(--background))] to-[hsl(var(--primary))]/5 shadow-xl shadow-[hsl(var(--success))]/10">
      {/* Animated background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-[hsl(var(--success))]/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-[hsl(var(--primary))]/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      {/* Success Header */}
      <div className="relative flex items-center gap-3 px-6 py-4 bg-gradient-to-r from-[hsl(var(--success))]/10 to-transparent border-b border-[hsl(var(--success))]/10">
        <div className="relative">
          <div className="w-10 h-10 bg-gradient-to-br from-[hsl(var(--success))] to-[hsl(var(--success))]/80 rounded-xl flex items-center justify-center shadow-lg shadow-[hsl(var(--success))]/30">
            <Check className="w-5 h-5 text-white" strokeWidth={3} aria-hidden="true" />
          </div>
          {/* Success pulse animation */}
          <div className="absolute inset-0 w-10 h-10 bg-[hsl(var(--success))] rounded-xl animate-ping opacity-20" />
        </div>
        <div>
          <h3 className="font-bold text-[hsl(var(--foreground))] text-lg">Success!</h3>
          <p className="text-sm text-[hsl(var(--muted-foreground))]">Your link is ready to share</p>
        </div>
        {onCreateAnother && (
          <button
            onClick={onCreateAnother}
            className="ml-auto p-2 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))] rounded-lg transition-colors"
            aria-label="Close and create another"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="relative p-6">
        {/* Main Short URL Display */}
        <div className="mb-6">
          <label className="text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider mb-2 block">
            Your Short Link
          </label>
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0 bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-xl px-4 py-3.5 flex items-center gap-3 shadow-inner">
              <div className="w-10 h-10 bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--accent))] rounded-lg flex items-center justify-center flex-shrink-0">
                <Link2 className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <a
                  href={url.short_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-lg font-bold text-[hsl(var(--foreground))] hover:text-[hsl(var(--primary))] truncate transition-colors"
                >
                  {url.short_url}
                </a>
                <p className="text-xs text-[hsl(var(--muted-foreground))] truncate">
                  {url.short_code}
                </p>
              </div>
            </div>
            
            {/* Copy Button */}
            <Button
              onClick={handleCopy}
              variant={copied ? 'secondary' : 'primary'}
              size="lg"
              className="flex-shrink-0 h-[58px] px-5"
            >
              {copied ? (
                <>
                  <Check className="w-5 h-5 mr-2" aria-hidden="true" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-5 h-5 mr-2" aria-hidden="true" />
                  Copy
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Original URL */}
        <div className="mb-5">
          <label className="text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider mb-2 block">
            Original URL
          </label>
          <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))] bg-[hsl(var(--muted))]/50 rounded-lg px-3 py-2.5">
            <Link2 className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span className="truncate">{url.original_url}</span>
          </div>
        </div>

        {/* Stats & Info */}
        <div className="flex flex-wrap items-center gap-4 mb-5">
          <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
            <Sparkles className="w-4 h-4 text-[hsl(var(--primary))]" aria-hidden="true" />
            <span>Created {formatDistanceToNow(new Date(url.created_at), { addSuffix: true })}</span>
          </div>
          {hasCustomAlias && (
            <div className="flex items-center gap-2 text-sm text-[hsl(var(--primary))]">
              <Hash className="w-4 h-4" aria-hidden="true" />
              <span className="font-medium">Custom alias</span>
            </div>
          )}
          {url.expires_at && (
            <div className={`flex items-center gap-2 text-sm ${isExpired ? 'text-[hsl(var(--destructive))]' : 'text-[hsl(var(--muted-foreground))]'}`}>
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>{isExpired ? 'Expired' : `Expires ${formatDistanceToNow(new Date(url.expires_at), { addSuffix: true })}`}</span>
            </div>
          )}
        </div>

        {/* QR Code Section */}
        <div className="border-t border-[hsl(var(--border))] pt-5">
          <button
            onClick={() => setShowQR(!showQR)}
            className="w-full flex items-center justify-between text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-[hsl(var(--accent))]/20 to-[hsl(var(--primary))]/20 rounded-lg flex items-center justify-center group-hover:from-[hsl(var(--accent))]/30 group-hover:to-[hsl(var(--primary))]/30 transition-all">
                <QrCode className="w-5 h-5 text-[hsl(var(--accent))]" aria-hidden="true" />
              </div>
              <div>
                <p className="font-semibold text-[hsl(var(--foreground))]">QR Code</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Scan to open on mobile</p>
              </div>
            </div>
            <div className={`transform transition-transform duration-300 ${showQR ? 'rotate-180' : ''}`}>
              <svg className="w-5 h-5 text-[hsl(var(--muted-foreground))]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </button>
          
          {/* QR Code Display */}
          <div className={`overflow-hidden transition-all duration-300 ease-out ${showQR ? 'max-h-96 opacity-100 mt-4' : 'max-h-0 opacity-0'}`}>
            <div className="flex flex-col items-center gap-4 bg-[hsl(var(--card))] rounded-xl p-6 border border-[hsl(var(--border))]">
              <div className="p-4 bg-white rounded-xl shadow-inner">
                <QRCodeSVG
                  value={url.short_url}
                  size={180}
                  level="M"
                  includeMargin
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const svg = document.querySelector('#qr-result-svg')
                  if (svg) {
                    const canvas = document.createElement('canvas')
                    const ctx = canvas.getContext('2d')
                    if (ctx) {
                      const img = new Image()
                      const svgData = new XMLSerializer().serializeToString(svg)
                      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
                      const svgUrl = URL.createObjectURL(svgBlob)
                      
                      img.onload = () => {
                        canvas.width = 400
                        canvas.height = 400
                        ctx.fillStyle = 'white'
                        ctx.fillRect(0, 0, 400, 400)
                        ctx.drawImage(img, 0, 0, 400, 400)
                        
                        const link = document.createElement('a')
                        link.download = `qr-${url.short_code}.png`
                        link.href = canvas.toDataURL('image/png')
                        link.click()
                        
                        URL.revokeObjectURL(svgUrl)
                      }
                      
                      img.src = svgUrl
                    }
                  }
                }}
              >
                Download QR Code
              </Button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 mt-6 pt-5 border-t border-[hsl(var(--border))]">
          <a
            href={url.short_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1"
          >
            <Button className="w-full" variant="primary">
              <ExternalLink className="w-4 h-4 mr-2" aria-hidden="true" />
              Open Link
            </Button>
          </a>
          {onCreateAnother && (
            <Button 
              onClick={onCreateAnother} 
              variant="outline" 
              className="flex-1"
            >
              <Link2 className="w-4 h-4 mr-2" aria-hidden="true" />
              Create Another
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export { UrlResult }
