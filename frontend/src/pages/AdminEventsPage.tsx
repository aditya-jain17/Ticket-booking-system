import { Pencil, Plus, PlusCircle, Trash2 } from "lucide-react";
import { useState } from "react";
import { useAdminEvents } from "../api/adminEvents";
import { AddSeatsModal } from "../components/AddSeatsModal";
import { Button } from "../components/Button";
import { ConfirmDeleteModal } from "../components/ConfirmDeleteModal";
import { EventFormModal } from "../components/EventFormModal";
import { CATEGORY_LABELS } from "../lib/filters";
import { formatDateTime, formatPrice } from "../lib/format";
import type { EventItem } from "../types";

type ModalState =
  | { type: "create" }
  | { type: "edit"; event: EventItem }
  | { type: "seats"; event: EventItem }
  | { type: "delete"; event: EventItem }
  | null;

const iconButton =
  "flex h-11 w-11 items-center justify-center rounded-full border border-line hover:border-brand focus:outline-none focus:ring-2 focus:ring-brand";

export const AdminEventsPage = () => {
  const { data, isPending, isError, refetch } = useAdminEvents();
  // The event is stored in the state, so a dialog survives the list refetching under it.
  const [modal, setModal] = useState<ModalState>(null);
  const close = () => setModal(null);
  const events = data?.data ?? [];

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Manage events</h1>
          <p className="mt-2 text-muted">Showing upcoming events only.</p>
        </div>
        <Button onClick={() => setModal({ type: "create" })}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New event
        </Button>
      </div>

      <div className="mt-8">
        {isPending && (
          <div className="space-y-3">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} data-testid="admin-skeleton" className="h-14 animate-pulse rounded-xl bg-surface" />
            ))}
          </div>
        )}

        {isError && (
          <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 p-6 text-center">
            <p className="font-semibold text-danger">Could not load events.</p>
            <Button className="mt-4" variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        )}

        {data && events.length === 0 && (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center">
            <p className="text-xl font-semibold">No upcoming events yet</p>
          </div>
        )}

        {events.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  {["Code", "Name", "Venue", "Category", "Date", "Price", "Seats", "Actions"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {events.map((e) => (
                  <tr key={e.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 text-muted">{e.code}</td>
                    <td className="px-4 py-3 font-medium">{e.name}</td>
                    <td className="px-4 py-3">{e.venue}</td>
                    <td className="px-4 py-3">{CATEGORY_LABELS[e.category]}</td>
                    <td className="px-4 py-3">{formatDateTime(e.startsAt)}</td>
                    <td className="px-4 py-3">{formatPrice(e.price)}</td>
                    <td className="px-4 py-3">{e.seatsAvailable}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button type="button" className={iconButton} aria-label={`Edit ${e.name}`} onClick={() => setModal({ type: "edit", event: e })}>
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button type="button" className={iconButton} aria-label={`Add seats to ${e.name}`} onClick={() => setModal({ type: "seats", event: e })}>
                          <PlusCircle className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button type="button" className={iconButton} aria-label={`Delete ${e.name}`} onClick={() => setModal({ type: "delete", event: e })}>
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal?.type === "create" && <EventFormModal onClose={close} />}
      {modal?.type === "edit" && <EventFormModal event={modal.event} onClose={close} />}
      {modal?.type === "seats" && <AddSeatsModal event={modal.event} onClose={close} />}
      {modal?.type === "delete" && <ConfirmDeleteModal event={modal.event} onClose={close} />}
    </section>
  );
};