import { PackageOpen, X } from "lucide-react";
import { itemName } from "./blocks";

export default function InventoryPanel({ inventory, icons, onMove, onClose }) {
  return (
    <div
      className="absolute inset-0 z-40 grid place-items-center bg-[#080a07]/75 px-4 py-6 backdrop-blur-sm"
      onMouseDown={(event) => event.stopPropagation()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Inventory"
        className="w-full max-w-lg rounded-2xl border border-[#a8cf7a]/25 bg-[#11160f] p-5 text-[#f4f1e6] shadow-2xl"
      >
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <PackageOpen className="h-5 w-5 text-[#a8cf7a]" />
            <h2 className="font-pixel text-[12px] tracking-wide">BACKPACK</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/5 text-white/70 hover:bg-white/10"
            aria-label="Close inventory"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="mt-5 grid grid-cols-9 gap-1.5 sm:grid-cols-9">
          {inventory.map((slot, index) => (
            <button
              key={index}
              type="button"
              draggable={!!slot}
              title={
                slot
                  ? `${itemName(slot.id)}${slot.durability != null ? ` · ${slot.durability}/${slot.maxDurability} durability` : ` · ${slot.count}`}`
                  : `Empty slot ${index + 1}`
              }
              onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventPropagation();
                const from = Number(event.dataTransfer.getData("text/plain"));
                if (Number.isInteger(from)) onMove(from, index);
              }}
              onClick={() => {
                if (slot) document.querySelector(`[aria-label="Close inventory"]`)?.focus();
              }}
              className="relative aspect-square rounded-md border-2 border-[#4a4a42] bg-[#77775f]/20 hover:border-[#a8cf7a]/70"
            >
              {slot && (
                <>
                  <img
                    src={icons[slot.id]}
                    alt=""
                    draggable={false}
                    className="absolute inset-1.5 h-[calc(100%-12px)] w-[calc(100%-12px)] object-contain"
                    style={{ imageRendering: "pixelated" }}
                  />
                  {slot.count != null && (
                    <span className="absolute bottom-0 right-1 font-pixel text-[9px] text-white drop-shadow-[0_1px_0_#000]">
                      {slot.count}
                    </span>
                  )}
                  {slot.durability != null && (
                    <span className="absolute inset-x-1 bottom-1 h-1 overflow-hidden rounded-sm bg-black/70">
                      <span
                        className="block h-full bg-[#8ec94a]"
                        style={{ width: `${(slot.durability / slot.maxDurability) * 100}%` }}
                      />
                    </span>
                  )}
                </>
              )}
            </button>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-white/35">
          Drag stacks between slots · the first 10 slots are shown in the hotbar
        </p>
      </section>
    </div>
  );
}
