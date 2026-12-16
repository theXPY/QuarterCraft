import assert from "node:assert/strict";
import {
  COAL_ORE,
  ECHO_CRYSTAL,
  IRON_ORE,
  ROOTED_BEACON,
  WILD_BEACON,
} from "../src/components/game/blocks";
import { World } from "../src/components/game/world";
import { Inventory } from "../src/components/game/inventory";
import { sanitizeWorldRecords } from "../src/components/game/worldManager";
import {
  applyStoryOutcome,
  createStorySave,
  installStoryWorld,
  sanitizeStorySave,
} from "../src/components/game/story";

function makeWorld() {
  const edits = new Map();
  return {
    edits,
    setMany(rows) {
      rows.forEach(([x, y, z, id]) => edits.set(`${x},${y},${z}`, id));
    },
    set(x, y, z, id) {
      edits.set(`${x},${y},${z}`, id);
    },
  };
}

const position = (x, y, z) => `${x},${y},${z}`;

const early = makeWorld();
const site = installStoryWorld(early, createStorySave({ stage: "find-crystal" }));
assert.equal(early.edits.get(position(site.crystalX, site.crystalY, site.crystalZ)), ECHO_CRYSTAL);

const after = makeWorld();
installStoryWorld(after, createStorySave({ stage: "craft-lantern" }));
assert.equal(after.edits.get(position(site.crystalX, site.crystalY, site.crystalZ)), 0);

const anchor = makeWorld();
applyStoryOutcome(anchor, site, "anchor");
assert.equal(anchor.edits.get(position(site.x, site.y, site.z)), ROOTED_BEACON);

const release = makeWorld();
applyStoryOutcome(release, site, "release");
assert.equal(release.edits.get(position(site.x, site.y, site.z)), WILD_BEACON);
assert.notDeepEqual([...anchor.edits], [...release.edits]);

const restored = sanitizeStorySave({ stage: "meet", choice: "release" });
assert.equal(restored.stage, "complete");
assert.equal(restored.choice, "release");

const generated = new World(407231);
generated.generate();
let coalCount = 0;
let ironCount = 0;
let caveCount = 0;
for (let x = 2; x < 126; x++) {
  for (let z = 2; z < 126; z++) {
    for (let y = 5; y < 45; y++) {
      const id = generated.get(x, y, z);
      if (id === COAL_ORE) coalCount++;
      if (id === IRON_ORE) ironCount++;
      if (id === 0 && y > 5 && y < 35) caveCount++;
    }
  }
}
assert.ok(coalCount > 0, "generated world should contain coal ore");
assert.ok(ironCount > 0, "generated world should contain iron ore");
assert.ok(caveCount > 100, "generated world should contain underground caves");

const inventory = new Inventory();
assert.ok(inventory.add(1, 4));
assert.ok(inventory.add(1, 3));
assert.equal(inventory.count(1), 7);
assert.ok(inventory.move(0, 1));
assert.equal(inventory.at(0)?.count, undefined);
assert.equal(inventory.at(1)?.count, 7);

const records = sanitizeWorldRecords([
  { id: "survival:123", name: "Test world", mode: "survival", seed: 123, updatedAt: 42 },
  { id: "bad", name: "Bad", mode: "cms", seed: "123" },
]);
assert.equal(records.length, 1);
assert.equal(records[0].name, "Test world");

console.log("Story save/world assertions passed");
