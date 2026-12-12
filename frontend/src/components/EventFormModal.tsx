import { zodResolver } from "@hookform/resolvers/zod";
import { useId, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import toast from "react-hot-toast";
import { useSaveEvent, type EventPayload } from "../api/adminEvents";
import { getErrorMessage } from "../api/errors";
import { toLocalInput } from "../lib/format";
import { CATEGORIES, CATEGORY_LABELS } from "../lib/filters";
import { createEventSchema, editEventSchema, type EventFormValues } from "../lib/validation";
import type { EventItem } from "../types";
import { Button } from "./Button";
import { Modal } from "./Modal";
import { TextField } from "./TextField";

interface Props {
  event?: EventItem; // present = edit mode
  onClose: () => void;
}

/** One form for create and edit. Edit mode has no seats field. */
export const EventFormModal = ({ event, onClose }: Props) => {
  const isEdit = Boolean(event);
  const [serverError, setServerError] = useState("");
  const save = useSaveEvent(event?.id);
  const categoryId = useId();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(isEdit ? editEventSchema : createEventSchema) as unknown as Resolver<EventFormValues>,
    defaultValues: {
      code: event?.code ?? "",
      name: event?.name ?? "",
      venue: event?.venue ?? "",
      category: event?.category ?? "CONCERT",
      startsAt: event ? toLocalInput(event.startsAt) : "",
      price: event ? String(event.price) : "",
      seatsAvailable: "",
    },
  });

  const onSubmit = async (v: EventFormValues) => {
    setServerError("");
    const payload: EventPayload = {
      code: v.code.trim(),
      name: v.name.trim(),
      venue: v.venue.trim(),
      category: v.category,
      startsAt: new Date(v.startsAt).toISOString(),
      price: Number(v.price),
      ...(isEdit ? {} : { seatsAvailable: Number(v.seatsAvailable) }),
    };
    try {
      await save.mutateAsync(payload);
      toast.success(isEdit ? "Event updated" : "Event created");
      onClose();
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <Modal title={isEdit ? "Edit event" : "New event"} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <TextField label="Code" error={errors.code?.message} {...register("code")} />
        <TextField label="Name" error={errors.name?.message} {...register("name")} />
        <TextField label="Venue" error={errors.venue?.message} {...register("venue")} />

        <div>
          <label htmlFor={categoryId} className="mb-1.5 block text-sm font-medium">
            Category
          </label>
          <select
            id={categoryId}
            className="w-full rounded-xl border border-line bg-surface-2 px-4 py-3 text-ink focus:outline-none focus:ring-2 focus:ring-brand"
            {...register("category")}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </div>

        <TextField label="Starts at" type="datetime-local" error={errors.startsAt?.message} {...register("startsAt")} />
        <TextField label="Price" type="number" step="0.01" min={0} error={errors.price?.message} {...register("price")} />
        {!isEdit && (
          <TextField label="Seats" type="number" min={0} error={errors.seatsAvailable?.message} {...register("seatsAvailable")} />
        )}

        {serverError && (
          <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
            {serverError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            {save.isPending ? "Saving…" : isEdit ? "Save changes" : "Create event"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};