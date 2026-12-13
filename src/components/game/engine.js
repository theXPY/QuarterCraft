import * as THREE from "three";
import { World, WORLD_SIZE, WATER_ID } from "./world";
import { Player, EYE_HEIGHT } from "./player";
import { createAtlasTexture } from "./textures";
import { BLOCKS, HOTBAR, APPLE, HARDNESS, dropFor } from "./blocks";
import { playBreak, playPlace, playHit } from "./sfx";
import { Survival } from "./survival";
import { MobManager } from "./mobs";
import { Hand } from "./hand";
import { buildCharacter, disposeObject, DEFAULT_SKIN } from "./skins";

const SKY = 0x9ecfe8;
const NIGHT_SKY = 0x0a1024;
const DAY_LENGTH = 180;
const REACH = 6.5;
const PVP_REACH = 4.6;
const SENSITIVITY = 0.0022;

export class Engine {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.opts = opts;
    this.seed = opts.seed ?? 1;
    this.mode = opts.mode ?? "creative";
    this.skin = opts.skin ?? "classic";
    this.net = opts.net ?? null;
    this.remotes = new Map();
    this.netTimer = 0;
    this.inventory = opts.inventory ?? null;
    this.slot = 0;
    this.mouseDown = false;
    this.mining = null;
    this.timeOfDay = 0.06;
    this.fallPeak = 0;
    this.hudTimer = 0;
    this.dayColor = new THREE.Color(SKY);
    this.nightColor = new THREE.Color(NIGHT_SKY);
    this.skyColor = new THREE.Color(SKY);
    this.keys = new Set();
    this.active = false;
    this.fallback = false;
    this.dragging = false;
    this.lockTimer = null;
    this.disposed = false;
    this.lastW = 0;
    this.lastSpace = 0;
    this.statsTimer = 0;
    this.frameCount = 0;
    this.fpsTimer = 0;
    this.fps = 0;

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onMouseMove = this.onMouseMove.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
    this.onMouseUp = this.onMouseUp.bind(this);
    this.onPointerLockChange = this.onPointerLockChange.bind(this);
    this.onContextMenu = this.onContextMenu.bind(this);
    this.onResize = this.onResize.bind(this);
    this.onBlur = this.onBlur.bind(this);
    this.tick = this.tick.bind(this);
  }

  async start() {
    const renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(SKY);
    scene.fog = new THREE.Fog(SKY, 62, 152);
    this.scene = scene;

    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 400);
    camera.rotation.order = "YXZ";
    this.camera = camera;

    const atlas = createAtlasTexture();
    this.atlas = atlas;
    const materials = {
      opaque: new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true }),
      water: new THREE.MeshBasicMaterial({
        map: atlas,
        vertexColors: true,
        transparent: true,
        opacity: 0.76,
        depthWrite: false,
      }),
      glass: new THREE.MeshBasicMaterial({
        map: atlas,
        vertexColors: true,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
      leaves: new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true, alphaTest: 0.5 }),
    };
    this.materials = materials;

    this.world = new World(this.seed);
    this.world.generate();
    scene.add(this.world.group);
    await this.world.buildAll(materials, (p) => this.opts.onProgress?.(p));
    if (this.disposed) return;

    this.player = new Player(this.world);
    const offset = this.opts.spawnOffset ?? { dx: 0, dz: 0 };
    const spawnX = Math.max(2, Math.min(WORLD_SIZE - 3, Math.floor(WORLD_SIZE / 2) + offset.dx));
    const spawnZ = Math.max(2, Math.min(WORLD_SIZE - 3, Math.floor(WORLD_SIZE / 2) + offset.dz));
    const ground = this.world.surfaceHeight(spawnX, spawnZ);
    this.player.pos = { x: spawnX + 0.5, y: ground + 1.05, z: spawnZ + 0.5 };
    this.spawnPoint = { ...this.player.pos };

    if (this.mode === "survival") {
      this.survival = new Survival();
      this.mobs = new MobManager(this.world, this.scene);
    }

    this.hand = new Hand(this.skin);
    this.updateHandItem();

    this.createClouds();
    this.createHighlight();
    this.onResize();
    this.attachListeners();

    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
    this.pushHud();
    this.opts.onReady?.();
  }

  createClouds() {
    const group = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
      fog: true,
    });
    this.cloudMat = material;
    const box = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 26; i++) {
      const mesh = new THREE.Mesh(box, material);
      const w = 8 + Math.random() * 14;
      const d = 6 + Math.random() * 10;
      mesh.scale.set(w, 2.2, d);
      mesh.position.set(
        Math.random() * WORLD_SIZE * 1.8 - WORLD_SIZE * 0.4,
        63 + Math.random() * 8,
        Math.random() * WORLD_SIZE * 1.8 - WORLD_SIZE * 0.4,
      );
      group.add(mesh);
    }
    this.clouds = group;
    this.scene.add(group);
  }

  createHighlight() {
    const box = new THREE.BoxGeometry(1.004, 1.004, 1.004);
    const edges = new THREE.EdgesGeometry(box);
    const material = new THREE.LineBasicMaterial({
      color: 0x10130c,
      transparent: true,
      opacity: 0.6,
    });
    const lines = new THREE.LineSegments(edges, material);
    lines.visible = false;
    this.highlight = lines;
    this.scene.add(lines);
  }

  attachListeners() {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("mousemove", this.onMouseMove);
    window.addEventListener("mouseup", this.onMouseUp);
    window.addEventListener("resize", this.onResize);
    window.addEventListener("blur", this.onBlur);
    document.addEventListener("pointerlockchange", this.onPointerLockChange);
    this.canvas.addEventListener("mousedown", this.onMouseDown);
    this.canvas.addEventListener("contextmenu", this.onContextMenu);
  }

  detachListeners() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("mousemove", this.onMouseMove);
    window.removeEventListener("mouseup", this.onMouseUp);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("blur", this.onBlur);
    document.removeEventListener("pointerlockchange", this.onPointerLockChange);
    this.canvas.removeEventListener("mousedown", this.onMouseDown);
    this.canvas.removeEventListener("contextmenu", this.onContextMenu);
  }

  onResize() {
    if (!this.renderer || !this.canvas) return;
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    if (this.camera) {
      this.camera.aspect = width / Math.max(1, height);
      this.camera.updateProjectionMatrix();
    }
    if (this.hand) this.hand.resize(width / Math.max(1, height));
  }

  onBlur() {
    this.keys.clear();
    if (this.player) this.player.sprinting = false;
  }

  onContextMenu(event) {
    event.preventDefault();
  }

  setActive(active) {
    this.active = active;
    if (!active) {
      this.keys.clear();
      this.dragging = false;
      this.mouseDown = false;
      this.mining = null;
      if (this.player) this.player.sprinting = false;
    }
    this.opts.onLockChange?.(active, document.pointerLockElement === this.canvas);
  }

  enableFallback() {
    clearTimeout(this.lockTimer);
    if (this.fallback) return;
    this.fallback = true;
    this.setActive(true);
  }

  onPointerLockChange() {
    const locked = document.pointerLockElement === this.canvas;
    if (locked) {
      clearTimeout(this.lockTimer);
      this.fallback = false;
      this.last = performance.now();
      this.keys.clear();
      this.setActive(true);
    } else if (!this.fallback) {
      this.setActive(false);
    }
  }

  requestLock() {
    if (!this.canvas) return;
    try {
      const result = this.canvas.requestPointerLock?.();
      if (result && typeof result.catch === "function") result.catch(() => this.enableFallback());
    } catch (error) {
      this.enableFallback();
    }
    clearTimeout(this.lockTimer);
    this.lockTimer = setTimeout(() => {
      if (document.pointerLockElement !== this.canvas) this.enableFallback();
    }, 600);
  }

  onMouseMove(event) {
    const looking =
      document.pointerLockElement === this.canvas || (this.fallback && this.active && this.dragging);
    if (!looking || !this.player) return;
    this.player.yaw -= event.movementX * SENSITIVITY;
    this.player.pitch -= event.movementY * SENSITIVITY;
    const limit = Math.PI / 2 - 0.02;
    this.player.pitch = Math.max(-limit, Math.min(limit, this.player.pitch));
  }

  onMouseDown(event) {
    if (!this.active) {
      this.requestLock();
      return;
    }
    if (this.fallback && event.button === 0) this.dragging = true;
    if (event.button === 0) {
      if (this.mode === "survival") {
        this.mouseDown = true;
        if (!this.attackPlayer()) this.attackMob();
      } else {
        this.breakBlock();
      }
    } else if (event.button === 2) {
      if (this.mode === "survival") this.useSelected();
      else this.placeBlock();
    }
  }

  onMouseUp() {
    this.dragging = false;
    this.mouseDown = false;
    this.mining = null;
  }

  onKeyDown(event) {
    const code = event.code;
    if (code === "Space" && this.active) event.preventDefault();

    if (code === "Escape" && this.fallback && this.active) {
      this.setActive(false);
      return;
    }

    if (this.active && !this.keys.has(code)) {
      const now = performance.now();
      if (code === "KeyW") {
        if (now - this.lastW < 300 && this.player) this.player.sprinting = true;
        this.lastW = now;
      }
      if (code === "Space" && this.mode === "creative") {
        if (now - this.lastSpace < 320 && this.player) {
          this.player.flying = !this.player.flying;
          this.player.vel.y = 0;
          this.lastSpace = 0;
        } else {
          this.lastSpace = now;
        }
      }
    }
    this.keys.add(code);
  }

  onKeyUp(event) {
    this.keys.delete(event.code);
    if (event.code === "KeyW" && this.player) this.player.sprinting = false;
  }

  inputState() {
    const keys = this.keys;
    return {
      forward: keys.has("KeyW") || keys.has("ArrowUp"),
      back: keys.has("KeyS") || keys.has("ArrowDown"),
      left: keys.has("KeyA") || keys.has("ArrowLeft"),
      right: keys.has("KeyD") || keys.has("ArrowRight"),
      jump: keys.has("Space"),
      sneak: keys.has("ShiftLeft") || keys.has("ShiftRight"),
    };
  }

  currentItemId() {
    if (this.mode === "survival") return this.inventory?.at(this.slot)?.id ?? null;
    return HOTBAR[this.slot] ?? null;
  }

  updateHandItem() {
    const id = this.currentItemId();
    this.hand?.setItem(BLOCKS[id] ? id : null);
  }

  setSlot(index) {
    this.slot = index;
    this.updateHandItem();
  }

  setSkin(id) {
    this.skin = id;
    this.hand?.setSkin(id);
  }

  applyRemoteEdit(x, y, z, id) {
    if (!this.world) return;
    if (this.world.get(x, y, z) === id) return;
    this.world.set(x, y, z, id);
  }

  setRemotePlayer(seat, data) {
    if (!this.scene) return;
    const skin = data.skin || DEFAULT_SKIN;
    let remote = this.remotes.get(seat);
    if (remote && remote.skin !== skin) {
      this.scene.remove(remote.group);
      disposeObject(remote.group);
      remote = null;
    }
    if (!remote) {
      const group = buildCharacter(skin);
      group.visible = false;
      this.scene.add(group);
      remote = { group, skin, target: new THREE.Vector3(), yaw: 0, placed: false };
      this.remotes.set(seat, remote);
    }
    this.moveRemote(seat, data);
  }

  moveRemote(seat, data) {
    const remote = this.remotes.get(seat);
    if (!remote) return;
    if (Number.isFinite(data.x) && Number.isFinite(data.y) && Number.isFinite(data.z)) {
      remote.target.set(data.x, data.y - 0.05, data.z);
      if (!remote.placed) {
        remote.group.position.copy(remote.target);
        remote.group.visible = true;
        remote.placed = true;
      }
    }
    if (Number.isFinite(data.yaw)) remote.yaw = data.yaw;
  }

  removeRemotePlayer(seat) {
    const remote = this.remotes.get(seat);
    if (!remote) return;
    this.scene.remove(remote.group);
    disposeObject(remote.group);
    this.remotes.delete(seat);
  }

  updateRemotePlayers(dt) {
    const blend = Math.min(1, dt * 12);
    this.remotes.forEach((remote) => {
      remote.group.position.lerp(remote.target, blend);
      remote.group.rotation.y = remote.yaw;
    });
  }

  getHit() {
    if (!this.camera || !this.world) return null;
    const direction = new THREE.Vector3();
    this.camera.getWorldDirection(direction);
    return this.world.raycast(this.camera.position, direction, REACH);
  }

  breakBlock() {
    const hit = this.getHit();
    if (!hit) return;
    const def = BLOCKS[hit.id];
    if (!def || def.unbreakable) return;
    this.world.set(hit.x, hit.y, hit.z, 0);
    this.net?.sendEdit(hit.x, hit.y, hit.z, 0);
    playBreak();
  }

  attackPlayer() {
    if (!this.net || !this.camera) return false;
    const seat = this.findPlayerTarget();
    if (seat === null) return false;
    this.net.attack(seat);
    playHit();
    return true;
  }

  findPlayerTarget() {
    if (!this.remotes.size || !this.camera) return null;
    const direction = new THREE.Vector3();
    this.camera.getWorldDirection(direction);
    const chest = new THREE.Vector3();
    let best = null;
    let bestDist = Infinity;
    this.remotes.forEach((remote, seat) => {
      if (!remote.placed) return;
      chest.copy(remote.group.position);
      chest.y += 1.1;
      const to = chest.clone().sub(this.camera.position);
      const dist = to.length();
      if (dist > PVP_REACH || dist >= bestDist) return;
      if (to.normalize().dot(direction) < 0.93) return;
      best = seat;
      bestDist = dist;
    });
    return best;
  }

  takePvpHit(amount) {
    if (!this.survival || this.survival.dead) return;
    playHit();
    this.damagePlayer(amount);
  }

  attackMob() {
    if (!this.mobs || !this.camera) return;
    const direction = new THREE.Vector3();
    this.camera.getWorldDirection(direction);
    const result = this.mobs.tryAttack(this.camera.position, direction);
    if (result === "kill" && this.survival) this.survival.kills += 1;
  }

  mineTick(dt) {
    const hit = this.getHit();
    const def = hit ? BLOCKS[hit.id] : null;
    if (!hit || !def || def.unbreakable) {
      this.mining = null;
      return;
    }
    if (
      !this.mining ||
      this.mining.x !== hit.x ||
      this.mining.y !== hit.y ||
      this.mining.z !== hit.z
    ) {
      this.mining = {
        x: hit.x,
        y: hit.y,
        z: hit.z,
        id: hit.id,
        progress: 0,
        duration: HARDNESS[hit.id] ?? 0.6,
      };
    }
    this.mining.progress += dt;
    if (this.mining.progress < this.mining.duration) return;

    const { x, y, z, id } = this.mining;
    this.mining = null;
    this.world.set(x, y, z, 0);
    this.net?.sendEdit(x, y, z, 0);
    playBreak();
    const drop = dropFor(id);
    if (drop && this.inventory) {
      this.inventory.add(drop);
      this.opts.onInventory?.();
      this.updateHandItem();
    }
  }

  placeBlock() {
    const id = this.currentItemId();
    if (!id || !BLOCKS[id]) return false;
    const hit = this.getHit();
    if (!hit) return false;
    const x = hit.x + hit.nx;
    const y = hit.y + hit.ny;
    const z = hit.z + hit.nz;
    if (y < 0 || y >= 64 || x < 0 || z < 0 || x >= WORLD_SIZE || z >= WORLD_SIZE) return false;

    const current = this.world.get(x, y, z);
    const currentDef = BLOCKS[current];
    if (current !== 0 && !(currentDef && currentDef.liquid)) return false;

    const p = this.player.pos;
    const overlaps =
      p.x + 0.3 > x && p.x - 0.3 < x + 1 && p.y + 1.8 > y && p.y < y + 1 && p.z + 0.3 > z && p.z - 0.3 < z + 1;
    if (overlaps) return false;

    this.world.set(x, y, z, id);
    this.net?.sendEdit(x, y, z, id);
    playPlace();
    return true;
  }

  useSelected() {
    const slot = this.inventory?.at(this.slot);
    if (!slot) return;
    if (slot.id === APPLE) {
      if (this.survival?.eat()) {
        this.inventory.takeAt(this.slot, 1);
        this.opts.onInventory?.();
        this.updateHandItem();
      }
      return;
    }
    if (this.placeBlock()) {
      this.inventory.takeAt(this.slot, 1);
      this.opts.onInventory?.();
      this.updateHandItem();
    }
  }

  damagePlayer(amount) {
    if (!this.survival || this.survival.dead) return;
    this.survival.hurt(amount);
    if (this.survival.dead) this.die();
  }

  die() {
    this.mouseDown = false;
    this.mining = null;
    this.keys.clear();
    this.setActive(false);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock?.();
    this.pushHud();
    this.opts.onDeath?.();
  }

  respawn() {
    if (!this.survival || !this.player) return;
    this.survival.reset();
    this.player.pos = { ...this.spawnPoint };
    this.player.vel = { x: 0, y: 0, z: 0 };
    this.fallPeak = 0;
    this.mining = null;
    this.mouseDown = false;
    this.timeOfDay = 0.06;
    if (this.mobs) this.mobs.clear();
    this.pushHud();
  }

  updateSurvival(dt) {
    const s = this.survival;
    if (!s || s.dead) return;
    const p = this.player;
    if (!p.onGround) {
      this.fallPeak = Math.max(this.fallPeak, -p.vel.y);
    } else {
      if (this.fallPeak > 13) {
        this.damagePlayer(Math.min(16, 1 + Math.round((this.fallPeak - 13) / 3)));
      }
      this.fallPeak = 0;
    }
    const head = this.world.get(
      Math.floor(p.pos.x),
      Math.floor(p.pos.y + EYE_HEIGHT),
      Math.floor(p.pos.z),
    );
    s.update(dt, { sprinting: p.sprinting, headUnder: head === WATER_ID });
    if (s.dead) this.die();
  }

  nightness() {
    const t = this.timeOfDay;
    if (t < 0.45) return 0;
    if (t < 0.56) return (t - 0.45) / 0.11;
    if (t < 0.88) return 1;
    return Math.max(0, 1 - (t - 0.88) / 0.12);
  }

  advanceTime(dt) {
    this.timeOfDay = (this.timeOfDay + dt / DAY_LENGTH) % 1;
    const n = this.nightness();
    this.skyColor.copy(this.dayColor).lerp(this.nightColor, n);
    this.scene.background.copy(this.skyColor);
    this.scene.fog.color.copy(this.skyColor);
    const dim = 1 - 0.62 * n;
    this.materials.opaque.color.setScalar(dim);
    this.materials.water.color.setScalar(dim);
    this.materials.glass.color.setScalar(dim);
    this.materials.leaves.color.setScalar(dim);
    if (this.cloudMat) this.cloudMat.color.setScalar(1 - 0.55 * n);
  }

  pushHud() {
    if (!this.survival) return;
    const s = this.survival;
    this.opts.onSurvival?.({
      health: s.health,
      maxHealth: s.maxHealth,
      hunger: s.hunger,
      maxHunger: s.maxHunger,
      breath: s.breath,
      maxBreath: s.maxBreath,
      flash: s.hurtFlash,
      kills: s.kills,
      night: this.nightness(),
      mining: this.mining ? Math.min(1, this.mining.progress / this.mining.duration) : 0,
    });
  }

  tick() {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);

    const now = performance.now();
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > 0.08) dt = 0.08;
    if (dt < 0) dt = 0;

    if (this.player && this.active) {
      this.player.update(dt, this.inputState());
    }

    if (this.player) {
      this.camera.position.set(
        this.player.pos.x,
        this.player.pos.y + EYE_HEIGHT,
        this.player.pos.z,
      );
      this.camera.rotation.y = this.player.yaw;
      this.camera.rotation.x = this.player.pitch;
    }

    const moving =
      this.active &&
      (this.keys.has("KeyW") ||
        this.keys.has("KeyS") ||
        this.keys.has("KeyA") ||
        this.keys.has("KeyD") ||
        this.keys.has("ArrowUp") ||
        this.keys.has("ArrowDown") ||
        this.keys.has("ArrowLeft") ||
        this.keys.has("ArrowRight"));

    if (this.active && this.player) {
      if (this.mode === "survival") {
        this.advanceTime(dt);
        this.updateSurvival(dt);
        if (this.mobs) {
          this.mobs.update(dt, this.player, {
            nightness: this.nightness(),
            onDamage: (amount) => this.damagePlayer(amount),
          });
        }
      }
      if (this.mode === "survival" && this.mouseDown && !this.survival?.dead) this.mineTick(dt);
      else if (this.mining) this.mining = null;
    }

    if (this.hand) this.hand.update(dt, { moving, mining: !!this.mining });

    if (this.highlight) {
      const hit = this.getHit();
      if (hit) {
        this.highlight.visible = true;
        this.highlight.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
        const digging = !!(this.mining && this.mining.progress > 0);
        this.highlight.material.color.setHex(digging ? 0xf4f1e6 : 0x10130c);
        this.highlight.material.opacity = digging ? 0.9 : 0.6;
      } else {
        this.highlight.visible = false;
      }
    }

    if (this.clouds) {
      this.clouds.position.x += dt * 0.9;
      if (this.clouds.position.x > WORLD_SIZE) this.clouds.position.x -= WORLD_SIZE * 2;
    }

    this.frameCount++;
    this.fpsTimer += dt;
    if (this.fpsTimer >= 0.5) {
      this.fps = Math.round(this.frameCount / this.fpsTimer);
      this.frameCount = 0;
      this.fpsTimer = 0;
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.1) {
      this.hudTimer = 0;
      this.pushHud();
    }

    this.statsTimer += dt;
    if (this.statsTimer >= 0.25 && this.player) {
      this.statsTimer = 0;
      this.opts.onStats?.({
        x: Math.floor(this.player.pos.x),
        y: Math.floor(this.player.pos.y),
        z: Math.floor(this.player.pos.z),
        fps: this.fps,
        flying: this.player.flying,
        inWater: this.player.inWater,
      });
    }

    if (this.remotes.size) this.updateRemotePlayers(dt);
    if (this.net && this.active && this.player) {
      this.netTimer += dt;
      if (this.netTimer >= 0.1) {
        this.netTimer = 0;
        this.net.update(this.player.pos.x, this.player.pos.y, this.player.pos.z, this.player.yaw);
      }
    }

    this.renderer.autoClear = true;
    this.renderer.render(this.scene, this.camera);
    if (this.hand) {
      this.renderer.autoClear = false;
      this.hand.render(this.renderer);
      this.renderer.autoClear = true;
    }
  }

  dispose() {
    this.disposed = true;
    clearTimeout(this.lockTimer);
    if (this.raf) cancelAnimationFrame(this.raf);
    this.detachListeners();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock?.();
    if (this.mobs) this.mobs.dispose();
    if (this.hand) this.hand.dispose();
    [...this.remotes.keys()].forEach((seat) => this.removeRemotePlayer(seat));
    if (this.world) this.world.dispose();
    if (this.atlas) this.atlas.dispose();
    if (this.materials) Object.values(this.materials).forEach((m) => m.dispose());
    if (this.highlight) {
      this.highlight.geometry.dispose();
      this.highlight.material.dispose();
    }
    if (this.clouds) {
      this.clouds.children.forEach((m) => {
        m.geometry.dispose();
        m.material.dispose();
      });
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
  }
}