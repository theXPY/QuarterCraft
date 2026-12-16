import {
  CRAFTING_TABLE,
  ECHO_CRYSTAL,
  ROOTED_BEACON,
  WILD_BEACON,
} from "./blocks";

export const STORY_WORLD_SEED = 407231;
export const STORY_TITLE = "The Hollow Current";
export const STORY_SAVE_KEY = "qc:story:v1";
export const STORY_STAGES = ["meet", "find-crystal", "craft-lantern", "activate-anchor", "complete"];

export function createStorySave(overrides = {}) {
  return {
    version: 1,
    seed: STORY_WORLD_SEED,
    stage: "meet",
    choice: null,
    inventory: [],
    ...overrides,
  };
}

export function sanitizeStorySave(value) {
  if (!value || typeof value !== "object") return createStorySave();
  const stage = STORY_STAGES.includes(value.stage) ? value.stage : "meet";
  const choice = value.choice === "anchor" || value.choice === "release" ? value.choice : null;
  const inventory = Array.isArray(value.inventory)
    ? value.inventory.slice(0, 11).map((slot) => {
        if (!slot || !Number.isInteger(slot.id) || !Number.isInteger(slot.count) || slot.count < 1) {
          return null;
        }
        const saved = { id: slot.id, count: slot.count };
        if (Number.isInteger(slot.durability) && slot.durability >= 0) {
          saved.durability = slot.durability;
          saved.maxDurability = Number.isInteger(slot.maxDurability) ? slot.maxDurability : slot.durability;
        }
        return saved;
      })
    : [];
  return createStorySave({
    seed: STORY_WORLD_SEED,
    stage: choice ? "complete" : stage,
    choice,
    inventory,
  });
}

const CAMP = { x: 64, z: 64 };
const SITE = { x: 78, z: 64, ground: 32 };

export function installStoryWorld(world, save) {
  const edits = [];
  const floorStartX = 61;
  const floorEndX = 81;
  const floorStartZ = 60;
  const floorEndZ = 68;

  for (let x = floorStartX; x <= floorEndX; x++) {
    for (let z = floorStartZ; z <= floorEndZ; z++) {
      const floor = x <= 68 ? 1 : x <= 75 ? 13 : 4;
      edits.push([x, SITE.ground, z, floor]);
      for (let y = SITE.ground + 1; y <= 49; y++) edits.push([x, y, z, 0]);
    }
  }

  for (const [x, z] of [[76, 62], [80, 62], [76, 66], [80, 66]]) {
    edits.push([x, SITE.ground + 1, z, 4], [x, SITE.ground + 2, z, 4]);
  }
  edits.push([SITE.x, SITE.ground + 1, SITE.z, 3]);
  edits.push([SITE.x - 2, SITE.ground + 1, SITE.z, ECHO_CRYSTAL]);
  edits.push(
    [68, SITE.ground + 1, 66, CRAFTING_TABLE],
    [67, SITE.ground + 1, 64, 6],
    [67, SITE.ground + 1, 65, 6],
  );
  world.setMany(edits);

  const site = {
    x: SITE.x,
    y: SITE.ground + 1,
    z: SITE.z,
    crystalX: SITE.x - 2,
    crystalY: SITE.ground + 1,
    crystalZ: SITE.z,
    companionX: CAMP.x + 2.5,
    companionY: SITE.ground + 1,
    companionZ: CAMP.z + 0.5,
    stationX: 68.5,
    stationY: SITE.ground + 1,
    stationZ: 66.5,
  };

  if (["craft-lantern", "activate-anchor", "complete"].includes(save.stage)) {
    world.set(site.crystalX, site.crystalY, site.crystalZ, 0);
  }
  if (save.choice) applyStoryOutcome(world, site, save.choice);
  return site;
}

export function applyStoryOutcome(world, site, choice) {
  const edits = [];
  edits.push([
    site.x,
    site.y,
    site.z,
    choice === "anchor" ? ROOTED_BEACON : WILD_BEACON,
  ]);
  if (choice === "anchor") {
    edits.push(
      [site.x - 1, site.y, site.z + 2, 9],
      [site.x, site.y, site.z + 2, 9],
      [site.x + 1, site.y, site.z + 2, 9],
      [site.x, site.y, site.z + 3, 9],
    );
    for (const [x, z] of [[site.x - 2, site.z + 2], [site.x + 2, site.z + 2]]) {
      edits.push([x, site.y, z, ROOTED_BEACON]);
    }
  } else if (choice === "release") {
    for (let x = site.x - 5; x <= site.x + 2; x++) {
      for (let z = site.z + 2; z <= site.z + 4; z++) {
        edits.push([x, site.y, z, 9]);
      }
    }
    edits.push(
      [site.x - 2, site.y, site.z + 1, WILD_BEACON],
      [site.x + 1, site.y, site.z + 1, WILD_BEACON],
    );
  }
  world.setMany(edits);
}

export function getStoryObjective(stage, choice) {
  if (stage === "meet") return "Speak with Tavi at the trail camp.";
  if (stage === "find-crystal") return "Find and mine the humming Echo Crystal at the cairn.";
  if (stage === "craft-lantern") return "At the camp workbench, craft a Resonance Lantern.";
  if (stage === "activate-anchor") return "Carry the lantern to the cairn and press E to choose.";
  if (choice === "anchor") return "Chapter complete · a quiet spring now feeds the valley.";
  if (choice === "release") return "Chapter complete · the river has carved a new course.";
  return "Chapter complete.";
}
