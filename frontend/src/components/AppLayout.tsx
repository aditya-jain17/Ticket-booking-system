import { Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";

/** Navbar plus the current page. Used only for logged-in screens. */
export const AppLayout = () => (
  <>
    <Navbar />
    <main className="mx-auto max-w-6xl px-4 py-8">
      <Outlet />
    </main>
  </>
);