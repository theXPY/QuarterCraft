import { Hammer, X } from "lucide-react";
import { itemName } from "./blocks";
import { CRAFTING_RECIPES, STORY_RECIPES } from "./recipes";

export default function CraftingPanel({
  station,
  inventory,
  icons,
  canCraft,
  onCraft,
  onClose,
  storyMode = false,
}) {
  const isTable = station === "table";
  const recipes = [
    ...CRAFTING_RECIPES.filter((recipe) => recipe.station === "hand" || isTable),
    ...(storyMode && isTable ? STORY_RECIPES : []),
  ];
  const countFor = (id) =>
    inventory.reduce((total, slot) => total + (slot?.id === id ? slot.count : 0), 0);

  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-[#080a07]/75 px-4 py-6 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="crafting-title"
        className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#a8cf7a]/25 bg-[#11160f] text-[#f4f1e6] shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg border border-[#a8cf7a]/20 bg-[#a8cf7a]/10 text-[#b8df8a]">
              <Hammer className="h-5 w-5" />
            </span>
            <div>
              <p className="font-pixel text-[9px] uppercase tracking-[0.18em] text-[#a8cf7a]">
                {storyMode && isTable
                  ? "Workbench · valley recipes"
                  : isTable
                    ? "Workbench · tool recipes"
                    : "Pocket crafting · basic recipes"}
              </p>
              <h2 id="crafting-title" className="mt-1 text-lg font-semibold">
                {isTable ? "Crafting Table" : "Crafting"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 text-xs text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <span>Close</span>
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="overflow-y-auto px-5 py-4 sm:px-7">
          <div className="mb-5">
            <h3 className="mb-2 font-pixel text-[9px] uppercase tracking-[0.15em] text-white/45">
              Inventory
            </h3>
            <div className="flex min-h-14 flex-wrap gap-2 rounded-xl border border-white/10 bg-black/20 p-2">
              {inventory.some(Boolean) ? (
                inventory.map(
                  (slot, index) =>
                    slot && (
                      <div
                        key={`${slot.id}-${index}`}
                        className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5"
                      >
                        <img
                          src={icons[slot.id]}
                          alt=""
                          className="h-6 w-6 object-contain"
                          style={{ imageRendering: "pixelated" }}
                        />
                        <span className="text-xs text-white/80">
                          {itemName(slot.id)}
                          {slot.durability != null
                            ? ` · ${slot.durability}/${slot.maxDurability}`
                            : ` · ${slot.count}`}
                        </span>
                      </div>
                    ),
                )
              ) : (
                <p className="self-center px-2 text-sm text-white/40">
                  Mine a tree or stone to gather crafting materials.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="mb-2 font-pixel text-[9px] uppercase tracking-[0.15em] text-white/45">
              Recipes
            </h3>
            {recipes.map((recipe) => {
              const ready = canCraft(recipe.id);
              return (
                <article
                  key={recipe.id}
                  className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.035] p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-white/10 bg-black/25">
                      <img
                        src={icons[recipe.output.id]}
                        alt=""
                        className="h-8 w-8 object-contain"
                        style={{ imageRendering: "pixelated" }}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium">{recipe.name}</p>
                      <p className="mt-1 text-xs text-white/45">
                        {recipe.ingredients
                          .map(
                            (ingredient) =>
                              `${ingredient.count}× ${itemName(ingredient.id)} (${countFor(ingredient.id)})`,
                          )
                          .join(" · ")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="text-xs text-white/55">
                      Makes {recipe.output.count}
                    </span>
                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => onCraft(recipe.id)}
                      className="min-w-24 rounded-lg bg-[#8ec94a] px-4 py-2 text-xs font-bold text-[#10170a] transition hover:bg-[#a8dc65] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/30"
                    >
                      Craft
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="mt-4 text-center text-xs text-white/35">
            {isTable
              ? storyMode
                ? "The Resonance Lantern can awaken the cairn."
                : "A wooden pickaxe speeds up mining stone and cobblestone."
              : "Craft a table from planks, then place and right-click it for tools."}
          </p>
        </div>
      </section>
    </div>
  );
}
