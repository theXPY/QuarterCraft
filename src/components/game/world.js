import * as THREE from "three";
import { fbm2, hash2 } from "./noise";
import { BLOCKS, COAL_ORE, IRON_ORE } from "./blocks";
import { ATLAS_COLS, ATLAS_ROWS } from "./textures";

export const CHUNK_SIZE = 16;
export const CHUNKS = 8;
export const WORLD_SIZE = CHUNK_SIZE * CHUNKS;
export const WORLD_HEIGHT = 64;
export const SEA_LEVEL = 26;
export const WATER_ID = 9;

// Corner order for each face, wound counter-clockwise seen from outside.
const FACES = [
  { dir: [1, 0, 0], corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { dir: [-1, 0, 0], corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { dir: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { dir: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { dir: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { dir: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

// Linear-space multipliers so faces read with clear contrast.
const FACE_SHADE = [0.68, 0.68, 1.0, 0.3, 0.62, 0.62];
const AO_LEVELS = [0.48, 0.66, 0.84, 1.0];
// Daylight levels: 15 straight from open sky, 0 deep underground.
const LIGHT_MAX = 15;
const AMBIENT = 0.18;

function newBucket() {
  return { pos: [], uv: [], col: [], idx: [], count: 0 };
}

export class World {
  constructor(seed = 1) {
    this.seed = seed | 0;
    this.data = new Uint8Array(WORLD_SIZE * WORLD_SIZE * WORLD_HEIGHT);
    this.group = new THREE.Group();
    this.chunks = new Map();
    this.materials = null;
    this.autoRebuild = false;
    this.dirty = new Set();
    this.edits = new Map();
    this.biome = new Uint8Array(WORLD_SIZE * WORLD_SIZE);
    this.light = new Uint8Array(WORLD_SIZE * WORLD_SIZE * WORLD_HEIGHT);
  }

  index(x, y, z) {
    return (x * WORLD_SIZE + z) * WORLD_HEIGHT + y;
  }

  get(x, y, z) {
    if (y < 0) return 14;
    if (y >= WORLD_HEIGHT) return 0;
    if (x < 0 || z < 0 || x >= WORLD_SIZE || z >= WORLD_SIZE) return 0;
    return this.data[this.index(x, y, z)];
  }

  isSolid(x, y, z) {
    if (x < 0 || z < 0 || x >= WORLD_SIZE || z >= WORLD_SIZE) return true;
    const id = this.get(x, y, z);
    if (id === 0) return false;
    const def = BLOCKS[id];
    return !!def && def.solid;
  }

  isOpaque(x, y, z) {
    const id = this.get(x, y, z);
    if (id === 0) return false;
    const def = BLOCKS[id];
    return !!def && !def.render;
  }

  set(x, y, z, value) {
    if (x < 0 || z < 0 || y < 0 || x >= WORLD_SIZE || z >= WORLD_SIZE || y >= WORLD_HEIGHT) {
      return;
    }
    this.data[this.index(x, y, z)] = value;
    if (this.autoRebuild) this.edits.set(`${x},${y},${z}`, value);
    if (!this.autoRebuild) return;
    this.relight(x, y, z);

    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    this.dirty.add(`${cx},${cz}`);
    if (x % CHUNK_SIZE === 0 && cx > 0) this.dirty.add(`${cx - 1},${cz}`);
    if (x % CHUNK_SIZE === CHUNK_SIZE - 1 && cx < CHUNKS - 1) this.dirty.add(`${cx + 1},${cz}`);
    if (z % CHUNK_SIZE === 0 && cz > 0) this.dirty.add(`${cx},${cz - 1}`);
    if (z % CHUNK_SIZE === CHUNK_SIZE - 1 && cz < CHUNKS - 1) this.dirty.add(`${cx},${cz + 1}`);
    this.flushDirty();
  }

  setMany(edits) {
    if (!edits.length) return;
    let minX = WORLD_SIZE;
    let minZ = WORLD_SIZE;
    let maxX = -1;
    let maxZ = -1;

    edits.forEach(([x, y, z, value]) => {
      if (x < 0 || z < 0 || y < 0 || x >= WORLD_SIZE || z >= WORLD_SIZE || y >= WORLD_HEIGHT) {
        return;
      }
      this.data[this.index(x, y, z)] = value;
      if (this.autoRebuild) this.edits.set(`${x},${y},${z}`, value);
      minX = Math.min(minX, x);
      minZ = Math.min(minZ, z);
      maxX = Math.max(maxX, x);
      maxZ = Math.max(maxZ, z);
    });

    if (!this.autoRebuild || maxX < 0) return;
    this.computeLight();
    const minChunkX = Math.max(0, Math.floor(minX / CHUNK_SIZE) - 1);
    const maxChunkX = Math.min(CHUNKS - 1, Math.floor(maxX / CHUNK_SIZE) + 1);
    const minChunkZ = Math.max(0, Math.floor(minZ / CHUNK_SIZE) - 1);
    const maxChunkZ = Math.min(CHUNKS - 1, Math.floor(maxZ / CHUNK_SIZE) + 1);
    for (let cx = minChunkX; cx <= maxChunkX; cx++) {
      for (let cz = minChunkZ; cz <= maxChunkZ; cz++) this.dirty.add(`${cx},${cz}`);
    }
    this.flushDirty();
  }

  exportEdits() {
    return Array.from(this.edits, ([position, id]) => {
      const [x, y, z] = position.split(",").map(Number);
      return [x, y, z, id];
    });
  }

  applySavedEdits(edits) {
    if (!Array.isArray(edits)) return;
    const valid = edits.filter((entry) =>
      Array.isArray(entry)
      && entry.length === 4
      && entry.every((value) => Number.isInteger(value))
      && entry[0] >= 0
      && entry[0] < WORLD_SIZE
      && entry[1] >= 0
      && entry[1] < WORLD_HEIGHT
      && entry[2] >= 0
      && entry[2] < WORLD_SIZE
      && entry[3] >= 0
      && entry[3] < 256,
    );
    valid.forEach(([x, y, z, id]) => {
      this.data[this.index(x, y, z)] = id;
      this.edits.set(`${x},${y},${z}`, id);
    });
  }

  flushDirty() {
    if (!this.dirty.size) return;
    const keys = Array.from(this.dirty);
    this.dirty.clear();
    keys.forEach((key) => {
      const [cx, cz] = key.split(",").map(Number);
      this.buildChunk(cx, cz);
    });
  }

  surfaceHeight(x, z) {
    for (let y = WORLD_HEIGHT - 1; y >= 0; y--) {
      const id = this.get(x, y, z);
      if (id !== 0 && id !== WATER_ID) return y;
    }
    return 0;
  }

  lightAt(x, y, z) {
    if (y >= WORLD_HEIGHT) return LIGHT_MAX;
    if (y < 0) return 0;
    if (x < 0 || z < 0 || x >= WORLD_SIZE || z >= WORLD_SIZE) return 0;
    return this.light[this.index(x, y, z)];
  }

  // How much daylight a block swallows as light passes through it.
  lightCost(id) {
    if (id === 0) return 0;
    const def = BLOCKS[id];
    if (!def || !def.render) return LIGHT_MAX;
    if (def.render === "leaves") return 2;
    return 3;
  }

  computeLight() {
    const light = this.light;
    light.fill(0);
    const queue = [];
    for (let x = 0; x < WORLD_SIZE; x++) {
      for (let z = 0; z < WORLD_SIZE; z++) {
        let level = LIGHT_MAX;
        for (let y = WORLD_HEIGHT - 1; y >= 0; y--) {
          const cost = this.lightCost(this.get(x, y, z));
          if (cost >= LIGHT_MAX) break;
          level = Math.max(0, level - cost);
          const i = this.index(x, y, z);
          light[i] = level;
          if (level === 0) break;
          queue.push(i);
        }
      }
    }
    this.floodLight(queue);
  }

  floodLight(queue) {
    const light = this.light;
    let head = 0;
    while (head < queue.length) {
      const i = queue[head++];
      const level = light[i];
      if (level <= 1) continue;
      const y = i % WORLD_HEIGHT;
      const rest = (i - y) / WORLD_HEIGHT;
      const z = rest % WORLD_SIZE;
      const x = (rest - z) / WORLD_SIZE;
      const next = level - 1;
      for (let f = 0; f < 6; f++) {
        const dir = FACES[f].dir;
        const nx = x + dir[0];
        const ny = y + dir[1];
        const nz = z + dir[2];
        if (ny < 0 || ny >= WORLD_HEIGHT) continue;
        if (nx < 0 || nz < 0 || nx >= WORLD_SIZE || nz >= WORLD_SIZE) continue;
        if (this.lightCost(this.get(nx, ny, nz)) >= LIGHT_MAX) continue;
        const ni = this.index(nx, ny, nz);
        if (light[ni] >= next) continue;
        light[ni] = next;
        queue.push(ni);
      }
    }
  }

  // Light cannot travel more than 15 blocks, so only a box around an edit changes.
  relight(x, y, z, radius = 16) {
    const light = this.light;
    const x0 = Math.max(0, x - radius);
    const x1 = Math.min(WORLD_SIZE - 1, x + radius);
    const z0 = Math.max(0, z - radius);
    const z1 = Math.min(WORLD_SIZE - 1, z + radius);
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(WORLD_HEIGHT - 1, y + radius);

    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        for (let cy = y0; cy <= y1; cy++) light[this.index(cx, cy, cz)] = 0;
      }
    }

    const queue = [];
    for (let cx = x0 - 1; cx <= x1 + 1; cx++) {
      if (cx < 0 || cx >= WORLD_SIZE) continue;
      for (let cz = z0 - 1; cz <= z1 + 1; cz++) {
        if (cz < 0 || cz >= WORLD_SIZE) continue;
        for (let cy = y0 - 1; cy <= y1 + 1; cy++) {
          if (cy < 0 || cy >= WORLD_HEIGHT) continue;
          if (cx >= x0 && cx <= x1 && cz >= z0 && cz <= z1 && cy >= y0 && cy <= y1) continue;
          const i = this.index(cx, cy, cz);
          if (light[i] > 0) queue.push(i);
        }
      }
    }

    // Daylight falling straight down the columns of the box.
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        let level =
          y1 + 1 >= WORLD_HEIGHT ? LIGHT_MAX : light[this.index(cx, y1 + 1, cz)];
        for (let cy = y1; cy >= y0; cy--) {
          const cost = this.lightCost(this.get(cx, cy, cz));
          if (cost >= LIGHT_MAX) break;
          level = Math.max(0, level - cost);
          if (level === 0) break;
          const i = this.index(cx, cy, cz);
          if (light[i] >= level) continue;
          light[i] = level;
          queue.push(i);
        }
      }
    }

    this.floodLight(queue);
  }

  generate() {
    const { data } = this;
    for (let x = 0; x < WORLD_SIZE; x++) {
      for (let z = 0; z < WORLD_SIZE; z++) {
        const base = fbm2(x / 70, z / 70, this.seed, 4);
        const detail = fbm2(x / 24, z / 24, this.seed + 91, 3);
        const ridge = 1 - Math.abs(fbm2(x / 110, z / 110, this.seed + 41, 2) * 2 - 1);
        let h = Math.round(18 + base * 20 + detail * 6 + Math.pow(ridge, 3) * 10);
        h = Math.max(6, Math.min(50, h));

        const temp = fbm2(x / 150, z / 150, this.seed + 501, 2);
        const moist = fbm2(x / 110, z / 110, this.seed + 601, 2);
        let biome = 0;
        if (temp > 0.462) biome = 1;
        else if (temp < 0.305) biome = 2;
        else if (moist > 0.6) biome = 3;
        this.biome[x * WORLD_SIZE + z] = biome;

        let top = 1;
        if (h <= SEA_LEVEL + 1) top = 5;
        else if (h > 43) top = 12;
        else if (biome === 1) top = 5;
        else if (biome === 2) top = 12;

        for (let y = 0; y <= h; y++) {
          let id = 3;
          if (y === 0) id = 14;
          else if (y > h - 4) id = biome === 1 ? 5 : 2;
          if (y === h) id = top;
          data[this.index(x, y, z)] = id;
        }
        for (let y = h + 1; y <= SEA_LEVEL; y++) {
          data[this.index(x, y, z)] = WATER_ID;
        }
      }
    }
    this.plantCavesAndOres();
    this.plantTrees();
  }

  plantCavesAndOres() {
    for (let x = 2; x < WORLD_SIZE - 2; x++) {
      for (let z = 2; z < WORLD_SIZE - 2; z++) {
        const surface = this.surfaceHeight(x, z);
        for (let y = 5; y < Math.min(surface - 3, WORLD_HEIGHT - 2); y++) {
          const id = this.get(x, y, z);
          if (id === 0 || id === 14) continue;

          const cave = fbm2(x / 42, z / 42, this.seed + 1301, 3);
          const tunnel = fbm2(x / 17 + y / 24, z / 17 - y / 31, this.seed + 1401, 2);
          const depthFactor = 1 - y / WORLD_HEIGHT;
          if (id === 3 && cave > 0.68 - depthFactor * 0.08 && tunnel > 0.58) {
            this.data[this.index(x, y, z)] = 0;
            continue;
          }

          if (id === 3) {
            const oreNoise = hash2(x, z, this.seed + y * 997);
            if (y < 24 && oreNoise > 0.984) this.data[this.index(x, y, z)] = IRON_ORE;
            else if (y < 38 && oreNoise > 0.974) this.data[this.index(x, y, z)] = COAL_ORE;
          }
        }
      }
    }
    this.computeLight();
  }

  plantTrees() {
    for (let x = 4; x < WORLD_SIZE - 4; x++) {
      for (let z = 4; z < WORLD_SIZE - 4; z++) {
        const biome = this.biome[x * WORLD_SIZE + z];
        const density = biome === 3 ? 0.972 : 0.989;
        if (hash2(x, z, this.seed + 777) < density) continue;
        const h = this.surfaceHeight(x, z);
        if (h <= SEA_LEVEL + 1 || h > 43) continue;
        if (this.get(x, h, z) !== 1) continue;

        const trunk = 4 + Math.floor(hash2(x, z, this.seed + 3) * 3);
        for (let i = 1; i <= trunk; i++) this.set(x, h + i, z, 6);

        const top = h + trunk;
        for (let dy = -2; dy <= 1; dy++) {
          const r = dy <= -1 ? 2 : 1;
          for (let dx = -r; dx <= r; dx++) {
            for (let dz = -r; dz <= r; dz++) {
              if (Math.abs(dx) === r && Math.abs(dz) === r && dy > -2) continue;
              if (dx === 0 && dz === 0 && dy <= 0) continue;
              const yy = top + dy;
              if (yy < 1 || yy >= WORLD_HEIGHT) continue;
              if (this.get(x + dx, yy, z + dz) === 0) this.set(x + dx, yy, z + dz, 7);
            }
          }
        }
      }
    }
  }

  // Per-vertex shading: ambient occlusion from neighbouring blocks plus daylight.
  vertexSample(x, y, z, face, corner) {
    const n = face.dir;
    const axis = n[0] !== 0 ? 0 : n[1] !== 0 ? 1 : 2;
    const a1 = (axis + 1) % 3;
    const a2 = (axis + 2) % 3;
    const bx = x + n[0];
    const by = y + n[1];
    const bz = z + n[2];

    const d1 = [0, 0, 0];
    const d2 = [0, 0, 0];
    d1[a1] = corner[a1] ? 1 : -1;
    d2[a2] = corner[a2] ? 1 : -1;

    const s1 = this.isOpaque(bx + d1[0], by + d1[1], bz + d1[2]) ? 1 : 0;
    const s2 = this.isOpaque(bx + d2[0], by + d2[1], bz + d2[2]) ? 1 : 0;
    const cc = this.isOpaque(bx + d1[0] + d2[0], by + d1[1] + d2[1], bz + d1[2] + d2[2]) ? 1 : 0;
    const level = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);

    const l0 = this.lightAt(bx, by, bz);
    const l1 = this.lightAt(bx + d1[0], by + d1[1], bz + d1[2]);
    const l2 = this.lightAt(bx + d2[0], by + d2[1], bz + d2[2]);
    const l3 = this.lightAt(bx + d1[0] + d2[0], by + d1[1] + d2[1], bz + d1[2] + d2[2]);

    return { ao: AO_LEVELS[level], light: (l0 * 2 + l1 + l2 + l3) / 5 };
  }

  buildChunk(cx, cz) {
    const key = `${cx},${cz}`;
    const previous = this.chunks.get(key);
    if (previous) {
      this.group.remove(previous);
      previous.children.forEach((mesh) => mesh.geometry.dispose());
      this.chunks.delete(key);
    }

    const buckets = {
      opaque: newBucket(),
      water: newBucket(),
      glass: newBucket(),
      leaves: newBucket(),
    };
    const ox = cx * CHUNK_SIZE;
    const oz = cz * CHUNK_SIZE;

    for (let x = ox; x < ox + CHUNK_SIZE; x++) {
      for (let z = oz; z < oz + CHUNK_SIZE; z++) {
        for (let y = 0; y < WORLD_HEIGHT; y++) {
          const id = this.get(x, y, z);
          if (id === 0) continue;
          const def = BLOCKS[id];
          if (!def || !def.tiles) continue;
          const layer = def.render || "opaque";
          const bucket = buckets[layer];

          for (let f = 0; f < 6; f++) {
            const face = FACES[f];
            const nb = this.get(x + face.dir[0], y + face.dir[1], z + face.dir[2]);
            if (nb !== 0) {
              const nbDef = BLOCKS[nb];
              if (nbDef && !nbDef.render) continue;
              if (nb === id) continue;
            }

            const tile = f === 2 ? def.tiles.top : f === 3 ? def.tiles.bottom : def.tiles.side;
            const tx = tile % ATLAS_COLS;
            const ty = Math.floor(tile / ATLAS_COLS);
            const pad = 0.0006;
            const u0 = (tx + pad) / ATLAS_COLS;
            const u1 = (tx + 1 - pad) / ATLAS_COLS;
            const v1 = 1 - ty / ATLAS_ROWS;
            const v0 = 1 - (ty + 1) / ATLAS_ROWS;
            const uvs = [
              [u0, v0],
              [u1, v0],
              [u1, v1],
              [u0, v1],
            ];

            const shade = FACE_SHADE[f];
            for (let i = 0; i < 4; i++) {
              const corner = face.corners[i];
              bucket.pos.push(x + corner[0], y + corner[1], z + corner[2]);
              bucket.uv.push(uvs[i][0], uvs[i][1]);
              const sample = this.vertexSample(x, y, z, face, corner);
              const sky = AMBIENT + (1 - AMBIENT) * Math.pow(sample.light / LIGHT_MAX, 1.6);
              const lum = Math.max(0.03, shade * sample.ao * sky);
              bucket.col.push(lum, lum, lum);
            }
            const base = bucket.count;
            bucket.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
            bucket.count += 4;
          }
        }
      }
    }

    const group = new THREE.Group();
    Object.keys(buckets).forEach((name) => {
      const bucket = buckets[name];
      if (!bucket.idx.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(bucket.pos, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(bucket.uv, 2));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(bucket.col, 3));
      geo.setIndex(bucket.idx);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, this.materials[name]);
      mesh.castShadow = name === "opaque" || name === "leaves";
      mesh.receiveShadow = true;
      group.add(mesh);
    });

    this.group.add(group);
    this.chunks.set(key, group);
  }

  async buildAll(materials, onProgress) {
    this.materials = materials;
    const total = CHUNKS * CHUNKS;
    let done = 0;
    for (let cx = 0; cx < CHUNKS; cx++) {
      for (let cz = 0; cz < CHUNKS; cz++) {
        this.buildChunk(cx, cz);
        done++;
        if (done % 5 === 0) {
          onProgress?.(done / total);
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
    }
    this.autoRebuild = true;
    onProgress?.(1);
  }

  raycast(origin, direction, maxDistance = 6) {
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const stepX = direction.x > 0 ? 1 : direction.x < 0 ? -1 : 0;
    const stepY = direction.y > 0 ? 1 : direction.y < 0 ? -1 : 0;
    const stepZ = direction.z > 0 ? 1 : direction.z < 0 ? -1 : 0;

    const tDeltaX = stepX !== 0 ? Math.abs(1 / direction.x) : Infinity;
    const tDeltaY = stepY !== 0 ? Math.abs(1 / direction.y) : Infinity;
    const tDeltaZ = stepZ !== 0 ? Math.abs(1 / direction.z) : Infinity;

    let tMaxX =
      stepX !== 0 ? (stepX > 0 ? x + 1 - origin.x : origin.x - x) / Math.abs(direction.x) : Infinity;
    let tMaxY =
      stepY !== 0 ? (stepY > 0 ? y + 1 - origin.y : origin.y - y) / Math.abs(direction.y) : Infinity;
    let tMaxZ =
      stepZ !== 0 ? (stepZ > 0 ? z + 1 - origin.z : origin.z - z) / Math.abs(direction.z) : Infinity;

    let t = 0;
    let face = [0, 0, 0];

    for (let guard = 0; guard < 128; guard++) {
      if (t > maxDistance) break;
      if (tMaxX < tMaxY && tMaxX < tMaxZ) {
        x += stepX;
        t = tMaxX;
        tMaxX += tDeltaX;
        face = [-stepX, 0, 0];
      } else if (tMaxY < tMaxZ) {
        y += stepY;
        t = tMaxY;
        tMaxY += tDeltaY;
        face = [0, -stepY, 0];
      } else {
        z += stepZ;
        t = tMaxZ;
        tMaxZ += tDeltaZ;
        face = [0, 0, -stepZ];
      }

      const id = this.get(x, y, z);
      if (id === 0) continue;
      const def = BLOCKS[id];
      if (!def || def.liquid) continue;
      return { x, y, z, nx: face[0], ny: face[1], nz: face[2], id, distance: t };
    }
    return null;
  }

  dispose() {
    this.chunks.forEach((group) => {
      group.children.forEach((mesh) => mesh.geometry.dispose());
    });
    this.chunks.clear();
    this.group.clear();
  }
}