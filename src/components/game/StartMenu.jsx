import { Link } from "@tanstack/react-router";
import { BookOpen, Check, Download, MousePointer2, RefreshCw, Sparkles, Sword, Trash2, Upload, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { SKINS } from "./skins";
import SkinPreview from "./SkinPreview";

const MODES = [
  {
    id: "survival",
    name: "Survival",
    icon: Sword,
    tagline: "Mine by hand, collect available drops, and outlast the night.",
    bullets: [
      "Mine blocks to collect their available drops",
      "Craft planks, sticks and a crafting table",
      "Make wooden and stone pickaxes for faster stone mining",
      "Find coal and iron ore in caves and underground stone",
      "Craft stronger iron tools and encounter sheep or night zombies",
      "Health, hunger, drowning and fall damage",
      "Zombies hunt you once the sun goes down",
    ],
  },
  {
    id: "creative",
    name: "Creative",
    icon: Sparkles,
    tagline: "Unlimited blocks, instant mining, free flight.",
    bullets: [
      "Block palette includes ores, glass, snow, gravel and story materials",
      "Break regular blocks instantly; bedrock is unbreakable",
      "Double tap space to fly",
    ],
  },
  {
    id: "story",
    name: "Story",
    icon: BookOpen,
    tagline: "Explore a changing valley, craft a resonance lantern, and choose its future.",
    bullets: [
      "Meet Tavi and investigate the silent river",
      "Mine an Echo Crystal and craft at the camp workbench",
      "Make a lasting choice that reshapes the cairn",
    ],
  },
];

const CONTROLS = {
  survival: [
    ["W A S D", "Move"],
    ["Space", "Jump"],
    ["Left click", "Mine / attack"],
    ["Right click", "Place / eat"],
    ["C", "Craft"],
    ["1 – 0 + V", "Hotbar"],
    ["Esc", "Pause"],
  ],
  creative: [
    ["W A S D", "Move"],
    ["Space", "Jump"],
    ["Space ×2", "Fly"],
    ["Left click", "Break"],
    ["Right click", "Place"],
    ["1 – 0 + V", "Hotbar"],
  ],
  story: [
    ["W A S D", "Move"],
    ["Space", "Jump"],
    ["Left click", "Mine / attack"],
    ["Right click", "Use / place"],
    ["E", "Talk / interact"],
    ["C", "Craft"],
    ["1 – 0 + V", "Hotbar"],
  ],
};

export default function StartMenu({
  mode,
  skin,
  seed,
  onMode,
  onSkin,
  onPlay,
  onNewWorld,
  onExportWorld,
  onImportWorld,
  worldName,
  worldRecords,
  onWorldName,
  onLoadWorld,
  onDeleteWorld,
  sfxEnabled,
  onSfxEnabled,
}) {
  const controls = CONTROLS[mode] || CONTROLS.creative;
  const active = MODES.find((m) => m.id === mode) || MODES[0];

  return (
    <div className="absolute inset-0 z-20 overflow-y-auto bg-[#080a07]/85 px-5 py-8 backdrop-blur-[3px]">
      <div className="mx-auto w-full max-w-3xl">
        <div className="rounded-2xl border border-white/10 bg-[#0f120d]/95 p-6 shadow-2xl sm:p-8">
          <p className="font-pixel text-[10px] tracking-[0.25em] text-[#a8cf7a]">WORLD READY</p>
          <h1 className="mt-2 font-pixel text-2xl tracking-tight text-[#f4f1e6]">QUARTERCRAFT</h1>
          <p className="mt-1 text-xs text-white/35">Seed {seed}</p>
          {mode !== "story" && (
            <label className="mt-4 block">
              <span className="mb-1 block text-[9px] uppercase tracking-[0.18em] text-white/35">World name</span>
              <input
                value={worldName}
                onChange={(event) => onWorldName(event.target.value)}
                maxLength={32}
                className="w-full rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-sm text-white outline-none transition focus:border-[#a8cf7a]/60"
              />
            </label>
          )}

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-white/35">Game mode</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onMode(m.id)}
                    className={cn(
                      "rounded-xl border p-4 text-left transition-colors",
                      mode === m.id
                        ? "border-[#8ec94a]/70 bg-[#8ec94a]/10"
                        : "border-white/10 bg-white/[0.02] hover:border-white/25",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <m.icon
                        className={cn("h-4 w-4", mode === m.id ? "text-[#a8cf7a]" : "text-white/45")}
                      />
                      <span className="font-pixel text-[11px] tracking-wide text-[#f4f1e6]">
                        {m.name.toUpperCase()}
                      </span>
                      {mode === m.id && <Check className="ml-auto h-4 w-4 text-[#8ec94a]" />}
                    </span>
                    <span className="mt-2 block text-[11px] leading-relaxed text-white/45">
                      {m.tagline}
                    </span>
                  </button>
                ))}
              </div>
              <ul className="mt-3 space-y-1">
                {active.bullets.map((bullet) => (
                  <li key={bullet} className="flex gap-2 text-[11px] text-white/40">
                    <span className="text-[#8ec94a]">·</span>
                    {bullet}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-white/35">Skin</p>
              <div className="mt-2 flex gap-3">
                <div className="w-24 shrink-0 rounded-xl border border-white/10 bg-black/30">
                  <SkinPreview skinId={skin} />
                </div>
                <div className="grid flex-1 grid-cols-3 gap-2">
                  {SKINS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onSkin(s.id)}
                      className={cn(
                        "rounded-lg border p-2 transition-colors",
                        skin === s.id
                          ? "border-[#8ec94a]/70 bg-[#8ec94a]/10"
                          : "border-white/10 bg-white/[0.02] hover:border-white/25",
                      )}
                    >
                      <span
                        className="mx-auto block h-6 w-6 rounded-sm border border-black/30"
                        style={{
                          background: `linear-gradient(160deg, ${s.shirt} 0%, ${s.shirt} 58%, ${s.pants} 58%, ${s.pants} 100%)`,
                        }}
                      />
                      <span className="mt-1.5 block truncate text-[9px] uppercase tracking-wide text-white/50">
                        {s.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onPlay}
            className="mt-7 flex w-full items-center justify-center gap-2 rounded-md bg-[#8ec94a] px-5 py-3.5 font-pixel text-[12px] tracking-wide text-[#0b0d09] shadow-[0_4px_0_#5e8f2c] transition-transform active:translate-y-0.5 active:shadow-[0_1px_0_#5e8f2c]"
          >
            <MousePointer2 className="h-4 w-4" />
            CLICK TO PLAY
          </button>

          <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-2">
            {controls.map(([key, label]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-2 border-b border-white/5 pb-1.5"
              >
                <span className="text-[11px] text-white/45">{label}</span>
                <span className="font-pixel text-[8px] text-white/70">{key}</span>
              </div>
            ))}
          </div>

          {worldRecords?.length > 0 && mode !== "story" && (
            <div className="mt-5">
              <p className="mb-2 text-[9px] uppercase tracking-[0.18em] text-white/35">Saved worlds</p>
              <div className="max-h-28 space-y-1 overflow-y-auto pr-1">
                {worldRecords
                  .filter((record) => record.mode === mode)
                  .map((record) => (
                    <div
                      key={record.id}
                      className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.025] px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => onLoadWorld(record)}
                        className="min-w-0 flex-1 text-left text-xs text-white/65 hover:text-white"
                      >
                        <span className="block truncate">{record.name}</span>
                        <span className="block font-pixel text-[7px] text-white/30">Seed {record.seed}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteWorld(record)}
                        className="grid h-7 w-7 place-items-center rounded-md text-white/35 hover:bg-red-400/10 hover:text-red-300"
                        aria-label={`Delete ${record.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between text-[11px]">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onSfxEnabled(!sfxEnabled)}
                className="inline-flex items-center gap-1.5 text-white/40 transition-colors hover:text-white/70"
              >
                {sfxEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                Sound {sfxEnabled ? "on" : "off"}
              </button>
              <button
                type="button"
                onClick={onNewWorld}
                className="inline-flex items-center gap-1.5 text-white/40 transition-colors hover:text-white/70"
              >
                <RefreshCw className="h-3 w-3" /> {mode === "story" ? "Restart chapter" : "New world"}
              </button>
              <button
                type="button"
                onClick={onExportWorld}
                className="inline-flex items-center gap-1.5 text-white/40 transition-colors hover:text-white/70"
              >
                <Download className="h-3 w-3" /> Export save
              </button>
              <button
                type="button"
                onClick={onImportWorld}
                className="inline-flex items-center gap-1.5 text-white/40 transition-colors hover:text-white/70"
              >
                <Upload className="h-3 w-3" /> Import save
              </button>
            </div>
            <Link to="/" className="text-white/40 transition-colors hover:text-white/70">
              Back to title
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}