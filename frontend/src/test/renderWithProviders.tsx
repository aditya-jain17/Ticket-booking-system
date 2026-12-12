import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../auth/AuthContext";
import { saveSession } from "../lib/session";
import { Toaster } from "react-hot-toast";

/** Logs in as a USER by default, with a fresh query cache and no retries. */
export const renderWithProviders = (
  ui: ReactElement,
  path = "/",
  role: "USER" | "ADMIN" = "USER"
) => {
  saveSession("tok", {
    id: "u1",
    name: "Asha Rao",
    email: "asha@example.com",
    role,
  });

  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          {ui}
          <Toaster />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};