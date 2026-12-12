import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import {
  CATEGORIES,
  EMPTY_FILTERS,
  hasActiveFilters,
  validateFilters,
  type Filters,
} from "../lib/filters";
import { useDebouncedValue } from "../lib/useDebouncedValue";
import { Button } from "./Button";
import { TextField } from "./TextField";

const LABELS: Record<string, string> = {
  CONCERT: "Concert",
  CONFERENCE: "Conference",
  SPORTS: "Sports",
  THEATRE: "Theatre",
};

interface Props {
  value: Filters; // what is in the URL
  onChange: (next: Filters) => void;
}

const chip = (active: boolean) =>
  `shrink-0 whitespace-nowrap min-h-[44px] rounded-full border px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-brand ${
    active
      ? "border-brand bg-brand text-black"
      : "border-line text-muted hover:border-brand hover:text-ink"
  }`;

/**
 * Text and price inputs keep a local draft and push it to the URL after 400 ms.
 * Chips and dates apply immediately. Invalid ranges are never pushed.
 */
export const EventFilters = ({ value, onChange }: Props) => {
  const [draft, setDraft] = useState<Filters>(value);
  const [open, setOpen] = useState(hasActiveFilters(value));

  const activeCount = Object.values(value).filter(
    (v) => v !== ""
  ).length;

  const debouncedDraft = useDebouncedValue(draft, 400);
  const errors = validateFilters(draft);
  const hasError = Boolean(errors.price || errors.date);

  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };

  // Push the settled draft to the URL (only if it changed and is valid).
  useEffect(() => {
    const { value: current, onChange: emit } = latest.current;

    if (JSON.stringify(debouncedDraft) === JSON.stringify(current)) return;

    const problems = validateFilters(debouncedDraft);

    if (problems.price || problems.date) return;

    emit(debouncedDraft);
  }, [debouncedDraft]);

  // Keep the inputs in sync when the URL changes from outside (Clear filters, back button).
  useEffect(() => {
    setDraft(value);
  }, [value]);

  const set = (patch: Partial<Filters>, immediate = false) => {
    const next = { ...draft, ...patch };

    setDraft(next);

    if (
      immediate &&
      !validateFilters(next).price &&
      !validateFilters(next).date
    ) {
      onChange(next);
    }
  };

  const clear = () => {
    setDraft(EMPTY_FILTERS);
    onChange(EMPTY_FILTERS);
  };

  return (
    <div className="mt-6 space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <TextField
            label="Search events"
            type="search"
            value={draft.q}
            onChange={(e) => set({ q: e.target.value })}
          />
        </div>

        <button
          type="button"
          aria-expanded={open}
          aria-controls="filter-panel"
          onClick={() => setOpen((v) => !v)}
          className="flex min-h-[48px] items-center gap-2 rounded-xl border border-line px-4 font-semibold hover:border-brand focus:outline-none focus:ring-2 focus:ring-brand md:hidden"
        >
          <SlidersHorizontal
            className="h-4 w-4"
            aria-hidden="true"
          />

          Filters{activeCount > 0 ? ` (${activeCount})` : ""}
        </button>
      </div>

      <div
        id="filter-panel"
        className={`${open ? "block" : "hidden"} space-y-4 md:block`}
      >
        <div
          role="group"
          aria-label="Category"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          <button
            type="button"
            aria-pressed={draft.category === ""}
            className={chip(draft.category === "")}
            onClick={() => set({ category: "" }, true)}
          >
            All
          </button>

          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={draft.category === c}
              className={chip(draft.category === c)}
              onClick={() => set({ category: c }, true)}
            >
              {LABELS[c]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div className="col-span-2 lg:col-span-1">
            <TextField
              label="Venue"
              value={draft.venue}
              onChange={(e) => set({ venue: e.target.value })}
            />
          </div>

          <TextField
            label="From date"
            type="date"
            value={draft.dateFrom}
            onChange={(e) => set({ dateFrom: e.target.value }, true)}
          />

          <TextField
            label="To date"
            type="date"
            value={draft.dateTo}
            onChange={(e) => set({ dateTo: e.target.value }, true)}
          />

          <TextField
            label="Min price"
            type="number"
            min={0}
            value={draft.minPrice}
            onChange={(e) => set({ minPrice: e.target.value })}
          />

          <TextField
            label="Max price"
            type="number"
            min={0}
            value={draft.maxPrice}
            onChange={(e) => set({ maxPrice: e.target.value })}
          />
        </div>

        {hasError && (
          <div className="space-y-1 text-sm text-danger">
            {errors.price && <p>{errors.price}</p>}
            {errors.date && <p>{errors.date}</p>}
          </div>
        )}
      </div>

      {hasActiveFilters(value) && (
        <Button
          variant="secondary"
          onClick={clear}
          className="w-full sm:w-auto"
        >
          Clear filters
        </Button>
      )}
    </div>
  );
};