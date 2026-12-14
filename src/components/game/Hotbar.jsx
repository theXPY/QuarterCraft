import { cn } from "@/lib/utils";
import { HOTBAR_KEYS } from "./blocks";

export default function Hotbar({ slots, icons, selected, onSelect }) {
  return (
    <div className="pointer-events-auto flex items-center gap-1 border-2 border-black/75 bg-[#1c1c1c]/85 p-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)]">
      {slots.map((slot, index) => {
        const active = index === selected;
        return (
          <button
            key={index}
            type="button"
            onClick={() => onSelect(index)}
            className={cn(
              "relative h-8 w-8 overflow-hidden border-2 border-[#5b5b5b] bg-[#8b8b8b]/20 transition-colors sm:h-11 sm:w-11 lg:h-12 lg:w-12",
              active
                ? "border-white bg-white/15 shadow-[0_0_0_2px_rgba(0,0,0,0.85)]"
                : "hover:border-[#b9b9b9]",
              !slot && "border-[#3a3a3a]",
            )}
          >
            {slot && (
              <img
                src={icons[slot.id]}
                alt=""
                draggable={false}
                className="absolute inset-1.5 h-[calc(100%-12px)] w-[calc(100%-12px)] object-contain"
                style={{ imageRendering: "pixelated" }}
              />
            )}
            {slot && slot.count != null && (
              <span className="absolute bottom-0 right-1 font-pixel text-[10px] leading-none text-white drop-shadow-[0_1px_0_#000]">
                {slot.count}
              </span>
            )}
            <span className="absolute left-0.5 top-0 font-pixel text-[8px] leading-none text-white/45">
              {HOTBAR_KEYS[index]}
            </span>
          </button>
        );
      })}
    </div>
  );
}