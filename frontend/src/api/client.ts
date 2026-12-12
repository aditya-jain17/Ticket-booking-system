import axios from "axios";
import { clearSession, getToken } from "../lib/session";

const baseURL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";

export const api = axios.create({ baseURL });

// A 401 from these means "wrong credentials", not "session expired".
const CREDENTIAL_PATHS = ["/auth/login", "/auth/register"];

let onUnauthorized: (() => void) | null = null;

/** The auth provider registers a callback here, so this layer never touches the router. */
export const setUnauthorizedHandler = (handler: (() => void) | null): void => {
  onUnauthorized = handler;
};

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isCredentialCall = CREDENTIAL_PATHS.some((p) => error?.config?.url?.startsWith(p));
    if (axios.isAxiosError(error) && error.response?.status === 401 && !isCredentialCall) {
      clearSession();
      onUnauthorized?.();
    }
    return Promise.reject(error);
  }
);