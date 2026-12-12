import axios from "axios";

const FALLBACK = "Something went wrong. Please try again.";

/** Returns the server's error message when there is one, else a friendly fallback. */
export const getErrorMessage = (err: unknown): string => {
  if (axios.isAxiosError(err)) {
    const message = (err.response?.data as { error?: { message?: unknown } } | undefined)?.error?.message;
    if (typeof message === "string" && message) return message;
  }
  return FALLBACK;
};