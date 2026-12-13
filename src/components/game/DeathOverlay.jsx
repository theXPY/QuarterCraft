import { Link } from "@tanstack/react-router";
import { Skull } from "lucide-react";

export default function DeathOverlay({ hud, onRespawn }) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#1a0707]/85 px-6 backdrop-blur-[3px]">
      <div className="w-full max-w-sm rounded-2xl border border-[#e0524a]/30 bg-[#120b0b]/95 p-7 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#e0524a]/15 text-[#e0524a]">
          <Skull className="h-6 w-6" />
        </div>
        <h2 className="font-pixel text-lg tracking-wide text-[#f4f1e6]">YOU DIED</h2>
        <p className="mt-2 text-sm text-white/45">The world goes on without you.</p>
        <p className="mt-4 font-pixel text-[10px] tracking-[0.2em] text-white/40">
          ZOMBIES SLAIN {hud?.kills ?? 0}
        </p>
        <button
          type="button"
          onClick={onRespawn}
          className="mt-6 w-full rounded-md bg-[#8ec94a] px-5 py-3.5 font-pixel text-[12px] tracking-wide text-[#0b0d09] shadow-[0_4px_0_#5e8f2c] transition-transform active:translate-y-0.5 active:shadow-[0_1px_0_#5e8f2c]"
        >
          RESPAWN
        </button>
        <Link to="/" className="mt-4 block text-[11px] text-white/40 transition-colors hover:text-white/70">
          Back to title
        </Link>
      </div>
    </div>
  );
}