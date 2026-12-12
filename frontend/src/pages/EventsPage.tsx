import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useEvents } from "../api/events";
import { Button } from "../components/Button";
import { EventCard } from "../components/EventCard";
import { EventFilters } from "../components/EventFilters";
import { EventSkeleton } from "../components/EventSkeleton";
import { Pagination } from "../components/Pagination";
import { filtersToParams, parseFilters, type Filters } from "../lib/filters";
import { BookModal } from "../components/BookModal";

const toPage = (raw: string | null): number => {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : 1;
};

export const EventsPage = () => {
  const [params, setParams] = useSearchParams();
  const page = toPage(params.get("page"));
  const paramsKey = params.toString();

  const filters = useMemo(
    () => parseFilters(new URLSearchParams(paramsKey)),
    [paramsKey]
  );

  const { data, isPending, isError, refetch } = useEvents(filters, page);

  // Selected event for ticket booking.
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Use fresh event data so available seats update after refetch.
  const selected = data?.data.find((e) => e.id === selectedId) ?? null;

  // Any filter change resets to page 1.
  const applyFilters = (next: Filters) =>
    setParams(filtersToParams(next));

  const goToPage = (nextPage: number) => {
    setParams((prev) => {
      const p = new URLSearchParams(prev);

      if (nextPage <= 1) p.delete("page");
      else p.set("page", String(nextPage));

      return p;
    });

    window.scrollTo?.({ top: 0 });
  };

  const totalPages = data
    ? Math.max(1, Math.ceil(data.total / data.pageSize))
    : 1;

  return (
    <section>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        Upcoming events
      </h1>

      <p className="mt-2 text-muted">
        Find your next unforgettable event.
      </p>

      <EventFilters value={filters} onChange={applyFilters} />

      <div className="mt-8">
        {isPending && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <EventSkeleton key={i} />
            ))}
          </div>
        )}

        {isError && (
          <div
            role="alert"
            className="rounded-2xl border border-danger/40 bg-danger/10 p-6 text-center"
          >
            <p className="font-semibold text-danger">
              Could not load events.
            </p>

            <Button
              className="mt-4"
              variant="secondary"
              onClick={() => refetch()}
            >
              Retry
            </Button>
          </div>
        )}

        {data && data.data.length === 0 && (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center">
            <p className="text-xl font-semibold">
              No events match your filters
            </p>

            <Button
              className="mt-4"
              variant="secondary"
              onClick={() =>
                applyFilters(parseFilters(new URLSearchParams()))
              }
            >
              Clear filters
            </Button>
          </div>
        )}

        {data && data.data.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.data.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onBook={(e) => setSelectedId(e.id)}
              />
            ))}
          </div>
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={goToPage}
        />
      </div>

      {selected && (
        <BookModal
          event={selected}
          onClose={() => setSelectedId(null)}
        />
      )}
    </section>
  );
};