import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { useAddSeats } from "../api/adminEvents";
import { getErrorMessage } from "../api/errors";
import type { EventItem } from "../types";
import { Button } from "./Button";
import { Modal } from "./Modal";
import { TextField } from "./TextField";

const MESSAGE = "Enter a whole number from 1 to 100000";

export const AddSeatsModal = ({ event, onClose }: { event: EventItem; onClose: () => void }) => {
  const [raw, setRaw] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState("");
  const addSeats = useAddSeats(event.id);

  const count = Number(raw);
  const valid = /^\d+$/.test(raw.trim()) && count >= 1 && count <= 100_000;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!valid) return;
    setServerError("");
    try {
      await addSeats.mutateAsync(count);
      toast.success(`Added ${count} ${count === 1 ? "seat" : "seats"}`);
      onClose();
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <Modal title="Add seats" onClose={onClose}>
      <p className="text-muted">
        {event.name} currently has {event.seatsAvailable} seats available.
      </p>
      <form onSubmit={submit} noValidate className="mt-4 space-y-4">
        <TextField
          label="Seats to add"
          type="number"
          min={1}
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          error={submitted && !valid ? MESSAGE : undefined}
        />
        {serverError && (
          <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
            {serverError}
          </p>
        )}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={addSeats.isPending}>
            {addSeats.isPending ? "Adding…" : "Add seats"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};