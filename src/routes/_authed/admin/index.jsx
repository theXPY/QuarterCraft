import { createFileRoute, Link } from "@tanstack/react-router";
import { FilePlus2, Pencil } from "lucide-react";
import { listSitePages } from "@/lib/sitePages";

export const Route = createFileRoute("/_authed/admin/")({
  loader: () => listSitePages(),
  head: () => ({ meta: [{ title: "Pages — QuarterCraft Admin" }] }),
  component: AdminPages,
});

function AdminPages() {
  const pages = Route.useLoaderData();

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#a8cf7a]">Pages</p>
          <h1 className="mt-3 font-pixel text-xl tracking-wide">YOUR SITE PAGES</h1>
          <p className="mt-2 max-w-lg text-sm text-white/45">
            Each page lives at its own URL, like /docs or /changelog. Tick "Show in menu" to link it
            from the home page.
          </p>
        </div>
        <Link
          to="/admin/$pageId"
          params={{ pageId: "new" }}
          className="inline-flex items-center gap-2 rounded-md bg-[#8ec94a] px-5 py-3 font-pixel text-[11px] tracking-wide text-[#0b0d09] transition-colors hover:bg-[#9bd957]"
        >
          <FilePlus2 className="h-4 w-4" />
          NEW PAGE
        </Link>
      </div>

      <div className="mt-8 overflow-hidden rounded-xl border border-white/10">
        {pages.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-white/40">
            No pages yet. Create your first one.
          </p>
        ) : (
          pages.map((page) => (
            <div
              key={page.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-5 py-4 last:border-b-0 hover:bg-white/[0.02]"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-[#f4f1e6]">{page.title}</span>
                  <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/40">
                    /{page.slug}
                  </span>
                  {!page.published && (
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-white/50">
                      Draft
                    </span>
                  )}
                  {page.show_in_nav && (
                    <span className="rounded bg-[#8ec94a]/15 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[#a8cf7a]">
                      In menu
                    </span>
                  )}
                </div>
                {page.summary ? (
                  <p className="mt-1 truncate text-xs text-white/35">{page.summary}</p>
                ) : null}
              </div>
              <Link
                to="/admin/$pageId"
                params={{ pageId: page.id }}
                className="inline-flex items-center gap-2 rounded-md border border-white/15 px-3 py-2 text-xs text-white/70 transition-colors hover:border-[#8ec94a]/50 hover:text-[#a8cf7a]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Link>
            </div>
          ))
        )}
      </div>
    </div>
  );
}