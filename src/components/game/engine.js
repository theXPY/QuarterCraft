import * as THREE from "three";
import { World, WORLD_SIZE, SEA_LEVEL, WATER_ID } from "./world";
import { Player, EYE_HEIGHT } from "./player";
import { createAtlasTexture } from "./textures";
import {
  APPLE,
  BLOCKS,
  ECHO_CRYSTAL,
  ECHO_SHARD,
  HARDNESS,
  HOTBAR,
  ITEMS,
  PICKAXE_MINEABLE,
  RESONANCE_LANTERN,
  RAW_MUTTON,
  WOOL,
  dropFor,
} from "./blocks";
import { playBreak, playPlace, playHit, setSfxEnabled } from "./sfx";
import { Survival } from "./survival";
import { MobManager } from "./mobs";
import { Hand } from "./hand";
import { ParticleSystem } from "./particles";
import { CRAFTING_RECIPES, STORY_RECIPES } from "./recipes";
import { StoryCompanion } from "./StoryCompanion";
import { applyStoryOutcome, installStoryWorld, sanitizeStorySave } from "./story";

const SKY = 0x9ecfe8;
const NIGHT_SKY = 0x0a1024;
const DAY_LENGTH = 180;
const REACH = 6.5;
const SENSITIVITY = 0.0022;
const SKY_VERTEX_SHADER = `
  varying vec3 vSkyDirection;
  void main() {
    vSkyDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const SKY_FRAGMENT_SHADER = `
  uniform vec3 uSunDirection;
  uniform float uNight;
  uniform float uTime;
  varying vec3 vSkyDirection;

  float hash(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }

  void main() {
    vec3 direction = normalize(vSkyDirection);
    float height = smoothstep(-0.24, 0.78, direction.y);
    vec3 daySky = mix(vec3(0.78, 0.84, 0.88), vec3(0.19, 0.48, 0.73), height);
    vec3 nightSky = mix(vec3(0.035, 0.055, 0.10), vec3(0.006, 0.014, 0.045), height);
    float warmth = 1.0 - smoothstep(0.02, 0.62, abs(uSunDirection.y));
    daySky = mix(daySky, vec3(0.96, 0.48, 0.28), warmth * 0.48);
    vec3 sky = mix(daySky, nightSky, uNight);

    float sun = max(dot(direction, normalize(uSunDirection)), 0.0);
    float sunDisc = smoothstep(0.99958, 0.99988, sun) * (1.0 - uNight);
    sky += vec3(1.0, 0.72, 0.42) * pow(sun, 20.0) * 0.28 * (1.0 - uNight);
    sky = mix(sky, vec3(1.0, 0.91, 0.72), sunDisc);

    float moon = smoothstep(0.99962, 0.9999, dot(direction, -normalize(uSunDirection))) * uNight;
    sky = mix(sky, vec3(0.73, 0.83, 1.0), moon);
    float starSeed = hash(floor(direction * 430.0));
    float stars = step(0.9988, starSeed) * smoothstep(0.02, 0.28, direction.y) * uNight;
    sky += vec3(0.68, 0.78, 1.0) * stars * (0.65 + 0.35 * sin(uTime * 2.0 + starSeed * 90.0));

    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Engine {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.opts = opts;
    this.seed = opts.seed ?? 1;
    this.storyMode = opts.storyMode === true;
    this.mode = this.storyMode ? "survival" : opts.mode ?? "creative";
    this.skin = opts.skin ?? "classic";
    this.inventory = opts.inventory ?? null;
    this.storySave = this.storyMode ? sanitizeStorySave(opts.storySave) : null;
    this.storySite = null;
    this.storyStatusTimer = 0;
    this.storyDialogue = null;
    this.craftingStation = null;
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
    this.worldSaveTimer = null;
    this.positionSaveTimer = 0;
    this.worldSave = opts.worldSave && typeof opts.worldSave === "object" ? opts.worldSave : null;
    setSfxEnabled(opts.sfxEnabled !== false);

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
      antialias: (window.devicePixelRatio || 1) < 1.5 && window.innerWidth > 760,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(SKY);
    scene.fog = new THREE.Fog(SKY, 62, 152);
    this.scene = scene;
    this.createSky(scene);
    this.createLighting(scene);

    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 600);
    camera.rotation.order = "YXZ";
    this.camera = camera;

    const atlas = createAtlasTexture();
    this.atlas = atlas;
    const materials = {
      opaque: new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true }),
      water: new THREE.MeshPhongMaterial({
        map: atlas,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        shininess: 90,
        specular: 0x9bdcff,
      }),
      glass: new THREE.MeshPhongMaterial({
        map: atlas,
        vertexColors: true,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        shininess: 110,
        specular: 0xd8f2ff,
      }),
      leaves: new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, alphaTest: 0.5 }),
    };
    materials.water.onBeforeCompile = (shader) => {
      shader.uniforms.uWaveTime = { value: 0 };
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        "#include <common>\nuniform float uWaveTime;",
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        transformed.y += sin(position.x * 0.34 + uWaveTime * 1.15) * 0.018
          + cos(position.z * 0.27 - uWaveTime * 0.82) * 0.014;`,
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        "#include <common>\nuniform float uWaveTime;",
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        float ripple = pow(max(0.0, sin((vUv.x + vUv.y) * 88.0 + uWaveTime * 1.7)), 18.0);
        diffuseColor.rgb += vec3(0.10, 0.19, 0.25) * ripple;`,
      );
      this.waterShader = shader;
    };
    this.materials = materials;

    this.world = new World(this.seed);
    this.world.generate();
    if (!this.storyMode && this.worldSave?.edits) {
      this.world.applySavedEdits(this.worldSave.edits);
      this.world.computeLight();
    }
    if (this.storyMode) {
      this.storySite = installStoryWorld(this.world, this.storySave);
      this.world.computeLight();
    }
    scene.add(this.world.group);
    await this.world.buildAll(materials, (p) => this.opts.onProgress?.(p));
    if (this.disposed) return;

    this.player = new Player(this.world);
    const centerX = Math.floor(WORLD_SIZE / 2);
    const centerZ = Math.floor(WORLD_SIZE / 2);
    let spawn = null;
    for (let radius = 0; radius <= 16 && !spawn; radius++) {
      for (let dx = -radius; dx <= radius && !spawn; dx++) {
        for (let dz = -radius; dz <= radius; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== radius) continue;
          const x = centerX + dx;
          const z = centerZ + dz;
          const ground = this.world.surfaceHeight(x, z);
          if (ground <= SEA_LEVEL + 1) continue;
          let clear = true;
          for (let y = ground + 1; y <= ground + 8; y++) {
            if (this.world.get(x, y, z) !== 0) {
              clear = false;
              break;
            }
          }
          for (let offsetX = -2; offsetX <= 2 && clear; offsetX++) {
            for (let offsetZ = -2; offsetZ <= 2 && clear; offsetZ++) {
              for (let y = ground + 1; y <= ground + 4; y++) {
                if (this.world.get(x + offsetX, y, z + offsetZ) !== 0) {
                  clear = false;
                  break;
                }
              }
            }
          }
          if (clear) {
            spawn = { x, z, ground };
            break;
          }
        }
      }
    }
    const spawnPoint = spawn || {
      x: centerX,
      z: centerZ,
      ground: this.world.surfaceHeight(centerX, centerZ),
    };
    this.player.pos = {
      x: spawnPoint.x + 0.5,
      y: spawnPoint.ground + 1.05,
      z: spawnPoint.z + 0.5,
    };
    if (!this.storyMode && this.worldSave?.position) {
      const { x, y, z } = this.worldSave.position;
      if ([x, y, z].every((value) => Number.isFinite(value)) && y >= 1 && y < WORLD_HEIGHT) {
        this.player.pos = { x, y, z };
      }
    }
    if (!this.storyMode && Number.isFinite(this.worldSave?.timeOfDay)) {
      this.timeOfDay = this.worldSave.timeOfDay;
    }
    this.spawnPoint = { ...this.player.pos };
    this.updateLighting();

    if (this.mode === "survival") {
      this.survival = new Survival();
      if (!this.storyMode && this.worldSave?.survival) {
        const saved = this.worldSave.survival;
        if (Number.isFinite(saved.health)) this.survival.health = Math.max(0, Math.min(this.survival.maxHealth, saved.health));
        if (Number.isFinite(saved.hunger)) this.survival.hunger = Math.max(0, Math.min(this.survival.maxHunger, saved.hunger));
        if (Number.isFinite(saved.breath)) this.survival.breath = Math.max(0, Math.min(this.survival.maxBreath, saved.breath));
        if (Number.isInteger(saved.kills) && saved.kills >= 0) this.survival.kills = saved.kills;
      }
      this.mobs = new MobManager(this.world, this.scene);
    }
    if (this.storyMode) {
      this.storyCompanion = new StoryCompanion(
        this.scene,
        this.world,
        this.storySite.companionX,
        this.storySite.companionY,
        this.storySite.companionZ,
      );
    }

    this.hand = new Hand(this.skin);
    this.updateHandItem();

    this.createClouds();
    this.createHighlight();
    this.particles = new ParticleSystem(scene);
    this.onResize();
    this.attachListeners();

    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
    this.pushHud();
    this.pushStoryStatus();
    this.opts.onReady?.();
  }

  createSky(scene) {
    this.skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uSunDirection: { value: new THREE.Vector3(1, 0.2, 0.2).normalize() },
        uNight: { value: 0 },
        uTime: { value: 0 },
      },
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: true,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(550, 32, 24), this.skyMaterial);
    this.skyDome.renderOrder = -100;
    this.skyDome.frustumCulled = false;
    scene.add(this.skyDome);
  }

  createLighting(scene) {
    this.hemisphereLight = new THREE.HemisphereLight(0xd8efff, 0x5b5945, 1.05);
    scene.add(this.hemisphereLight);

    this.sunLight = new THREE.DirectionalLight(0xffe6c1, 2.1);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.left = -64;
    this.sunLight.shadow.camera.right = 64;
    this.sunLight.shadow.camera.top = 64;
    this.sunLight.shadow.camera.bottom = -64;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 220;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.035;
    this.shadowFrame = 0;
    scene.add(this.sunLight, this.sunLight.target);

    this.sunDirection = new THREE.Vector3();
    this.warmSunColor = new THREE.Color(0xffd49a);
    this.noonSunColor = new THREE.Color(0xfff3d9);
    this.dayAmbientColor = new THREE.Color(0xd8efff);
    this.nightAmbientColor = new THREE.Color(0x687aab);
    this.dayGroundColor = new THREE.Color(0x5b5945);
    this.nightGroundColor = new THREE.Color(0x171d34);
  }

  updateLighting() {
    if (!this.sunDirection || !this.sunLight) return;
    const angle = this.timeOfDay * Math.PI * 2;
    this.sunDirection.set(Math.cos(angle), Math.sin(angle), 0.24).normalize();
    const night = this.nightness();
    const player = this.player?.pos || { x: WORLD_SIZE / 2, y: 30, z: WORLD_SIZE / 2 };

    this.sunLight.position.set(
      player.x + this.sunDirection.x * 140,
      player.y + this.sunDirection.y * 140,
      player.z + this.sunDirection.z * 140,
    );
    this.sunLight.target.position.set(player.x, player.y, player.z);
    this.sunLight.target.updateMatrixWorld();
    this.sunLight.intensity = 2.15 * (1 - night) + 0.04;
    this.sunLight.color.copy(this.warmSunColor).lerp(this.noonSunColor, Math.min(1, Math.abs(this.sunDirection.y) * 1.6));
    this.hemisphereLight.intensity = 0.38 + (1 - night) * 0.72;
    this.hemisphereLight.color.copy(this.dayAmbientColor).lerp(this.nightAmbientColor, night);
    this.hemisphereLight.groundColor.copy(this.dayGroundColor).lerp(this.nightGroundColor, night);
    this.skyMaterial.uniforms.uSunDirection.value.copy(this.sunDirection);
    this.skyMaterial.uniforms.uNight.value = night;
  }

  createClouds() {
    const group = new THREE.Group();
    const material = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.82,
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
      mesh.castShadow = false;
      mesh.receiveShadow = false;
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
    const maxPixelRatio = width < 760 ? 1.35 : 1.75;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
    const shadowSize = width < 760 ? 512 : 1024;
    if (this.sunLight && this.sunLight.shadow.mapSize.x !== shadowSize) {
      this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
      this.sunLight.shadow.needsUpdate = true;
    }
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
    clearTimeout(this.lockTimer);
    if (this.fallback) {
      this.setActive(true);
      return;
    }
    try {
      const result = this.canvas.requestPointerLock?.();
      if (result && typeof result.catch === "function") result.catch(() => this.enableFallback());
    } catch (error) {
      this.enableFallback();
    }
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
        this.attackMob();
      } else {
        this.breakBlock();
      }
    } else if (event.button === 2) {
      if (this.mode === "survival") {
        const hit = this.getHit();
        if (hit && BLOCKS[hit.id]?.craftingStation) this.openCrafting("table");
        else this.useSelected();
      }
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
    if (this.storyMode && code === "KeyE" && this.active && !event.repeat) {
      event.preventDefault();
      this.interactStory();
      return;
    }
    if (code === "KeyC" && this.active && this.mode === "survival") {
      event.preventDefault();
      this.openCrafting("hand");
      return;
    }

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
    this.hand?.setItem(BLOCKS[id] || ITEMS[id] ? id : null);
  }

  openCrafting(station) {
    if (this.mode !== "survival" || this.craftingStation) return;
    this.craftingStation = station;
    this.setActive(false);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock?.();
    this.opts.onCrafting?.(station);
  }

  closeCrafting(resume = true) {
    if (!this.craftingStation) return;
    this.craftingStation = null;
    this.opts.onCrafting?.(null);
    if (resume) this.requestLock();
  }

  exportWorldState() {
    if (!this.world || !this.player) return null;
    return {
      version: 1,
      seed: this.seed,
      mode: this.mode,
      position: { ...this.player.pos },
      inventory: this.inventory?.snapshot() ?? [],
      edits: this.world.exportEdits(),
      timeOfDay: this.timeOfDay,
      survival: this.survival
        ? {
            health: this.survival.health,
            hunger: this.survival.hunger,
            breath: this.survival.breath,
            kills: this.survival.kills,
          }
        : null,
    };
  }

  scheduleWorldSave() {
    if (this.storyMode || !this.world) return;
    clearTimeout(this.worldSaveTimer);
    this.worldSaveTimer = setTimeout(() => {
      if (!this.disposed) this.opts.onWorldSave?.(this.exportWorldState());
    }, 450);
  }

  canCraft(recipeId) {
    if (this.mode !== "survival" || !this.craftingStation || !this.inventory) return false;
    const recipes = this.storyMode ? [...CRAFTING_RECIPES, ...STORY_RECIPES] : CRAFTING_RECIPES;
    const recipe = recipes.find((entry) => entry.id === recipeId);
    if (!recipe || (recipe.station === "table" && this.craftingStation !== "table")) return false;
    if (!recipe.ingredients.every(({ id, count }) => this.inventory.count(id) >= count)) return false;
    return this.inventory.canAddAfter(
      recipe.output.id,
      recipe.output.count,
      recipe.ingredients,
    );
  }

  craft(recipeId) {
    if (!this.canCraft(recipeId)) return false;
    const recipes = this.storyMode ? [...CRAFTING_RECIPES, ...STORY_RECIPES] : CRAFTING_RECIPES;
    const recipe = recipes.find((entry) => entry.id === recipeId);
    recipe.ingredients.forEach(({ id, count }) => this.inventory.remove(id, count));
    const added = this.inventory.add(recipe.output.id, recipe.output.count);
    if (!added) return false;
    this.updateHandItem();
    this.opts.onInventory?.();
    this.scheduleWorldSave();
    if (this.storyMode && recipeId === "resonance-lantern" && this.storySave.stage === "craft-lantern") {
      this.updateStorySave({ stage: "activate-anchor" });
      this.opts.onStoryNotice?.("The lantern is tuned. Bring it to the Echo Cairn and press E.");
    }
    playPlace();
    return true;
  }

  updateStorySave(patch) {
    if (!this.storyMode) return;
    this.storySave = {
      ...this.storySave,
      ...patch,
      inventory: this.inventory?.snapshot() ?? this.storySave.inventory,
    };
    this.opts.onStorySave?.(this.storySave);
    this.pushStoryStatus();
  }

  pushStoryStatus() {
    if (!this.storyMode || !this.player || !this.storySite) return;
    const stage = this.storySave.stage;
    const companion = this.storyCompanion?.group.position || {
      x: this.storySite.companionX,
      z: this.storySite.companionZ,
    };
    const target =
      stage === "meet"
        ? companion
        : stage === "find-crystal"
          ? { x: this.storySite.crystalX + 0.5, z: this.storySite.crystalZ + 0.5 }
          : stage === "craft-lantern"
            ? { x: this.storySite.stationX, z: this.storySite.stationZ }
            : { x: this.storySite.x + 0.5, z: this.storySite.z + 0.5 };
    const dx = target.x - this.player.pos.x;
    const dz = target.z - this.player.pos.z;
    const companionDistance = Math.hypot(
      this.player.pos.x - companion.x,
      this.player.pos.z - companion.z,
    );
    const siteDistance = Math.hypot(
      this.player.pos.x - (this.storySite.x + 0.5),
      this.player.pos.z - (this.storySite.z + 0.5),
    );
    const stationDistance = Math.hypot(
      this.player.pos.x - this.storySite.stationX,
      this.player.pos.z - this.storySite.stationZ,
    );
    let interaction = "";
    if (stage === "complete") {
      interaction = "";
    } else if (stage === "activate-anchor" && siteDistance < 3.5) {
      interaction = "E · OPEN THE ECHO";
    } else if (stage === "find-crystal" && siteDistance < 5) {
      interaction = "LEFT CLICK · MINE THE ECHO CRYSTAL";
    } else if (stage === "craft-lantern" && stationDistance < 3.5) {
      interaction = "RIGHT CLICK · OPEN WORKBENCH";
    } else if (companionDistance < 3) {
      interaction = "E · TALK TO TAVI";
    }
    this.opts.onStoryStatus?.({
      stage,
      choice: this.storySave.choice,
      distance: Math.hypot(dx, dz),
      bearing: Math.atan2(dx, -dz) + this.player.yaw,
      interaction,
    });
  }

  openStoryDialogue(dialogue) {
    this.storyDialogue = dialogue;
    this.setActive(false);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock?.();
    this.opts.onStoryDialogue?.(dialogue);
  }

  dismissStoryDialogue(advance = false, resume = true) {
    if (!this.storyDialogue) return;
    if (advance && this.storyDialogue.advanceStage) {
      this.updateStorySave({ stage: this.storyDialogue.advanceStage });
    }
    this.storyDialogue = null;
    this.opts.onStoryDialogue?.(null);
    if (resume) this.requestLock();
  }

  closeStoryChoice(resume = true) {
    this.opts.onStoryChoice?.(false);
    if (resume) this.requestLock();
  }

  interactStory() {
    const stage = this.storySave.stage;
    const player = this.player.pos;
    const companion = this.storyCompanion.group.position;
    const companionDistance = Math.hypot(player.x - companion.x, player.z - companion.z);
    const siteDistance = Math.hypot(
      player.x - (this.storySite.x + 0.5),
      player.z - (this.storySite.z + 0.5),
    );

    if (stage === "meet" && companionDistance < 3.5) {
      this.openStoryDialogue({
        title: "The river stopped listening",
        text: "I'm Tavi. The river went silent in a single breath, and now the hills answer with a low hum. The blue crystal at the cairn is still singing. Bring me a shard; the old workbench can shape it into a Resonance Lantern.",
        advanceStage: "find-crystal",
      });
      return;
    }

    if (stage === "activate-anchor" && siteDistance < 3.5) {
      if (this.inventory?.count(RESONANCE_LANTERN)) {
        this.setActive(false);
        if (document.pointerLockElement === this.canvas) document.exitPointerLock?.();
        this.opts.onStoryChoice?.(true);
      } else {
        this.openStoryDialogue({
          title: "A quiet, waiting stone",
          text: "The cairn is ready, but the lantern is missing. Craft one at the camp workbench, then bring its light back here.",
        });
      }
      return;
    }

    const reminders = {
      meet: "Tavi is waiting at the trail camp. Press E when you are close.",
      "find-crystal": "The humming crystal sits in the Echo Cairn, just beyond the gravel trail. Mine it with the left mouse button.",
      "craft-lantern": "Use the camp workbench to craft a Resonance Lantern. The fallen oak logs nearby are enough for its wooden parts.",
      "activate-anchor": "Carry the lantern to the cairn and press E beside the stone.",
      complete:
        this.storySave.choice === "anchor"
          ? "The spring is steady now. Given time, green will return to the valley."
          : "The new channel is alive with water. The river has found its own way home.",
    };
    this.openStoryDialogue({
      title: stage === "complete" ? "The valley remembers" : "Tavi's field notes",
      text: reminders[stage],
    });
  }

  resolveStoryChoice(choice) {
    if (
      !this.storyMode ||
      this.storySave.stage !== "activate-anchor" ||
      (choice !== "anchor" && choice !== "release") ||
      !this.inventory?.remove(RESONANCE_LANTERN, 1)
    ) {
      return false;
    }
    applyStoryOutcome(this.world, this.storySite, choice);
    this.opts.onInventory?.();
    this.updateStorySave({ stage: "complete", choice });
    this.updateHandItem();
    this.opts.onStoryChoice?.(false);
    this.openStoryDialogue({
      title: "The valley remembers",
      text:
        choice === "anchor"
          ? "Tavi kneels beside the new spring. The water runs clear and slow, and a green light settles into the cairn. “We gave the valley room to heal,” Tavi says. The hills fall quiet."
          : "The old stone opens with a rush. Water threads through the cairn and carves a bright new channel. Tavi laughs as the hills answer with birdsong. “The river chose its own road.”",
    });
    return true;
  }

  setSlot(index) {
    this.slot = index;
    this.updateHandItem();
  }

  setSkin(id) {
    this.skin = id;
    this.hand?.setSkin(id);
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
    this.particles?.burst(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, hit.id, 9);
    this.world.set(hit.x, hit.y, hit.z, 0);
    this.scheduleWorldSave();
    playBreak();
  }

  attackMob() {
    if (!this.mobs || !this.camera) return;
    const direction = new THREE.Vector3();
    this.camera.getWorldDirection(direction);
    const result = this.mobs.tryAttack(this.camera.position, direction);
    if (result) {
      const position = this.camera.position.clone().addScaledVector(direction, 2);
      this.particles?.burst(position.x, position.y, position.z, "mob", 7, 0.8);
    }
    if (result === "kill-zombie" && this.survival) this.survival.kills += 1;
    if (result === "kill-sheep" && this.inventory) {
      this.inventory.add(WOOL, 1);
      this.inventory.add(RAW_MUTTON, Math.random() < 0.65 ? 1 : 0);
      this.opts.onInventory?.();
      this.opts.onStoryNotice?.("The sheep left Wool and Raw Mutton.");
    }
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
      const selected = this.inventory?.at(this.slot);
      const tool = ITEMS[selected?.id];
      const miningMultiplier =
        PICKAXE_MINEABLE.has(hit.id) && tool?.miningMultiplier ? tool.miningMultiplier : 1;
      this.mining = {
        x: hit.x,
        y: hit.y,
        z: hit.z,
        id: hit.id,
        progress: 0,
        duration: (HARDNESS[hit.id] ?? 0.6) * miningMultiplier,
      };
    }
    this.mining.progress += dt;
    if (this.mining.progress < this.mining.duration) return;

    const { x, y, z, id } = this.mining;
    const selected = this.inventory?.at(this.slot);
    const tool = ITEMS[selected?.id];
    const canHarvest = !PICKAXE_MINEABLE.has(id) || !!tool?.miningMultiplier;
    this.mining = null;
    if (this.storyMode && id === ECHO_CRYSTAL && !this.inventory?.canAdd(ECHO_SHARD)) {
      this.opts.onStoryNotice?.("Free an inventory slot before mining the Echo Crystal.");
      return;
    }
    this.particles?.burst(x + 0.5, y + 0.5, z + 0.5, id, 9);
    this.world.set(x, y, z, 0);
    playBreak();
    this.scheduleWorldSave();
    const drop = dropFor(id);
    let inventoryChanged = false;
    if (drop && canHarvest && this.inventory) {
      inventoryChanged = this.inventory.add(drop) || inventoryChanged;
    }
    if (PICKAXE_MINEABLE.has(id) && tool?.miningMultiplier && this.inventory?.damageAt(this.slot)) {
      inventoryChanged = true;
    }
    if (inventoryChanged) {
      this.opts.onInventory?.();
      this.updateHandItem();
    }
    if (this.storyMode && id === ECHO_CRYSTAL && this.storySave.stage === "find-crystal") {
      this.updateStorySave({ stage: "craft-lantern" });
      this.opts.onStoryNotice?.("Echo Shard collected. Craft the Resonance Lantern at the camp workbench.");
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
    this.particles?.burst(x + 0.5, y + 0.5, z + 0.5, id, 4, 0.45);
    playPlace();
    this.scheduleWorldSave();
    return true;
  }

  useSelected() {
    const slot = this.inventory?.at(this.slot);
    if (!slot) return;
    const food = ITEMS[slot.id]?.food;
    if (food) {
      if (this.survival?.eat(food)) {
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
    this.scene.fog.color.copy(this.skyColor);
    if (this.cloudMat) this.cloudMat.color.setScalar(1 - 0.42 * n);
    this.updateLighting();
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
    this.storyCompanion?.update(this.player, dt);
    if (this.skyDome) this.skyDome.position.copy(this.camera.position);
    if (this.skyMaterial) this.skyMaterial.uniforms.uTime.value = now * 0.001;
    if (this.waterShader) this.waterShader.uniforms.uWaveTime.value = now * 0.001;
    this.particles?.update(dt);
    if (this.sunLight && this.player) {
      const position = this.player.pos;
      this.sunLight.position.set(
        position.x + this.sunDirection.x * 140,
        position.y + this.sunDirection.y * 140,
        position.z + this.sunDirection.z * 140,
      );
      this.sunLight.target.position.set(position.x, position.y, position.z);
      this.shadowFrame++;
      if (this.shadowFrame % 4 === 0) this.sunLight.shadow.needsUpdate = true;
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

    if (!this.storyMode && this.player) {
      this.positionSaveTimer += dt;
      if (this.positionSaveTimer >= 5) {
        this.positionSaveTimer = 0;
        this.scheduleWorldSave();
      }
    }

    if (this.storyMode) {
      this.storyStatusTimer += dt;
      if (this.storyStatusTimer >= 0.2) {
        this.storyStatusTimer = 0;
        this.pushStoryStatus();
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
    if (!this.disposed && !this.storyMode && this.world && this.player) {
      this.opts.onWorldSave?.(this.exportWorldState());
    }
    this.disposed = true;
    clearTimeout(this.lockTimer);
    clearTimeout(this.worldSaveTimer);
    if (this.raf) cancelAnimationFrame(this.raf);
    this.detachListeners();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock?.();
    if (this.mobs) this.mobs.dispose();
    if (this.storyCompanion) this.storyCompanion.dispose();
    if (this.hand) this.hand.dispose();
    if (this.particles) this.particles.dispose();
    if (this.world) this.world.dispose();
    if (this.atlas) this.atlas.dispose();
    if (this.materials) Object.values(this.materials).forEach((m) => m.dispose());
    if (this.skyDome) {
      this.skyDome.geometry.dispose();
      this.skyMaterial.dispose();
    }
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