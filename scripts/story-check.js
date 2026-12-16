import assert from "node:assert/strict";
import { ECHO_CRYSTAL, ROOTED_BEACON, WILD_BEACON } from "../src/components/game/blocks";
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

console.log("Story save/world assertions passed");
