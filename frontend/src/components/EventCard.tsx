import { Calendar, Drama, MapPin, Music, Presentation, Trophy, type LucideIcon } from "lucide-react";
import { formatDateTime, formatPrice } from "../lib/format";
import type { Category, EventItem } from "../types";
import { Button } from "./Button";

const CATEGORY: Record<Category, { label: string; color: string; Icon: LucideIcon }> = {
  CONCERT: { label: "Concert", color: "#F472B6", Icon: Music },
  CONFERENCE: { label: "Conference", color: "#60A5FA", Icon: Presentation },
  SPORTS: { label: "Sports", color: "#4ADE80", Icon: Trophy },
  THEATRE: { label: "Theatre", color: "#FB923C", Icon: Drama },
};

const LOW_STOCK = 10;

interface Props {
  event: EventItem;
  onBook?: (event: EventItem) => void;
}

export const EventCard = ({ event, onBook }: Props) => {
  const { label, color, Icon } = CATEGORY[event.category];
  const soldOut = event.seatsAvailable === 0;
  const started = new Date(event.startsAt).getTime() <= Date.now();
  const disabledReason = started ? "Event started" : soldOut ? "Sold out" : undefined;

  return (
    <article
      className={`relative overflow-hidden rounded-2xl border border-line bg-surface transition hover:border-brand/50 hover:shadow-glow ${
        soldOut ? "opacity-70" : ""
      }`}
    >
      <div
        className="flex h-32 items-center justify-center"
        style={{ background: `linear-gradient(135deg, ${color}33, #030806 85%)` }}
      >
        <Icon className="h-12 w-12" style={{ color }} aria-hidden="true" />
      </div>

      {soldOut && (
        <span className="absolute right-3 top-3 rounded-full bg-black/80 px-3 py-1 text-xs font-semibold text-ink">
          Sold out
        </span>
      )}

      <div className="space-y-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full border px-3 py-0.5 text-xs font-semibold" style={{ color, borderColor: color }}>
            {label}
          </span>
          <span className="text-xs text-muted">{event.code}</span>
        </div>

        <h2 className="text-lg font-semibold leading-snug">{event.name}</h2>

        <p className="flex items-center gap-2 text-sm text-muted">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{event.venue}</span>
        </p>
        <p className="flex items-center gap-2 text-sm text-muted">
          <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formatDateTime(event.startsAt)}</span>
        </p>

        <div className="flex items-center justify-between pt-1">
          <span className="text-xl font-bold text-brand">{formatPrice(event.price)}</span>
          {!soldOut && event.seatsAvailable <= LOW_STOCK && (
            <span className="rounded-full bg-warn/15 px-3 py-0.5 text-xs font-semibold text-warn">
              Only {event.seatsAvailable} left
            </span>
          )}
        </div>

        <Button
          className="w-full"
          aria-label={`Book ${event.name}`}
          disabled={Boolean(disabledReason)}
          title={disabledReason}
          onClick={() => onBook?.(event)}
        >
          Book
        </Button>
      </div>
    </article>
  );
};