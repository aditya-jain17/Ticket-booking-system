import type { User } from "../types";

const TOKEN_KEY = "ticketnest_token";
const USER_KEY = "ticketnest_user";

/** Persists the JWT and the user so a page refresh keeps the login. */
export const saveSession = (token: string, user: User): void => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY);

/** Corrupted JSON counts as logged out instead of crashing the app. */
export const getUser = (): User | null => {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
};

export const clearSession = (): void => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};