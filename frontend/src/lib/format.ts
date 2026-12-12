/** Prices come from the API in currency units (e.g. 49.99). */
export const formatPrice = (amount: number): string =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);

/** Rendered in the browser's own locale and timezone; the API sends UTC. */
export const formatDateTime = (iso: string): string =>
  new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

const pad = (n: number): string => String(n).padStart(2, "0");

/** ISO (UTC) to the "YYYY-MM-DDTHH:mm" local string a datetime-local input expects. */
export const toLocalInput = (iso: string): string => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};