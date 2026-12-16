import * as THREE from "three";
import {
  APPLE,
  BLOCKS,
  COAL,
  ECHO_SHARD,
  IRON_PICKAXE,
  ITEMS,
  RAW_MUTTON,
  RAW_IRON,
  RESONANCE_LANTERN,
  STICK,
  STONE_PICKAXE,
  WOOL,
  WOODEN_PICKAXE,
} from "./blocks";

const TILE = 16;
const COLS = 5;
const ROWS = 5;

let atlasCanvas = null;
const iconCache = new Map();

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parse(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function tint(hex, amount) {
  const [r, g, b] = parse(hex);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amount * 255)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function fillNoise(ctx, ox, oy, hex, amount, rand, size = TILE) {
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      ctx.fillStyle = tint(hex, (rand() - 0.5) * amount);
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

function paintGrassTop(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#5d9c46", 0.26, rand);
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = tint("#5d9c46", rand() > 0.5 ? 0.14 : -0.14);
    ctx.fillRect(ox + Math.floor(rand() * TILE), oy + Math.floor(rand() * TILE), 1, 1);
  }
}

function paintGrassSide(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#8a5a33", 0.22, rand);
  for (let x = 0; x < TILE; x++) {
    const depth = 3 + Math.floor(rand() * 3);
    for (let y = 0; y < depth; y++) {
      ctx.fillStyle = tint("#5d9c46", (rand() - 0.5) * 0.22);
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

function paintStone(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#8d8d8d", 0.2, rand);
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = tint("#8d8d8d", rand() > 0.5 ? -0.16 : 0.1);
    const w = 1 + Math.floor(rand() * 3);
    ctx.fillRect(ox + Math.floor(rand() * (TILE - w)), oy + Math.floor(rand() * TILE), w, 1);
  }
}

function paintCobble(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#7d7d7d", 0.16, rand);
  for (let i = 0; i < 9; i++) {
    const w = 3 + Math.floor(rand() * 4);
    const h = 3 + Math.floor(rand() * 4);
    const x = Math.floor(rand() * (TILE - w));
    const y = Math.floor(rand() * (TILE - h));
    ctx.fillStyle = tint("#7d7d7d", rand() > 0.5 ? 0.12 : -0.2);
    ctx.fillRect(ox + x, oy + y, w, h);
    ctx.fillStyle = "rgba(45,45,45,0.35)";
    ctx.fillRect(ox + x, oy + y + h, w, 1);
    ctx.fillRect(ox + x + w, oy + y, 1, h);
  }
}

function paintLogSide(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#6b4a2c", 0.18, rand);
  for (let x = 0; x < TILE; x++) {
    if (rand() > 0.62) continue;
    ctx.fillStyle = tint("#6b4a2c", rand() > 0.5 ? -0.16 : 0.12);
    const y = Math.floor(rand() * 4);
    ctx.fillRect(ox + x, oy + y, 1, TILE - y * 2);
  }
  ctx.fillStyle = "rgba(60,40,22,0.4)";
  ctx.fillRect(ox, oy, TILE, 1);
  ctx.fillRect(ox, oy + TILE - 1, TILE, 1);
}

function paintLogTop(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#b98a52", 0.14, rand);
  const c = 7.5;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.hypot(x - c, y - c);
      if (Math.abs((d % 3) - 1.5) < 0.5) {
        ctx.fillStyle = "rgba(107,74,44,0.45)";
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }
  ctx.strokeStyle = "rgba(107,74,44,0.5)";
  ctx.strokeRect(ox + 0.5, oy + 0.5, TILE - 1, TILE - 1);
}

function paintLeaves(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#4f9a3f", 0.3, rand);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = "rgba(38,78,32,0.5)";
    ctx.fillRect(ox + Math.floor(rand() * TILE), oy + Math.floor(rand() * TILE), 1, 1);
  }
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = "rgba(126,190,96,0.5)";
    ctx.fillRect(ox + Math.floor(rand() * TILE), oy + Math.floor(rand() * TILE), 1, 1);
  }
  // Punch gaps so leaves read as foliage instead of a solid cube.
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      if (rand() < 0.26) ctx.clearRect(ox + x, oy + y, 1, 1);
    }
  }
}

