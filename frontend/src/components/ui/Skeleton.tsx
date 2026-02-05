import { cn } from '@/lib/utils'

interface SkeletonProps {
  className?: string
  width?: string | number
  height?: string | number
  circle?: boolean
}

function Skeleton({ className, width, height, circle }: SkeletonProps) {
  return (
    <div
      className={cn(
        'skeleton bg-[hsl(var(--muted))]',
        circle && 'rounded-full',
        !circle && 'rounded-md',
        className
      )}
      style={{
        width: width,
        height: height,
      }}
    />
  )
}

function SkeletonCard() {
  return (
    <div className="bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-xl p-6 space-y-4">
      <div className="flex items-center gap-4">
        <Skeleton width={48} height={48} circle />
        <div className="space-y-2 flex-1">
          <Skeleton width="60%" height={20} />
          <Skeleton width="40%" height={16} />
        </div>
      </div>
      <Skeleton width="100%" height={16} />
      <Skeleton width="80%" height={16} />
    </div>
  )
}

function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          width={i === lines - 1 ? '75%' : '100%'}
          height={16}
        />
      ))}
    </div>
  )
}

export { Skeleton, SkeletonCard, SkeletonText }
