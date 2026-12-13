import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const PageInput = z.object({
  id: z.string().optional(),
  title: z.string().min(1).max(120),
  slug: z.string().min(1).max(80),
  summary: z.string().max(500).optional(),
  content: z.string().max(200000).optional(),
  published: z.boolean().optional(),
  show_in_nav: z.boolean().optional(),
  sort_order: z.number().optional(),
});

function assertAdmin(context) {
  if (context.user?.role !== "admin") {
    const error = new Error("Admin access required");
    error.status = 403;
    throw error;
  }
}

export function normalizeSlug(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

// Public: one published page by slug.
export const getPublicPage = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const page = await context
      .getBase44()
      .entities.SitePage.filter({ slug: data.slug, published: true }, { limit: 1 });
    return page.items?.[0] ?? null;
  });

// Public: published pages linked from the site header/footer.
export const listNavPages = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const page = await context
    .getBase44()
    .entities.SitePage.filter({ published: true, show_in_nav: true }, { sort: "sort_order", limit: 20 });
  return (page.items || []).map((p) => ({ slug: p.slug, title: p.title }));
});

export const listSitePages = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    return context.getBase44().entities.SitePage.list("-updated_date", 200);
  });

export const getSitePage = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    return context
      .getBase44()
      .entities.SitePage.get(data.id)
      .catch((error) => {
        if (error.status === 404) return null;
        throw error;
      });
  });

export const saveSitePage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(PageInput)
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    const slug = normalizeSlug(data.slug || data.title);
    if (!slug) {
      const error = new Error("Please use a URL slug with letters or numbers.");
      error.status = 400;
      throw error;
    }

    const clash = await base44.entities.SitePage.filter({ slug }, { limit: 10 });
    const taken = (clash.items || []).some((item) => item.id !== data.id);
    if (taken) {
      const error = new Error(`The URL /${slug} is already used by another page.`);
      error.status = 400;
      throw error;
    }

    const payload = {
      title: data.title.trim(),
      slug,
      summary: data.summary || "",
      content: data.content || "",
      published: data.published ?? true,
      show_in_nav: data.show_in_nav ?? false,
      sort_order: data.sort_order ?? 0,
    };

    if (data.id) return base44.entities.SitePage.update(data.id, payload);
    return base44.entities.SitePage.create(payload);
  });

export const deleteSitePage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    await context.getBase44().entities.SitePage.delete(data.id);
    return { ok: true };
  });