function paintPlanks(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#b08048", 0.14, rand);
  ctx.fillStyle = "rgba(80,55,30,0.5)";
  for (let y = 0; y < TILE; y += 5) ctx.fillRect(ox, oy + y, TILE, 1);
  for (let y = 0; y < TILE; y += 5) {
    const x = 2 + Math.floor(rand() * (TILE - 5));
    ctx.fillRect(ox + x, oy + y, 1, 5);
  }
}

function paintWater(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#2f6fca", 0.12, rand);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const w = Math.sin((x + y * 2) * 0.9) * 0.5 + 0.5;
      if (w > 0.86) {
        ctx.fillStyle = "rgba(160,215,255,0.25)";
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }
}

function paintGlass(ctx, ox, oy) {
  ctx.clearRect(ox, oy, TILE, TILE);
  ctx.fillStyle = "rgba(210,238,255,0.16)";
  ctx.fillRect(ox, oy, TILE, TILE);
  ctx.strokeStyle = "rgba(232,248,255,0.75)";
  ctx.lineWidth = 1;
  ctx.strokeRect(ox + 0.5, oy + 0.5, TILE - 1, TILE - 1);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fillRect(ox + 3, oy + 4, 1, 6);
  ctx.fillRect(ox + 4, oy + 3, 4, 1);
}

function paintBricks(ctx, ox, oy, rand) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, TILE, TILE);
  ctx.clip();

  ctx.fillStyle = "#c9bcae";
  ctx.fillRect(ox, oy, TILE, TILE);

  for (let row = 0; row < 4; row++) {
    const offset = row % 2 === 0 ? 0 : -4;
    for (let bx = 0; bx < 3; bx++) {
      const x = ox + offset + bx * 8 + 1;
      const y = oy + row * 4 + 1;
      for (let py = 0; py < 3; py++) {
        for (let px = 0; px < 6; px++) {
          ctx.fillStyle = tint("#a3503f", (rand() - 0.5) * 0.14);
          ctx.fillRect(x + px, y + py, 1, 1);
        }
      }
    }
  }

  ctx.restore();
}

function paintSnow(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#f1f7ff", 0.06, rand);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = "rgba(205,225,245,0.7)";
    ctx.fillRect(ox + Math.floor(rand() * TILE), oy + Math.floor(rand() * TILE), 1, 1);
  }
}

function paintGravel(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#8b8478", 0.24, rand);
  for (let i = 0; i < 18; i++) {
    const shade = rand();
    ctx.fillStyle = shade > 0.6 ? "rgba(120,113,102,0.8)" : "rgba(170,163,150,0.8)";
    ctx.fillRect(ox + Math.floor(rand() * TILE), oy + Math.floor(rand() * TILE), 2, 2);
  }
}

function paintBedrock(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#4a4a4a", 0.3, rand);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(25,25,25,0.75)" : "rgba(105,105,105,0.6)";
    const s = 1 + Math.floor(rand() * 3);
    ctx.fillRect(ox + Math.floor(rand() * (TILE - s)), oy + Math.floor(rand() * (TILE - s)), s, s);
  }
}

function paintCraftingTop(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#b08048", 0.14, rand);
  ctx.fillStyle = "rgba(65,44,25,0.75)";
  ctx.fillRect(ox + 2, oy + 2, 12, 1);
  ctx.fillRect(ox + 2, oy + 13, 12, 1);
  ctx.fillRect(ox + 2, oy + 2, 1, 12);
  ctx.fillRect(ox + 13, oy + 2, 1, 12);
  ctx.fillRect(ox + 7, oy + 3, 1, 10);
  ctx.fillRect(ox + 3, oy + 7, 10, 1);
  ctx.fillStyle = "rgba(235,202,145,0.75)";
  ctx.fillRect(ox + 4, oy + 4, 2, 2);
  ctx.fillRect(ox + 10, oy + 10, 2, 2);
}

