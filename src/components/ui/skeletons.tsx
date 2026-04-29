import { cn } from "@/lib/utils";

/**
 * Reusable skeleton primitives used across all dashboard pages.
 * Page chrome (sidebar, header, navbar) NEVER renders a skeleton — only data regions.
 *
 * Subtle shimmer is provided by Tailwind's `animate-pulse`. We layer a gradient
 * sheen for a slightly nicer effect without per-page customisation.
 */

const base =
  "relative overflow-hidden rounded-md bg-muted/70 animate-pulse " +
  "before:absolute before:inset-0 before:-translate-x-full before:bg-gradient-to-r " +
  "before:from-transparent before:via-white/10 before:to-transparent " +
  "before:animate-[shimmer_1.6s_infinite]";

export const SkeletonBlock = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn(base, className)} {...props} />
);

/** A metric/stat card skeleton — matches typical dashboard KPI cards. */
export const SkeletonMetric = ({ className }: { className?: string }) => (
  <div className={cn("rounded-xl border bg-card p-5 shadow-sm space-y-3", className)}>
    <SkeletonBlock className="h-4 w-24" />
    <SkeletonBlock className="h-8 w-32" />
    <SkeletonBlock className="h-3 w-20" />
  </div>
);

/** A card skeleton — for course/list cards. */
export const SkeletonCard = ({ className }: { className?: string }) => (
  <div className={cn("rounded-xl border bg-card p-4 shadow-sm space-y-3", className)}>
    <SkeletonBlock className="aspect-video w-full" />
    <SkeletonBlock className="h-5 w-3/4" />
    <SkeletonBlock className="h-4 w-1/2" />
    <div className="flex gap-2 pt-1">
      <SkeletonBlock className="h-8 w-20" />
      <SkeletonBlock className="h-8 w-24" />
    </div>
  </div>
);

/** A table-row skeleton — matches a typical user / course list row. */
export const SkeletonRow = ({ columns = 4, className }: { columns?: number; className?: string }) => (
  <div className={cn("flex items-center gap-4 px-4 py-3 border-b last:border-0", className)}>
    <SkeletonBlock className="h-9 w-9 rounded-full shrink-0" />
    <div className="flex-1 grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0,1fr))` }}>
      {Array.from({ length: columns }).map((_, i) => (
        <SkeletonBlock key={i} className="h-4" style={{ width: `${60 + ((i * 13) % 35)}%` }} />
      ))}
    </div>
  </div>
);

/**
 * Generic dashboard page skeleton — used in place of full-page spinners.
 * Renders a header band, KPI grid, and a list section. Only data regions
 * are skeletons; the surrounding layout chrome stays visible.
 */
export const DashboardPageSkeleton = ({
  metrics = 4,
  rows = 6,
  showCardsRow = false,
}: {
  metrics?: number;
  rows?: number;
  showCardsRow?: boolean;
}) => (
  <div className="space-y-6">
    <div className="space-y-2">
      <SkeletonBlock className="h-7 w-56" />
      <SkeletonBlock className="h-4 w-80" />
    </div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: metrics }).map((_, i) => <SkeletonMetric key={i} />)}
    </div>
    {showCardsRow && (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    )}
    <div className="rounded-xl border bg-card">
      <div className="p-4 border-b">
        <SkeletonBlock className="h-5 w-40" />
      </div>
      {Array.from({ length: rows }).map((_, i) => <SkeletonRow key={i} />)}
    </div>
  </div>
);

/** Use as a drop-in replacement for full-page ring spinners on data pages. */
export const PageLoading = (props: React.ComponentProps<typeof DashboardPageSkeleton>) => (
  <DashboardPageSkeleton {...props} />
);
