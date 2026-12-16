import {
  CRAFTING_TABLE,
  ECHO_SHARD,
  IRON_PICKAXE,
  RAW_IRON,
  RESONANCE_LANTERN,
  STICK,
  STONE_PICKAXE,
  WOODEN_PICKAXE,
} from "./blocks";

export const CRAFTING_RECIPES = [
  {
    id: "oak-planks",
    name: "Oak Planks",
    station: "hand",
    ingredients: [{ id: 6, count: 1 }],
    output: { id: 8, count: 4 },
  },
  {
    id: "sticks",
    name: "Sticks",
    station: "hand",
    ingredients: [{ id: 8, count: 2 }],
    output: { id: STICK, count: 4 },
  },
  {
    id: "crafting-table",
    name: "Crafting Table",
    station: "hand",
    ingredients: [{ id: 8, count: 4 }],
    output: { id: CRAFTING_TABLE, count: 1 },
  },
  {
    id: "wooden-pickaxe",
    name: "Wooden Pickaxe",
    station: "table",
    ingredients: [
      { id: 8, count: 3 },
      { id: STICK, count: 2 },
    ],
    output: { id: WOODEN_PICKAXE, count: 1 },
  },
  {
    id: "stone-pickaxe",
    name: "Stone Pickaxe",
    station: "table",
    ingredients: [
      { id: 4, count: 3 },
      { id: STICK, count: 2 },
    ],
    output: { id: STONE_PICKAXE, count: 1 },
  },
  {
    id: "iron-pickaxe",
    name: "Iron Pickaxe",
    station: "table",
    ingredients: [
      { id: RAW_IRON, count: 3 },
      { id: STICK, count: 2 },
    ],
    output: { id: IRON_PICKAXE, count: 1 },
  },
];

export const STORY_RECIPES = [
  {
    id: "resonance-lantern",
    name: "Resonance Lantern",
    station: "table",
    storyOnly: true,
    ingredients: [
      { id: ECHO_SHARD, count: 1 },
      { id: 8, count: 2 },
      { id: STICK, count: 1 },
    ],
    output: { id: RESONANCE_LANTERN, count: 1 },
  },
];
