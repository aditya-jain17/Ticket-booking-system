import "@testing-library/jest-dom/vitest";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { server } from "./server";

// jsdom has no matchMedia; react-hot-toast's <Toaster /> calls it.
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }),
});

// jsdom does not implement scrolling; silences "Not implemented: scrollTo".
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

beforeAll(() =>
  // Type definitions in this msw version omit the option; it is still supported at runtime.
  server.listen({ onUnhandledRequest: "error" } as never)
);
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());