function paintCraftingSide(ctx, ox, oy, rand) {
  fillNoise(ctx, ox, oy, "#795332", 0.16, rand);
  ctx.fillStyle = "rgba(46,31,20,0.7)";
  ctx.fillRect(ox, oy + 2, TILE, 2);
  ctx.fillRect(ox, oy + 13, TILE, 2);
  ctx.fillRect(ox + 3, oy + 5, 10, 1);
  ctx.fillRect(ox + 3, oy + 10, 10, 1);
  ctx.fillRect(ox + 7, oy + 5, 1, 6);
  ctx.fillStyle = "rgba(196,151,95,0.7)";
  ctx.fillRect(ox + 4, oy + 6, 2, 2);
  ctx.fillRect(ox + 10, oy + 8, 2, 2);
}

function paintEchoCrystal(ctx, ox, oy) {
  ctx.clearRect(ox, oy, TILE, TILE);
  ctx.fillStyle = "rgba(45,180,185,0.22)";
  ctx.fillRect(ox + 3, oy + 2, 10, 12);
  ctx.fillStyle = "#b8ffff";
  ctx.fillRect(ox + 7, oy + 1, 3, 2);
  ctx.fillRect(ox + 5, oy + 3, 7, 3);
  ctx.fillRect(ox + 4, oy + 6, 9, 4);
  ctx.fillRect(ox + 6, oy + 10, 6, 3);
  ctx.fillRect(ox + 7, oy + 13, 3, 2);
  ctx.fillStyle = "#38aeb4";
  ctx.fillRect(ox + 9, oy + 4, 2, 7);
  ctx.fillRect(ox + 7, oy + 8, 2, 3);
  ctx.fillStyle = "rgba(235,255,255,0.8)";
  ctx.fillRect(ox + 5, oy + 4, 2, 2);
}

function paintRootedBeacon(ctx, ox, oy) {
  fillNoise(ctx, ox, oy, "#547b47", 0.16, mulberry32(804));
  ctx.fillStyle = "#a9d77c";
  ctx.fillRect(ox + 6, oy + 2, 4, 2);
  ctx.fillRect(ox + 4, oy + 4, 8, 2);
  ctx.fillRect(ox + 3, oy + 6, 10, 4);
  ctx.fillRect(ox + 5, oy + 10, 6, 3);
  ctx.fillStyle = "#d7f0a2";
  ctx.fillRect(ox + 7, oy + 4, 2, 5);
  ctx.fillStyle = "#315b43";
  ctx.fillRect(ox + 2, oy + 12, 3, 2);
  ctx.fillRect(ox + 11, oy + 12, 3, 2);
}

function paintWildBeacon(ctx, ox, oy) {
  fillNoise(ctx, ox, oy, "#397c9b", 0.16, mulberry32(1904));
  ctx.fillStyle = "#78d9e8";
  ctx.fillRect(ox + 6, oy + 2, 4, 2);
  ctx.fillRect(ox + 4, oy + 4, 8, 2);
  ctx.fillRect(ox + 3, oy + 6, 10, 4);
  ctx.fillRect(ox + 5, oy + 10, 6, 3);
  ctx.fillStyle = "#d0ffff";
  ctx.fillRect(ox + 7, oy + 4, 2, 5);
  ctx.fillStyle = "#24536f";
  ctx.fillRect(ox + 2, oy + 12, 3, 2);
  ctx.fillRect(ox + 11, oy + 12, 3, 2);
}

function paintCoalOre(ctx, ox, oy, rand) {
  paintStone(ctx, ox, oy, rand);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = rand() > 0.5 ? "#25282a" : "#3c4144";
    const s = 2 + Math.floor(rand() * 3);
    ctx.fillRect(ox + Math.floor(rand() * (TILE - s)), oy + Math.floor(rand() * (TILE - s)), s, s);
  }
}

function paintIronOre(ctx, ox, oy, rand) {
  paintStone(ctx, ox, oy, rand);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = rand() > 0.5 ? "#b88964" : "#d1a172";
    const s = 2 + Math.floor(rand() * 3);
    ctx.fillRect(ox + Math.floor(rand() * (TILE - s)), oy + Math.floor(rand() * (TILE - s)), s, s);
  }
}

