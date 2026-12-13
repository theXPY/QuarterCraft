import { createFileRoute, notFound } from "@tanstack/react-router";
import { getSitePage } from "@/lib/sitePages";
import PageEditor from "@/components/admin/PageEditor";

export const Route = createFileRoute("/_authed/admin/$pageId")({
  loader: async ({ params }) => {
    if (params.pageId === "new") return null;
    const page = await getSitePage({ data: { id: params.pageId } });
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.title ?? "New page"} — QuarterCraft Admin` }],
  }),
  component: EditorRoute,
});

function EditorRoute() {
  const page = Route.useLoaderData();
  return <PageEditor page={page} />;
}