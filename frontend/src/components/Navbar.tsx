import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-4 py-2 font-medium transition focus:outline-none focus:ring-2 focus:ring-brand ${
    isActive ? "bg-brand text-black" : "text-muted hover:text-ink"
  }`;

/** One link list for desktop and mobile; CSS decides whether it is visible. */
export const Navbar = () => {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="text-xl font-bold tracking-tight focus:outline-none focus:ring-2 focus:ring-brand">
          Ticket<span className="text-brand">Nest</span>
        </Link>

        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-line md:hidden focus:outline-none focus:ring-2 focus:ring-brand"
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>

        <div
          className={`${open ? "flex" : "hidden"} w-full flex-col gap-2 md:flex md:w-auto md:flex-row md:items-center md:gap-3`}
        >
          <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>
            Events
          </NavLink>
          <NavLink to="/bookings" className={linkClass} onClick={() => setOpen(false)}>
            My bookings
          </NavLink>
          {user?.role === "ADMIN" && (
            <NavLink to="/admin/events" className={linkClass} onClick={() => setOpen(false)}>
              Admin
            </NavLink>
          )}
          <span className="px-2 text-sm text-muted">{user?.name}</span>
          <button
            type="button"
            onClick={logout}
            className="min-h-[44px] rounded-full border border-line px-4 py-2 font-medium hover:border-brand focus:outline-none focus:ring-2 focus:ring-brand"
          >
            Log out
          </button>
        </div>
      </div>
    </nav>
  );
};