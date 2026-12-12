export const EventSkeleton = () => (
  <div data-testid="event-skeleton" className="animate-pulse overflow-hidden rounded-2xl border border-line bg-surface">
    <div className="h-32 bg-surface-2" />
    <div className="space-y-3 p-5">
      <div className="h-5 w-3/4 rounded bg-surface-2" />
      <div className="h-4 w-1/2 rounded bg-surface-2" />
      <div className="h-11 w-full rounded-full bg-surface-2" />
    </div>
  </div>
);