import type { ReactNode } from "react";

interface Props {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export const AuthLayout = ({ title, subtitle, children, footer }: Props) => (
  <main className="flex min-h-screen items-center justify-center px-4 py-10">
    <div className="w-full max-w-md">
      <p className="mb-6 text-center text-2xl font-bold tracking-tight">
        Ticket<span className="text-brand">Nest</span>
      </p>
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-glow sm:p-8">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 text-muted">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
      <p className="mt-6 text-center text-muted">{footer}</p>
    </div>
  </main>
);