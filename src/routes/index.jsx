import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Pickaxe, Blocks, Mountain, ArrowRight, MousePointerClick } from "lucide-react";
import { Image } from "@/components/ui/image";
import { listNavPages } from "@/lib/sitePages";

const HERO =
  "https://media.base44.com/images/public/6b1cce428619fca04d48edb1/fb57a1d3f11ec167e6912461505667f7_generated_image.png";

export const Route = createFileRoute("/")({
  loader: () => listNavPages(),
  head: () => ({
    meta: [
      { title: "QuarterCraft — a voxel sandbox in your browser" },
      {
        name: "description",
        content:
          "Mine, build and explore an endless block world. A first-person voxel sandbox that runs right in your browser.",
      },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Silkscreen:wght@400;700&family=Space+Grotesk:wght@300;400;500;600;700&display=swap",
      },
    ],
  }),
  component: Home,
});

const CONTROLS = [
  { keys: ["W", "A", "S", "D"], label: "Walk" },
  { keys: ["Space"], label: "Jump" },
  { keys: ["Space", "×2"], label: "Fly" },
  { keys: ["Shift"], label: "Sneak" },
  { keys: ["W", "×2"], label: "Sprint" },
  { keys: ["Left click"], label: "Mine block" },
  { keys: ["Right click"], label: "Place block" },
  { keys: ["1 – 0"], label: "Choose block" },
];

const PILLARS = [
  {
    icon: Pickaxe,
    title: "Dig",
    body: "Break any block in the world. Grass, stone, sand, wood — it all comes apart in your hands.",
  },
  {
    icon: Blocks,
    title: "Build",
    body: "Place ten block types from your hotbar. Stack a tower, carve a cave, raise a house.",
  },
  {
    icon: Mountain,
    title: "Explore",
    body: "Hills, beaches, forests and snow-capped peaks, generated fresh every time you start.",
  },
];

function Home() {
  const navPages = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-[#0b0d09] text-[#f4f1e6] font-body selection:bg-[#8ec94a] selection:text-[#0b0d09]">
      {/* Hero */}
      <section className="relative min-h-[92vh] w-full overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src={HERO}
            alt="A blocky voxel island with cube trees at golden hour"
            className="h-full w-full"
            fittingType="fill"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d09] via-[#0b0d09]/70 to-[#0b0d09]/20" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,rgba(142,201,74,0.16),transparent_55%)]" />

        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-6">
          <Link to="/" className="font-pixel text-[12px] tracking-[0.14em] text-[#f4f1e6]">
            QUARTERCRAFT
          </Link>
          <nav className="flex items-center gap-5">
            {navPages.map((p) => (
              <Link
                key={p.slug}
                to="/$slug"
                params={{ slug: p.slug }}
                className="text-[11px] uppercase tracking-[0.18em] text-white/50 transition-colors hover:text-white"
              >
                {p.title}
              </Link>
            ))}
            <Link
              to="/play"
              className="rounded-full border border-white/15 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-white/70 transition-colors hover:border-[#8ec94a]/50 hover:text-[#a8cf7a]"
            >
              Play
            </Link>
          </nav>
        </header>

        <div className="relative z-10 mx-auto flex min-h-[74vh] w-full max-w-6xl flex-col justify-end px-6 pb-16">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-5 flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-[#a8cf7a]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#8ec94a]" />
            A first-person voxel sandbox
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.05 }}
            className="font-pixel text-[9.5vw] leading-[0.9] tracking-[-0.02em] sm:text-5xl md:text-6xl lg:text-[74px]"
            style={{ textShadow: "0 6px 0 rgba(0,0,0,0.35)" }}
          >
            QUARTER
            <span className="text-[#8ec94a]">CRAFT</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12 }}
            className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg"
          >
            A whole world made of cubes, generated the moment you press play. Mine it, build on it,
            and wander until the sun goes down.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <Link
              to="/play"
              className="group inline-flex items-center gap-3 rounded-md bg-[#8ec94a] px-7 py-4 font-pixel text-[13px] tracking-wide text-[#0b0d09] shadow-[0_6px_0_#5e8f2c] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9bd957] hover:shadow-[0_8px_0_#5e8f2c] active:translate-y-1 active:shadow-[0_2px_0_#5e8f2c]"
            >
              PLAY NOW
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <a
              href="#how"
              className="inline-flex items-center gap-2 rounded-md border border-white/20 px-6 py-4 text-sm font-medium text-white/80 transition-colors hover:border-white/40 hover:text-white"
            >
              <MousePointerClick className="h-4 w-4" />
              How to play
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.2em] text-white/35"
          >
            <span>No download</span>
            <span className="h-3 w-px bg-white/20" />
            <span>Keyboard + mouse</span>
            <span className="h-3 w-px bg-white/20" />
            <span>Runs in your tab</span>
          </motion.div>
        </div>
      </section>

      {/* Pillars */}
      <section className="mx-auto w-full max-w-6xl px-6 py-16">
        <div className="grid gap-4 md:grid-cols-3">
          {PILLARS.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="group rounded-xl border border-white/10 bg-white/[0.03] p-6 transition-colors hover:border-[#8ec94a]/40 hover:bg-white/[0.05]"
            >
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-lg bg-[#8ec94a]/12 text-[#8ec94a] transition-transform duration-300 group-hover:scale-105">
                <p.icon className="h-5 w-5" />
              </div>
              <h2 className="font-pixel text-[13px] tracking-wide text-[#f4f1e6]">{p.title.toUpperCase()}</h2>
              <p className="mt-3 text-sm leading-relaxed text-white/55">{p.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How to play */}
      <section id="how" className="mx-auto w-full max-w-6xl px-6 pb-24">
        <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.05] to-transparent p-8 sm:p-10">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-[#a8cf7a]">Controls</p>
              <h2 className="mt-3 font-pixel text-xl tracking-wide sm:text-2xl">HOW TO PLAY</h2>
            </div>
            <p className="max-w-sm text-sm text-white/50">
              Click the world to grab the mouse. Everything else works like you'd expect.
            </p>
          </div>

          <div className="mt-8 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
            {CONTROLS.map((c) => (
              <div
                key={c.label}
                className="flex items-center justify-between gap-3 border-b border-white/8 pb-3"
              >
                <span className="text-sm text-white/60">{c.label}</span>
                <span className="flex gap-1">
                  {c.keys.map((k) => (
                    <kbd
                      key={k}
                      className="rounded border border-white/15 bg-white/[0.06] px-2 py-1 font-pixel text-[9px] tracking-wide text-white/75"
                    >
                      {k}
                    </kbd>
                  ))}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-white/35">Your world is generated on your device each time you play.</p>
            <Link
              to="/play"
              className="inline-flex items-center gap-2 rounded-md border border-[#8ec94a]/50 px-5 py-3 text-sm font-medium text-[#a8cf7a] transition-colors hover:bg-[#8ec94a]/10"
            >
              Enter the world
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/8 px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-[11px] uppercase tracking-[0.22em] text-white/25 sm:flex-row">
          <span className="font-pixel text-[10px]">QUARTERCRAFT</span>
          <div className="flex items-center gap-5">
            {navPages.map((p) => (
              <Link
                key={p.slug}
                to="/$slug"
                params={{ slug: p.slug }}
                className="transition-colors hover:text-white/60"
              >
                {p.title}
              </Link>
            ))}
            <Link to="/admin" className="transition-colors hover:text-white/60">
              Admin
            </Link>
          </div>
          <span>An original voxel sandbox</span>
        </div>
      </footer>
    </div>
  );
}