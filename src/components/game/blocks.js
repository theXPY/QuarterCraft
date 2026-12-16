export const AIR = 0;
export const ECHO_CRYSTAL = 16;
export const ROOTED_BEACON = 17;
export const WILD_BEACON = 18;
export const COAL_ORE = 19;
export const IRON_ORE = 20;

// Tile indices into the 5x5 texture atlas built in textures.js
export const BLOCKS = {
  0: { name: "Air", solid: false },
  1: { name: "Grass Block", tiles: { top: 0, side: 1, bottom: 2 }, solid: true },
  2: { name: "Dirt", tiles: { top: 2, side: 2, bottom: 2 }, solid: true },
  3: { name: "Stone", tiles: { top: 3, side: 3, bottom: 3 }, solid: true },
  4: { name: "Cobblestone", tiles: { top: 4, side: 4, bottom: 4 }, solid: true },
  5: { name: "Sand", tiles: { top: 5, side: 5, bottom: 5 }, solid: true },
  6: { name: "Oak Log", tiles: { top: 7, side: 6, bottom: 7 }, solid: true },
  7: { name: "Oak Leaves", tiles: { top: 8, side: 8, bottom: 8 }, solid: true, render: "leaves" },
  8: { name: "Oak Planks", tiles: { top: 9, side: 9, bottom: 9 }, solid: true },
  9: {
    name: "Water",
    tiles: { top: 10, side: 10, bottom: 10 },
    solid: false,
    liquid: true,
    render: "water",
  },
  10: {
    name: "Glass",
    tiles: { top: 11, side: 11, bottom: 11 },
    solid: true,
    render: "glass",
  },
  11: { name: "Bricks", tiles: { top: 12, side: 12, bottom: 12 }, solid: true },
  12: { name: "Snow Block", tiles: { top: 13, side: 13, bottom: 13 }, solid: true },
  13: { name: "Gravel", tiles: { top: 14, side: 14, bottom: 14 }, solid: true },
  14: {
    name: "Bedrock",
    tiles: { top: 15, side: 15, bottom: 15 },
    solid: true,
    unbreakable: true,
  },
  15: {
    name: "Crafting Table",
    tiles: { top: 16, side: 17, bottom: 9 },
    solid: true,
    craftingStation: true,
  },
  [ECHO_CRYSTAL]: {
    name: "Echo Crystal",
    tiles: { top: 18, side: 18, bottom: 18 },
    solid: true,
    render: "glass",
  },
  [ROOTED_BEACON]: {
    name: "Rooted Beacon",
    tiles: { top: 19, side: 19, bottom: 19 },
    solid: true,
  },
  [WILD_BEACON]: {
    name: "Tide Beacon",
    tiles: { top: 20, side: 20, bottom: 20 },
    solid: true,
  },
  [COAL_ORE]: {
    name: "Coal Ore",
    tiles: { top: 21, side: 21, bottom: 21 },
    solid: true,
  },
  [IRON_ORE]: {
    name: "Iron Ore",
    tiles: { top: 22, side: 22, bottom: 22 },
    solid: true,
  },
};

export const HOTBAR = [1, 4, 3, 5, 8, 6, 7, 10, 11, 12, 15];

// Items that are not blocks (kept outside the block id range).
export const APPLE = 100;
export const STICK = 101;
export const WOODEN_PICKAXE = 102;
export const STONE_PICKAXE = 103;
export const ECHO_SHARD = 104;
export const RESONANCE_LANTERN = 105;
export const COAL = 106;
export const RAW_IRON = 107;
export const IRON_PICKAXE = 108;
export const WOOL = 109;
export const RAW_MUTTON = 110;
export const CRAFTING_TABLE = 15;

export const ITEMS = {
  [APPLE]: { name: "Apple", food: 6 },
  [STICK]: { name: "Stick" },
  [WOODEN_PICKAXE]: { name: "Wooden Pickaxe", maxDurability: 59, miningMultiplier: 0.55 },
  [STONE_PICKAXE]: { name: "Stone Pickaxe", maxDurability: 131, miningMultiplier: 0.35 },
  [ECHO_SHARD]: { name: "Echo Shard" },
  [RESONANCE_LANTERN]: { name: "Resonance Lantern" },
  [COAL]: { name: "Coal" },
  [RAW_IRON]: { name: "Raw Iron" },
  [IRON_PICKAXE]: { name: "Iron Pickaxe", maxDurability: 250, miningMultiplier: 0.22 },
  [WOOL]: { name: "Wool" },
  [RAW_MUTTON]: { name: "Raw Mutton", food: 4 },
};

export const PICKAXE_MINEABLE = new Set([3, 4, 11, COAL_ORE, IRON_ORE]);

// Seconds of mining needed per block in survival mode.
export const HARDNESS = {
  1: 0.45,
  2: 0.35,
  3: 0.85,
  4: 0.9,
  5: 0.4,
  6: 0.7,
  7: 0.2,
  8: 0.75,
  10: 0.3,
  11: 1.0,
  12: 0.45,
  13: 0.45,
  [ECHO_CRYSTAL]: 0.6,
  [COAL_ORE]: 0.8,
  [IRON_ORE]: 1.05,
};

export function dropFor(id) {
  if (id === 1) return 2;
  if (id === 3) return 4;
  if (id === 7) return Math.random() < 0.3 ? APPLE : 0;
  if (id === ECHO_CRYSTAL) return ECHO_SHARD;
  if (id === COAL_ORE) return COAL;
  if (id === IRON_ORE) return RAW_IRON;
  return id;
}

export function itemName(id) {
  return BLOCKS[id]?.name || ITEMS[id]?.name || "Item";
}

export const HOTBAR_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "V"];

export function renderLayer(id) {
  const def = BLOCKS[id];
  if (!def) return "opaque";
  return def.render || "opaque";
}

export function isTransparentBlock(id) {
  return id !== 0 && !!BLOCKS[id] && !!BLOCKS[id].render;
}