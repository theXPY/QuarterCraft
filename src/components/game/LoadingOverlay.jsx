import { Loader2 } from "lucide-react";

export default function LoadingOverlay({ progress }) {
  const pct = Math.round((progress || 0) * 100);
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-6 bg-[#080a07] px-6">
      <div className="flex items-center gap-3 text-[#a8cf7a]">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="font-pixel text-[11px] tracking-[0.2em]">GENERATING TERRAIN</span>
      </div>
      <div className="h-1.5 w-64 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-[#8ec94a] transition-all duration-300"
          style={{ width: `${Math.max(4, pct)}%` }}
        />
      </div>
      <p className="font-pixel text-[9px] tracking-[0.25em] text-white/30">{pct}%</p>
    </div>
  );
}