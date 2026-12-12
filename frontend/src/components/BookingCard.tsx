import { Calendar, MapPin } from "lucide-react";
import { formatDateTime, formatPrice } from "../lib/format";
import type { BookingItem } from "../types";
import { Button } from "./Button";

interface Props {
  booking: BookingItem;
  onCancel: (booking: BookingItem) => void;
}

export const BookingCard = ({ booking, onCancel }: Props) => {
  const confirmed = booking.status === "CONFIRMED";
  return (
    <article className="rounded-2xl border border-line bg-surface p-5 transition hover:border-brand/50">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-lg font-semibold">{booking.event.name}</h2>
        {/* Text always present: status never depends on color alone. */}
        <span
          className={`rounded-full px-3 py-0.5 text-xs font-bold ${
            confirmed ? "bg-brand/15 text-brand" : "bg-line text-muted"
          }`}
        >
          {booking.status}
        </span>
      </div>

      <p className="mt-2 flex items-center gap-2 text-sm text-muted">
        <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{booking.event.venue}</span>
      </p>
      <p className="mt-1 flex items-center gap-2 text-sm text-muted">
        <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{formatDateTime(booking.event.startsAt)}</span>
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div>
          <p className="font-medium">{booking.tickets === 1 ? "1 ticket" : `${booking.tickets} tickets`}</p>
          <p className="text-xs text-muted">Booked {formatDateTime(booking.bookedAt)}</p>
        </div>
        <span className="text-xl font-bold text-brand">{formatPrice(booking.totalPrice)}</span>
        {booking.cancellable && (
          <Button variant="secondary" aria-label={`Cancel booking for ${booking.event.name}`} onClick={() => onCancel(booking)}>
            Cancel
          </Button>
        )}
      </div>
    </article>
  );
};