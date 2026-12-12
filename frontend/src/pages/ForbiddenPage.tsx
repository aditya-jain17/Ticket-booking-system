import { Link } from "react-router-dom";

export const ForbiddenPage = () => (
  <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 text-center">
    <p className="text-6xl font-bold tracking-tight text-brand">403</p>
    <h1 className="mt-4 text-2xl font-semibold">Access denied</h1>
    <p className="mt-2 text-muted">You do not have permission to view this page.</p>
    <Link
      to="/"
      className="mt-6 rounded-full bg-brand px-6 py-3 font-semibold text-black hover:bg-brand-hover hover:shadow-glow focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-bg"
    >
      Back to events
    </Link>
  </main>
);