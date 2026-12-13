import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ArrowLeft, LogOut, ShieldAlert } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/_authed/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  const { user } = Route.useRouteContext();
  const { logout } = useAuth();

  if (user?.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0d09] px-6 font-body text-[#f4f1e6]">
        <div className="w-full max-w-md rounded-xl border border-white/10 bg-white/[0.03] p-8 text-center">
          <ShieldAlert className="mx-auto h-8 w-8 text-[#a8cf7a]" />
          <h1 className="mt-5 font-pixel text-sm tracking-wide">ADMIN ONLY</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/55">
            You are signed in as {user?.email}, but this account is not an admin. Ask the app owner to
            give your account the admin role in App Users.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              to="/"
              className="rounded-md border border-white/15 px-4 py-2 text-xs text-white/70 transition-colors hover:border-white/35 hover:text-white"
            >
              Back to site
            </Link>
            <button
              type="button"
              onClick={() => logout()}
              className="rounded-md border border-white/15 px-4 py-2 text-xs text-white/70 transition-colors hover:border-white/35 hover:text-white"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0d09] font-body text-[#f4f1e6]">
      <header className="border-b border-white/8">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-white/45 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Site
            </Link>
            <span className="font-pixel text-[11px] tracking-[0.18em] text-[#a8cf7a]">
              QUARTERCRAFT ADMIN
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-[11px] text-white/35 sm:inline">{user?.email}</span>
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-white/45 transition-colors hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-6 py-10">
        <Outlet />
      </main>
    </div>
  );
}