function paintItemIcon(ctx, id) {
  ctx.clearRect(0, 0, TILE, TILE);
  if (id === WOOL) {
    ctx.fillStyle = "#e8e5d7";
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillRect(3, 6, 10, 5);
    ctx.fillStyle = "#bdb9aa";
    ctx.fillRect(5, 5, 2, 2);
    ctx.fillRect(9, 9, 2, 2);
    return;
  }
  if (id === RAW_MUTTON) {
    ctx.fillStyle = "#b85f55";
    ctx.fillRect(4, 5, 8, 7);
    ctx.fillRect(3, 7, 10, 4);
    ctx.fillStyle = "#d98a78";
    ctx.fillRect(5, 6, 3, 2);
    ctx.fillRect(8, 9, 3, 2);
    return;
  }
  if (id === COAL) {
    ctx.fillStyle = "#25282a";
    ctx.fillRect(4, 5, 8, 7);
    ctx.fillRect(3, 7, 10, 5);
    ctx.fillStyle = "#52585b";
    ctx.fillRect(5, 6, 3, 2);
    return;
  }
  if (id === RAW_IRON) {
    ctx.fillStyle = "#a97d5c";
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillRect(3, 7, 10, 5);
    ctx.fillStyle = "#d9b38f";
    ctx.fillRect(5, 5, 3, 3);
    ctx.fillStyle = "#70503c";
    ctx.fillRect(9, 9, 3, 3);
    return;
  }
  if (id === STICK) {
    ctx.fillStyle = "#573a22";
    ctx.fillRect(4, 11, 3, 3);
    ctx.fillRect(6, 8, 3, 3);
    ctx.fillRect(8, 5, 3, 3);
    ctx.fillStyle = "#b08048";
    ctx.fillRect(5, 10, 3, 3);
    ctx.fillRect(7, 7, 3, 3);
    ctx.fillRect(9, 4, 3, 3);
    return;
  }

  if (id === ECHO_SHARD) {
    ctx.fillStyle = "rgba(45,180,185,0.4)";
    ctx.fillRect(4, 3, 8, 10);
    ctx.fillStyle = "#b8ffff";
    ctx.fillRect(7, 2, 3, 2);
    ctx.fillRect(5, 4, 7, 3);
    ctx.fillRect(4, 7, 9, 4);
    ctx.fillRect(6, 11, 6, 2);
    ctx.fillRect(7, 13, 3, 2);
    ctx.fillStyle = "#38aeb4";
    ctx.fillRect(9, 5, 2, 6);
    return;
  }

  if (id === RESONANCE_LANTERN) {
    ctx.fillStyle = "#815b32";
    ctx.fillRect(6, 2, 4, 2);
    ctx.fillRect(5, 4, 6, 2);
    ctx.fillRect(4, 6, 8, 7);
    ctx.fillRect(6, 13, 4, 2);
    ctx.fillStyle = "#43cdd0";
    ctx.fillRect(6, 7, 4, 5);
    ctx.fillStyle = "#d2ffff";
    ctx.fillRect(7, 7, 2, 3);
    ctx.fillStyle = "#b08048";
    ctx.fillRect(5, 14, 6, 1);
    return;
  }

  const headColor =
    id === STONE_PICKAXE
      ? "#8d8d8d"
      : id === IRON_PICKAXE
        ? "#d7dbe0"
        : "#b08048";
  ctx.fillStyle = "#573a22";
  ctx.fillRect(7, 7, 2, 2);
  ctx.fillRect(6, 9, 2, 2);
  ctx.fillRect(5, 11, 2, 2);
  ctx.fillStyle = headColor;
  ctx.fillRect(3, 3, 10, 2);
  ctx.fillRect(2, 4, 3, 3);
  ctx.fillRect(6, 5, 3, 2);
  ctx.fillRect(11, 4, 3, 3);
}

