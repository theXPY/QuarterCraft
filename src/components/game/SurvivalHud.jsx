import { Drumstick, Droplets, Heart } from "lucide-react";

function Bar({ value, max, Icon, color }) {
  const total = Math.round(max / 2);
  return (
    <div className="flex gap-0 sm:gap-0.5">
      {Array.from({ length: total }).map((_, i) => {
        const fill = Math.max(0, Math.min(1, (value - i * 2) / 2));
        return (
          <div key={i} className="relative h-3 w-3 sm:h-4 sm:w-4">
            <Icon className="absolute inset-0 h-3 w-3 text-black/70 sm:h-4 sm:w-4" fill="currentColor" strokeWidth={0} />
            <div className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Icon className={`${color} h-3 w-3 sm:h-4 sm:w-4`} fill="currentColor" strokeWidth={0} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function SurvivalHud({ hud }) {
  if (!hud) return null;
  const flash = Math.min(1, hud.flash || 0);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {hud.night > 0.02 && (
        <div className="absolute inset-0 bg-[#0a1230]" style={{ opacity: hud.night * 0.34 }} />
      )}
      <div className="absolute inset-0 bg-[#8c1c1c]" style={{ opacity: flash * 0.32 }} />

      <div className="absolute right-3 top-3 flex flex-col items-end gap-1.5 font-pixel text-[9px] text-white/75 sm:right-4 sm:top-4">
        <span className="rounded-md border border-white/10 bg-[#07100d]/75 px-2.5 py-1.5 shadow-lg backdrop-blur-md">
          ZOMBIES SLAIN {hud.kills}
        </span>
        {hud.night > 0.35 && (
          <span className="animate-pulse rounded-md border border-indigo-200/20 bg-[#1b2a5e]/85 px-2.5 py-1.5 text-[#c5d5ff] shadow-lg">
            NIGHTFALL
          </span>
        )}
      </div>

      {hud.mining > 0 && (
        <div className="absolute left-1/2 top-1/2 mt-7 h-1.5 w-20 -translate-x-1/2 overflow-hidden rounded-full border border-white/15 bg-black/65 shadow-lg">
          <div className="h-full rounded-full bg-gradient-to-r from-[#a8cf7a] to-[#f4f1e6]" style={{ width: `${hud.mining * 100}%` }} />
        </div>
      )}

      <div className="absolute inset-x-0 bottom-[88px] flex flex-col items-center gap-1.5 sm:bottom-[106px]">
        {hud.breath < hud.maxBreath && (
          <div className="flex items-center gap-1">
            <Droplets className="h-3 w-3 text-[#7fc4ff]" />
            <div className="h-1.5 w-24 overflow-hidden rounded-full border border-white/10 bg-black/55 shadow">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#438bd2] to-[#a7e6ff]"
                style={{ width: `${(hud.breath / hud.maxBreath) * 100}%` }}
              />
            </div>
          </div>
        )}
        <div className="flex w-fit max-w-[calc(100vw-2rem)] items-end justify-between gap-5 rounded-xl border border-white/10 bg-gradient-to-b from-black/50 to-black/75 px-3 py-2 shadow-xl backdrop-blur-md sm:w-full sm:max-w-md sm:gap-8">
          <Bar value={hud.health} max={hud.maxHealth} Icon={Heart} color="text-[#e0524a]" />
          <Bar value={hud.hunger} max={hud.maxHunger} Icon={Drumstick} color="text-[#d59a4a]" />
        </div>
      </div>
    </div>
  );
}