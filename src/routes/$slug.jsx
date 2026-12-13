import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { getPublicPage } from "@/lib/sitePages";
import PageContent from "@/components/site/PageContent";

export const Route = createFileRoute("/$slug")({
  loader: async ({ params }) => {
    const page = await getPublicPage({ data: { slug: params.slug } });
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.title ?? "Page"} — QuarterCraft` },
      { name: "description", content: loaderData?.summary || "QuarterCraft" },
    ],
  }),
  component: PublicPage,
});

function PublicPage() {
  const page = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-[#0b0d09] font-body text-[#f4f1e6]">
      <header className="border-b border-white/8">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-6 py-5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-white/50 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            QuarterCraft
          </Link>
          <Link
            to="/play"
            className="rounded-md border border-[#8ec94a]/50 px-4 py-2 text-xs font-medium text-[#a8cf7a] transition-colors hover:bg-[#8ec94a]/10"
          >
            Play
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-6 py-14">
        <p className="text-[11px] uppercase tracking-[0.28em] text-[#a8cf7a]">/{page.slug}</p>
        <h1 className="mt-4 font-pixel text-3xl leading-tight tracking-wide sm:text-4xl">
          {page.title}
        </h1>
        {page.summary ? (
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/50">{page.summary}</p>
        ) : null}
        <div className="mt-6 border-t border-white/8 pt-2">
          <PageContent content={page.content} />
        </div>
      </main>
    </div>
  );
}