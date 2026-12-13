import { useState } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Save, Trash2, Eye, PenLine } from "lucide-react";
import { deleteSitePage, saveSitePage } from "@/lib/sitePages";
import PageContent from "@/components/site/PageContent";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function PageEditor({ page }) {
  const navigate = useNavigate();
  const router = useRouter();
  const save = useServerFn(saveSitePage);
  const remove = useServerFn(deleteSitePage);

  const [form, setForm] = useState({
    title: page?.title || "",
    slug: page?.slug || "",
    summary: page?.summary || "",
    content: page?.content || "",
    published: page?.published ?? true,
    show_in_nav: page?.show_in_nav ?? false,
  });
  const [mode, setMode] = useState("write");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await save({ data: { ...form, id: page?.id } });
      await router.invalidate();
      navigate({ to: "/admin" });
    } catch (err) {
      setError(err?.message || "Could not save this page.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!page?.id) return;
    if (!window.confirm(`Delete "${page.title}"? This cannot be undone.`)) return;
    setError("");
    setBusy(true);
    try {
      await remove({ data: { id: page.id } });
      await router.invalidate();
      navigate({ to: "/admin" });
    } catch (err) {
      setError(err?.message || "Could not delete this page.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSave}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#a8cf7a]">
            {page ? "Editing page" : "New page"}
          </p>
          <h1 className="mt-3 font-pixel text-xl tracking-wide">
            {page ? form.title || "UNTITLED" : "CREATE A PAGE"}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {page && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-md border border-red-400/30 px-4 py-3 text-xs text-red-300/80 transition-colors hover:border-red-400/60 hover:text-red-200 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-md bg-[#8ec94a] px-5 py-3 font-pixel text-[11px] tracking-wide text-[#0b0d09] transition-colors hover:bg-[#9bd957] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {busy ? "SAVING" : "SAVE"}
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-xs text-white/60">
              Title
            </Label>
            <Input
              id="title"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="Docs"
              required
              className="border-white/15 bg-white/[0.04] text-[#f4f1e6]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="content" className="text-xs text-white/60">
                Content (Markdown)
              </Label>
              <div className="flex overflow-hidden rounded-md border border-white/15">
                <button
                  type="button"
                  onClick={() => setMode("write")}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px]",
                    mode === "write" ? "bg-white/10 text-white" : "text-white/45",
                  )}
                >
                  <PenLine className="h-3 w-3" />
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setMode("preview")}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px]",
                    mode === "preview" ? "bg-white/10 text-white" : "text-white/45",
                  )}
                >
                  <Eye className="h-3 w-3" />
                  Preview
                </button>
              </div>
            </div>
            {mode === "write" ? (
              <Textarea
                id="content"
                value={form.content}
                onChange={(e) => set("content", e.target.value)}
                rows={20}
                placeholder={"# Getting started\n\nWrite your page here. Markdown works: **bold**, lists, `code` and [links](https://example.com)."}
                className="min-h-[380px] border-white/15 bg-white/[0.04] font-mono text-xs leading-relaxed text-[#f4f1e6]"
              />
            ) : (
              <div className="min-h-[380px] rounded-md border border-white/15 bg-black/30 p-5">
                {form.content ? (
                  <PageContent content={form.content} />
                ) : (
                  <p className="text-sm text-white/35">Nothing to preview yet.</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="slug" className="text-xs text-white/60">
              URL
            </Label>
            <div className="flex items-center gap-1 rounded-md border border-white/15 bg-white/[0.04] px-3">
              <span className="font-mono text-xs text-white/35">/</span>
              <input
                id="slug"
                value={form.slug}
                onChange={(e) => set("slug", e.target.value)}
                placeholder="docs"
                className="w-full bg-transparent py-2 font-mono text-xs text-[#f4f1e6] outline-none placeholder:text-white/25"
              />
            </div>
            <p className="text-[11px] text-white/30">
              Lowercase letters, numbers and dashes. Leave blank to build it from the title.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="summary" className="text-xs text-white/60">
              Short description
            </Label>
            <Textarea
              id="summary"
              value={form.summary}
              onChange={(e) => set("summary", e.target.value)}
              rows={3}
              placeholder="Shown under the title and in search results."
              className="border-white/15 bg-white/[0.04] text-sm text-[#f4f1e6]"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-md border border-white/10 bg-white/[0.02] p-3">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => set("published", e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#8ec94a]"
            />
            <span>
              <span className="block text-xs text-white/75">Published</span>
              <span className="block text-[11px] text-white/35">
                Unpublished pages are only visible to admins.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-md border border-white/10 bg-white/[0.02] p-3">
            <input
              type="checkbox"
              checked={form.show_in_nav}
              onChange={(e) => set("show_in_nav", e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#8ec94a]"
            />
            <span>
              <span className="block text-xs text-white/75">Show in menu</span>
              <span className="block text-[11px] text-white/35">
                Adds a link in the home page header and footer.
              </span>
            </span>
          </label>

          {form.slug ? (
            <a
              href={`/${form.slug}`}
              target="_blank"
              rel="noreferrer"
              className="block truncate rounded-md border border-white/10 px-3 py-2 font-mono text-[11px] text-[#a8cf7a] hover:border-[#8ec94a]/40"
            >
              /{form.slug}
            </a>
          ) : null}

          {error ? (
            <p className="rounded-md border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs text-red-200">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </form>
  );
}