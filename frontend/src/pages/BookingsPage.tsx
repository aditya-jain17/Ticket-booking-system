import { useState } from "react";
import { Link } from "react-router-dom";
import { useMyBookings } from "../api/bookings";
import { BookingCard } from "../components/BookingCard";
import { BookingSkeleton } from "../components/BookingSkeleton";
import { Button } from "../components/Button";
import { ConfirmCancelModal } from "../components/ConfirmCancelModal";

export const BookingsPage = () => {
  const { data, isPending, isError, refetch } = useMyBookings();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Derived from fresh data, so the dialog always reflects the latest booking.
  const selected = data?.find((b) => b.id === selectedId) ?? null;

  return (
    <section>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">My bookings</h1>
      <p className="mt-2 text-muted">Everything you have booked, in one place.</p>

      <div className="mt-8 space-y-4">
        {isPending && Array.from({ length: 3 }, (_, i) => <BookingSkeleton key={i} />)}

        {isError && (
          <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 p-6 text-center">
            <p className="font-semibold text-danger">Could not load your bookings.</p>
            <Button className="mt-4" variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        )}

        {data && data.length === 0 && (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center">
            <p className="text-xl font-semibold">You have no bookings yet</p>
            <Link
              to="/"
              className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-brand px-6 py-2.5 font-semibold text-black hover:bg-brand-hover hover:shadow-glow focus:outline-none focus:ring-2 focus:ring-brand"
            >
              Browse events
            </Link>
          </div>
        )}

        {data?.map((b) => (
          <BookingCard key={b.id} booking={b} onCancel={(x) => setSelectedId(x.id)} />
        ))}
      </div>

      {selected && <ConfirmCancelModal booking={selected} onClose={() => setSelectedId(null)} />}
    </section>
  );
};