import { Drumstick, Droplets, Heart } from "lucide-react";

function Bar({ value, max, Icon, color }) {
  const total = Math.round(max / 2);
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: total }).map((_, i) => {
        const fill = Math.max(0, Math.min(1, (value - i * 2) / 2));
        return (
          <div key={i} className="relative h-4 w-4">
            <Icon className="absolute inset-0 h-4 w-4 text-black/70" fill="currentColor" strokeWidth={0} />
            <div className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Icon className={color} fill="currentColor" strokeWidth={0} />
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

      <div className="absolute right-4 top-4 flex flex-col items-end gap-1 font-pixel text-[9px] text-white/70">
        <span className="rounded bg-black/35 px-2 py-1 backdrop-blur-sm">
          ZOMBIES SLAIN {hud.kills}
        </span>
        {hud.night > 0.35 && (
          <span className="rounded bg-[#1b2a5e]/85 px-2 py-1 text-[#a9c2ff]">NIGHTFALL</span>
        )}
      </div>

      {hud.mining > 0 && (
        <div className="absolute left-1/2 top-1/2 mt-7 h-1 w-16 -translate-x-1/2 overflow-hidden rounded-full bg-black/50">
          <div className="h-full bg-[#f4f1e6]" style={{ width: `${hud.mining * 100}%` }} />
        </div>
      )}

      <div className="absolute inset-x-0 bottom-[106px] flex flex-col items-center gap-1.5">
        {hud.breath < hud.maxBreath && (
          <div className="flex items-center gap-1">
            <Droplets className="h-3 w-3 text-[#7fc4ff]" />
            <div className="h-1 w-20 overflow-hidden rounded-full bg-black/45">
              <div
                className="h-full bg-[#7fc4ff]"
                style={{ width: `${(hud.breath / hud.maxBreath) * 100}%` }}
              />
            </div>
          </div>
        )}
        <div className="flex w-full max-w-md items-end justify-between px-1">
          <Bar value={hud.health} max={hud.maxHealth} Icon={Heart} color="text-[#e0524a]" />
          <Bar value={hud.hunger} max={hud.maxHunger} Icon={Drumstick} color="text-[#d59a4a]" />
        </div>
      </div>
    </div>
  );
}