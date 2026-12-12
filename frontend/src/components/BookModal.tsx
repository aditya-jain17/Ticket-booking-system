import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { getErrorMessage } from "../api/errors";
import { useBookTickets } from "../api/bookings";
import { formatPrice } from "../lib/format";
import type { EventItem } from "../types";
import { Button } from "./Button";
import { Modal } from "./Modal";

interface Props {
  event: EventItem;
  onClose: () => void;
}

const stepper =
  "flex h-11 w-11 items-center justify-center rounded-full border border-line hover:border-brand focus:outline-none focus:ring-2 focus:ring-brand disabled:cursor-not-allowed disabled:opacity-50";

export const BookModal = ({ event, onClose }: Props) => {
  const max = event.seatsAvailable;
  // Raw string state, so "2.5", "-1" and "" can be detected instead of being coerced.
  const [raw, setRaw] = useState("1");
  const [serverError, setServerError] = useState("");
  const booking = useBookTickets(event.id);

  const valid = /^\d+$/.test(raw.trim()) && Number(raw) >= 1 && Number(raw) <= max;
  const tickets = valid ? Number(raw) : null;

  const step = (delta: number) => {
    const current = tickets ?? 0;
    setRaw(String(Math.min(max, Math.max(1, current + delta))));
  };

  const confirm = async () => {
    if (tickets === null) return;
    setServerError("");
    try {
      await booking.mutateAsync(tickets);
      toast.success(`Booked ${tickets} ${tickets === 1 ? "ticket" : "tickets"} for ${event.name}`);
      onClose();
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <p className="text-lg font-semibold">{event.name}</p>
      <p className="text-muted">{event.venue}</p>
      <p className="mt-1 text-sm text-muted">{formatPrice(event.price)} per ticket</p>

      <div className="mt-5">
        <label htmlFor="ticket-count" className="mb-1.5 block text-sm font-medium">
          Tickets
        </label>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Decrease tickets" className={stepper} disabled={tickets === null || tickets <= 1} onClick={() => step(-1)}>
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <input
            id="ticket-count"
            type="number"
            inputMode="numeric"
            min={1}
            max={max}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            aria-invalid={!valid}
            aria-describedby={valid ? undefined : "ticket-count-error"}
            className="w-24 rounded-xl border border-line bg-surface-2 px-4 py-3 text-center text-ink focus:outline-none focus:ring-2 focus:ring-brand"
          />
          <button type="button" aria-label="Increase tickets" className={stepper} disabled={tickets !== null && tickets >= max} onClick={() => step(1)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {!valid && (
          <p id="ticket-count-error" className="mt-1.5 text-sm text-danger">
            {`Enter a whole number from 1 to ${max}`}
          </p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
        <span className="text-muted">Total</span>
        <span data-testid="total" className="text-2xl font-bold text-brand">
          {tickets === null ? "—" : formatPrice(event.price * tickets)}
        </span>
      </div>

      {serverError && (
        <p role="alert" className="mt-4 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {serverError}
        </p>
      )}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={confirm} loading={booking.isPending} disabled={!valid}>
          {booking.isPending ? "Booking…" : "Confirm booking"}
        </Button>
      </div>
    </Modal>
  );
};