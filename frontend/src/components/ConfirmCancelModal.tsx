import { useState } from "react";
import toast from "react-hot-toast";
import { useCancelBooking } from "../api/bookings";
import { getErrorMessage } from "../api/errors";
import type { BookingItem } from "../types";
import { Button } from "./Button";
import { Modal } from "./Modal";

interface Props {
  booking: BookingItem;
  onClose: () => void;
}

export const ConfirmCancelModal = ({ booking, onClose }: Props) => {
  const [serverError, setServerError] = useState("");
  const cancel = useCancelBooking(booking.id);
  const noun = booking.tickets === 1 ? "ticket" : "tickets";

  const confirm = async () => {
    setServerError("");
    try {
      await cancel.mutateAsync();
      toast.success("Booking cancelled");
      onClose();
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <Modal title="Cancel booking" onClose={onClose}>
      <p>{`Cancel ${booking.tickets} ${noun} for ${booking.event.name}? Seats will be released.`}</p>

      {serverError && (
        <p role="alert" className="mt-4 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {serverError}
        </p>
      )}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Keep booking
        </Button>
        <Button onClick={confirm} loading={cancel.isPending}>
          {cancel.isPending ? "Cancelling…" : "Yes, cancel booking"}
        </Button>
      </div>
    </Modal>
  );
};