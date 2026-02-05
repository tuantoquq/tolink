import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link2, Sparkles, Calendar, Settings2, Clock, Hash, X } from 'lucide-react'
import { Button, Input, Card } from '@/components/ui'
import { useCreateUrl } from '@/hooks/useUrl'
import type { ShortURL } from '@/types'

const urlSchema = z.object({
  original_url: z.string().url('Please enter a valid URL'),
  custom_alias: z.string().min(3, 'Alias must be at least 3 characters').max(50).optional().or(z.literal('')),
  expires_at: z.string().optional().or(z.literal('')),
})

type UrlFormData = z.infer<typeof urlSchema>

interface UrlShortenerFormProps {
  onSuccess?: (url: ShortURL) => void
}

function UrlShortenerForm({ onSuccess }: UrlShortenerFormProps) {
  const [showAdvanced, setShowAdvanced] = useState(false)
  const createUrl = useCreateUrl()

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<UrlFormData>({
    resolver: zodResolver(urlSchema),
    defaultValues: {
      original_url: '',
      custom_alias: '',
      expires_at: '',
    },
  })

  const customAlias = watch('custom_alias')
  const expiresAt = watch('expires_at')
  const hasAdvancedValues = customAlias || expiresAt

  const onSubmit = (data: UrlFormData) => {
    const payload = {
      original_url: data.original_url.trim(),
      custom_alias: data.custom_alias?.trim() || undefined,
      expires_at: data.expires_at || undefined,
    }

    createUrl.mutate(payload, {
      onSuccess: (response) => {
        reset()
        setShowAdvanced(false)
        onSuccess?.(response.data)
      },
    })
  }

  const clearAdvancedOptions = () => {
    reset({
      original_url: watch('original_url'),
      custom_alias: '',
      expires_at: '',
    })
  }

  return (
    <Card className="w-full overflow-hidden">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-0">
        {/* Main Input Area */}
        <div className="p-6 pb-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                {...register('original_url')}
                placeholder="Paste your long URL here..."
                error={errors.original_url?.message}
                className="text-lg h-14"
              />
            </div>
            <Button
              type="submit"
              size="lg"
              isLoading={createUrl.isPending}
              className="sm:w-auto w-full h-14 px-8"
            >
              <Link2 className="w-5 h-5 mr-2" aria-hidden="true" />
              Shorten
            </Button>
          </div>
        </div>

        {/* Advanced Options Toggle Bar */}
        <div 
          className={`
            border-t border-[hsl(var(--border))] transition-all duration-300
            ${showAdvanced ? 'bg-[hsl(var(--muted))]/50' : 'bg-transparent'}
          `}
        >
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={`
              w-full flex items-center justify-between px-6 py-4 
              text-sm font-medium transition-all duration-200
              ${showAdvanced 
                ? 'text-[hsl(var(--primary))]' 
                : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]'
              }
            `}
          >
            <div className="flex items-center gap-3">
              <div className={`
                w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200
                ${showAdvanced 
                  ? 'bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))]' 
                  : 'bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]'
                }
              `}>
                <Settings2 className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="flex flex-col items-start">
                <span className="font-semibold">Advanced Options</span>
                {!showAdvanced && hasAdvancedValues && (
                  <span className="text-xs text-[hsl(var(--primary))]">
                    Custom settings applied
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {showAdvanced && hasAdvancedValues && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    clearAdvancedOptions()
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--destructive))] bg-[hsl(var(--muted))] hover:bg-[hsl(var(--destructive))]/10 rounded-lg transition-colors"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                  Clear
                </button>
              )}
              <div className={`
                w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200
                ${showAdvanced ? 'rotate-180' : 'rotate-0'}
              `}>
                <svg 
                  className="w-5 h-5" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </button>

          {/* Advanced Options Panel */}
          <div className={`
            overflow-hidden transition-all duration-300 ease-out
            ${showAdvanced ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}
          `}>
            <div className="px-6 pb-6 pt-2 space-y-5">
              {/* Divider with label */}
              <div className="flex items-center gap-4">
                <div className="h-px flex-1 bg-[hsl(var(--border))]" />
                <span className="text-xs font-medium text-[hsl(var(--muted-foreground))] uppercase tracking-wider">
                  Customize your link
                </span>
                <div className="h-px flex-1 bg-[hsl(var(--border))]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Custom Alias */}
                <div className="space-y-2">
                  <label 
                    htmlFor="custom_alias" 
                    className="flex items-center gap-2 text-sm font-medium text-[hsl(var(--foreground))]"
                  >
                    <Hash className="w-4 h-4 text-[hsl(var(--primary))]" aria-hidden="true" />
                    Custom Alias
                    <span className="text-xs text-[hsl(var(--muted-foreground))] font-normal">(Optional)</span>
                  </label>
                  <div className="relative">
                    <input
                      {...register('custom_alias')}
                      id="custom_alias"
                      type="text"
                      placeholder="my-awesome-link"
                      className={`
                        w-full px-4 py-3 pl-11 
                        bg-[hsl(var(--background))] 
                        border rounded-xl 
                        text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))]
                        focus:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] focus-visible:border-transparent
                        transition-all duration-200
                        ${errors.custom_alias 
                          ? 'border-[hsl(var(--destructive))] focus-visible:ring-[hsl(var(--destructive))]' 
                          : 'border-[hsl(var(--border))] hover:border-[hsl(var(--muted-foreground))]'
                        }
                      `}
                    />
                    <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[hsl(var(--muted-foreground))]" aria-hidden="true" />
                  </div>
                  {errors.custom_alias ? (
                    <p className="text-sm text-[hsl(var(--destructive))]">{errors.custom_alias.message}</p>
                  ) : (
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">
                      Letters, numbers, and hyphens only (3-50 characters)
                    </p>
                  )}
                </div>

                {/* Expiration Date */}
                <div className="space-y-2">
                  <label 
                    htmlFor="expires_at" 
                    className="flex items-center gap-2 text-sm font-medium text-[hsl(var(--foreground))]"
                  >
                    <Clock className="w-4 h-4 text-[hsl(var(--accent))]" aria-hidden="true" />
                    Expiration Date
                    <span className="text-xs text-[hsl(var(--muted-foreground))] font-normal">(Optional)</span>
                  </label>
                  <div className="relative">
                    <input
                      {...register('expires_at')}
                      id="expires_at"
                      type="datetime-local"
                      className="w-full px-4 py-3 pl-11 bg-[hsl(var(--background))] border border-[hsl(var(--border))] rounded-xl text-[hsl(var(--foreground))] focus:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] focus-visible:border-transparent hover:border-[hsl(var(--muted-foreground))] transition-all duration-200"
                      min={new Date().toISOString().slice(0, 16)}
                    />
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[hsl(var(--muted-foreground))]" aria-hidden="true" />
                  </div>
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">
                    Link will automatically expire after this date
                  </p>
                </div>
              </div>

              {/* Preview Card */}
              {(customAlias || expiresAt) && (
                <div className="bg-gradient-to-r from-[hsl(var(--primary))]/5 to-[hsl(var(--accent))]/5 border border-[hsl(var(--primary))]/20 rounded-xl p-4 animate-in slide-in-from-top-2 duration-300">
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-[hsl(var(--primary))] mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-[hsl(var(--foreground))]">Your link preview</p>
                      {customAlias && (
                        <p className="text-sm text-[hsl(var(--muted-foreground))]">
                          Custom alias: <span className="font-mono text-[hsl(var(--primary))]">{customAlias}</span>
                        </p>
                      )}
                      {expiresAt && (
                        <p className="text-sm text-[hsl(var(--muted-foreground))]">
                          Expires: <span className="text-[hsl(var(--foreground))]">{new Date(expiresAt).toLocaleString()}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Error Message */}
        {createUrl.isError && (
          <div className="px-6 pb-6">
            <div className="p-4 bg-[hsl(var(--destructive))]/10 border border-[hsl(var(--destructive))]/20 rounded-xl text-[hsl(var(--destructive))] text-sm flex items-start gap-3">
              <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{(createUrl.error as Error)?.message || 'Failed to create short URL. Please try again.'}</span>
            </div>
          </div>
        )}
      </form>
    </Card>
  )
}

export { UrlShortenerForm }
