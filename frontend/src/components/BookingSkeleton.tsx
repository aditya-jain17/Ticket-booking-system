export const BookingSkeleton = () => (
  <div data-testid="booking-skeleton" className="animate-pulse rounded-2xl border border-line bg-surface p-5">
    <div className="h-5 w-1/2 rounded bg-surface-2" />
    <div className="mt-3 h-4 w-1/3 rounded bg-surface-2" />
    <div className="mt-3 h-4 w-2/3 rounded bg-surface-2" />
  </div>
);