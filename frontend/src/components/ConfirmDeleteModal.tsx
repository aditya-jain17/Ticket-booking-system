import { useState } from "react";
import toast from "react-hot-toast";
import { useDeleteEvent } from "../api/adminEvents";
import { getErrorMessage } from "../api/errors";
import type { EventItem } from "../types";
import { Button } from "./Button";
import { Modal } from "./Modal";

export const ConfirmDeleteModal = ({ event, onClose }: { event: EventItem; onClose: () => void }) => {
  const [serverError, setServerError] = useState("");
  const remove = useDeleteEvent(event.id);

  const confirm = async () => {
    setServerError("");
    try {
      await remove.mutateAsync();
      toast.success("Event deleted");
      onClose();
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <Modal title="Delete event" onClose={onClose}>
      <p>{`Delete ${event.name}? This cannot be undone.`}</p>
      {serverError && (
        <p role="alert" className="mt-4 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {serverError}
        </p>
      )}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Keep event
        </Button>
        <Button onClick={confirm} loading={remove.isPending} className="!bg-danger hover:!bg-danger/90">
          {remove.isPending ? "Deleting…" : "Yes, delete event"}
        </Button>
      </div>
    </Modal>
  );
};