export function getAtlasCanvas() {
  if (atlasCanvas) return atlasCanvas;
  const canvas = document.createElement("canvas");
  canvas.width = TILE * COLS;
  canvas.height = TILE * ROWS;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const rand = mulberry32(20240117);

  const painters = [
    (ox, oy) => paintGrassTop(ctx, ox, oy, rand),
    (ox, oy) => paintGrassSide(ctx, ox, oy, rand),
    (ox, oy) => fillNoise(ctx, ox, oy, "#8a5a33", 0.22, rand),
    (ox, oy) => paintStone(ctx, ox, oy, rand),
    (ox, oy) => paintCobble(ctx, ox, oy, rand),
    (ox, oy) => fillNoise(ctx, ox, oy, "#e4d7a4", 0.12, rand),
    (ox, oy) => paintLogSide(ctx, ox, oy, rand),
    (ox, oy) => paintLogTop(ctx, ox, oy, rand),
    (ox, oy) => paintLeaves(ctx, ox, oy, rand),
    (ox, oy) => paintPlanks(ctx, ox, oy, rand),
    (ox, oy) => paintWater(ctx, ox, oy, rand),
    (ox, oy) => paintGlass(ctx, ox, oy),
    (ox, oy) => paintBricks(ctx, ox, oy, rand),
    (ox, oy) => paintSnow(ctx, ox, oy, rand),
    (ox, oy) => paintGravel(ctx, ox, oy, rand),
    (ox, oy) => paintBedrock(ctx, ox, oy, rand),
    (ox, oy) => paintCraftingTop(ctx, ox, oy, rand),
    (ox, oy) => paintCraftingSide(ctx, ox, oy, rand),
    (ox, oy) => paintEchoCrystal(ctx, ox, oy),
    (ox, oy) => paintRootedBeacon(ctx, ox, oy),
    (ox, oy) => paintWildBeacon(ctx, ox, oy),
    (ox, oy) => paintCoalOre(ctx, ox, oy, rand),
    (ox, oy) => paintIronOre(ctx, ox, oy, rand),
  ];

  painters.forEach((paint, i) => {
    const ox = (i % COLS) * TILE;
    const oy = Math.floor(i / COLS) * TILE;
    paint(ox, oy);
  });

  atlasCanvas = canvas;
  return canvas;
}

export function createAtlasTexture() {
  const texture = new THREE.CanvasTexture(getAtlasCanvas());
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function paintApple(ctx, ox, oy) {
  ctx.clearRect(ox, oy, TILE, TILE);
  ctx.fillStyle = "#d8412f";
  ctx.fillRect(ox + 4, oy + 6, 8, 8);
  ctx.fillRect(ox + 3, oy + 7, 10, 6);
  ctx.fillRect(ox + 5, oy + 5, 6, 10);
  ctx.fillStyle = "#ef6a52";
  ctx.fillRect(ox + 5, oy + 7, 2, 3);
  ctx.fillStyle = "#5b3a1e";
  ctx.fillRect(ox + 8, oy + 2, 1, 3);
  ctx.fillStyle = "#5d9c46";
  ctx.fillRect(ox + 9, oy + 2, 3, 2);
}

const blockTexCache = new Map();

export function createBlockTexture(id) {
  if (blockTexCache.has(id)) return blockTexCache.get(id);
  const def = BLOCKS[id];
  if (!def || !def.tiles) return null;
  const tile = def.tiles.side;
  const src = getAtlasCanvas();
  const canvas = document.createElement("canvas");
  canvas.width = TILE;
  canvas.height = TILE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    src,
    (tile % COLS) * TILE,
    Math.floor(tile / COLS) * TILE,
    TILE,
    TILE,
    0,
    0,
    TILE,
    TILE,
  );
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  blockTexCache.set(id, texture);
  return texture;
}

export function getBlockIcon(id) {
  if (iconCache.has(id)) return iconCache.get(id);
  if (id === APPLE || ITEMS[id]) {
    const canvas = document.createElement("canvas");
    canvas.width = TILE;
    canvas.height = TILE;
    const ctx = canvas.getContext("2d");
    if (id === APPLE) paintApple(ctx, 0, 0);
    else paintItemIcon(ctx, id);
    const url = canvas.toDataURL();
    iconCache.set(id, url);
    return url;
  }
  const def = BLOCKS[id];
  if (!def || !def.tiles) return "";
  const tile = def.tiles.side;
  const src = getAtlasCanvas();
  const out = document.createElement("canvas");
  out.width = 64;
  out.height = 64;
  const ctx = out.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const sx = (tile % COLS) * TILE;
  const sy = Math.floor(tile / COLS) * TILE;
  ctx.drawImage(src, sx, sy, TILE, TILE, 0, 0, 64, 64);
  const url = out.toDataURL();
  iconCache.set(id, url);
  return url;
}

export function getBlockIcons(ids) {
  const map = {};
  ids.forEach((id) => {
    map[id] = getBlockIcon(id);
  });
  return map;
}

export const ATLAS_COLS = COLS;
export const ATLAS_ROWS = ROWS;