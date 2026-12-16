import * as THREE from "three";
import { WORLD_SIZE, WATER_ID } from "./world";

const MAX_MOBS = 8;
const SPAWN_INTERVAL = 3.2;
const ZOMBIE = { hp: 12, speed: 1.8, damage: 3, reach: 1.6, aggro: 26 };
const SHEEP = { hp: 8, speed: 2.2, wander: 0.7 };

export class MobManager {
  constructor(world, scene) {
    this.world = world;
    this.scene = scene;
    this.mobs = [];
    this.timer = 1.5;
    this.box = new THREE.BoxGeometry(1, 1, 1);
    this.materials = {
      skin: new THREE.MeshBasicMaterial({ color: 0x5f8a46 }),
      shirt: new THREE.MeshBasicMaterial({ color: 0x2f5f8a }),
      pants: new THREE.MeshBasicMaterial({ color: 0x2b2f45 }),
    };
  }

  groundY(x, z, fromY) {
    const bx = Math.floor(x);
    const bz = Math.floor(z);
    const start = Math.floor(fromY) + 1;
    for (let y = start + 1; y >= start - 2; y--) {
      const below = this.world.isSolid(bx, y - 1, bz);
      const free = !this.world.isSolid(bx, y, bz) && !this.world.isSolid(bx, y + 1, bz);
      if (below && free && this.world.get(bx, y - 1, bz) !== WATER_ID) return y;
    }
    return null;
  }

  createMob(x, y, z, kind = "zombie") {
    const group = new THREE.Group();
    const part = (w, h, d, mat, px, py, pz) => {
      const mesh = new THREE.Mesh(this.box, mat);
      mesh.scale.set(w, h, d);
      mesh.position.set(px, py, pz);
      group.add(mesh);
      return mesh;
    };

    let armL = null;
    let armR = null;
    let legL = null;
    let legR = null;
    if (kind === "sheep") {
      const wool = new THREE.MeshBasicMaterial({ color: 0xe8e5d7 });
      const face = new THREE.MeshBasicMaterial({ color: 0x7b6856 });
      part(0.78, 0.48, 0.48, wool, 0, 0.82, 0);
      part(0.42, 0.38, 0.38, face, 0, 0.82, 0.38);
      legL = part(0.16, 0.46, 0.16, face, -0.28, 0.36, 0.24);
      legR = part(0.16, 0.46, 0.16, face, 0.28, 0.36, 0.24);
      this.materials.wool = wool;
      this.materials.face = face;
    } else {
      part(0.5, 0.5, 0.5, this.materials.skin, 0, 1.5, 0);
      part(0.52, 0.72, 0.28, this.materials.shirt, 0, 0.92, 0);
      armL = part(0.16, 0.66, 0.16, this.materials.skin, -0.34, 0.98, 0);
      armR = part(0.16, 0.66, 0.16, this.materials.skin, 0.34, 0.98, 0);
      legL = part(0.2, 0.72, 0.2, this.materials.pants, -0.13, 0.36, 0);
      legR = part(0.2, 0.72, 0.2, this.materials.pants, 0.13, 0.36, 0);
      armL.rotation.x = -1.4;
      armR.rotation.x = -1.4;
    }

    group.position.set(x, y, z);
    this.scene.add(group);

    const mob = {
      group,
      legL,
      legR,
      kind,
      hp: kind === "sheep" ? SHEEP.hp : ZOMBIE.hp,
      cooldown: 0,
      flash: 0,
      phase: Math.random() * 6,
    };
    this.mobs.push(mob);
    return mob;
  }

  spawnNear(player, kind = "zombie") {
    for (let attempt = 0; attempt < 12; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 15 + Math.random() * 12;
      const x = Math.max(2, Math.min(WORLD_SIZE - 2, player.pos.x + Math.cos(angle) * dist));
      const z = Math.max(2, Math.min(WORLD_SIZE - 2, player.pos.z + Math.sin(angle) * dist));
      const y = this.groundY(x, z, player.pos.y + 1);
      if (y === null) continue;
      if (Math.hypot(x - player.pos.x, z - player.pos.z) < 11) continue;
      this.createMob(x, y, z, kind);
      return true;
    }
    return false;
  }

  remove(mob) {
    this.scene.remove(mob.group);
    const index = this.mobs.indexOf(mob);
    if (index !== -1) this.mobs.splice(index, 1);
  }

  clear() {
    this.mobs.slice().forEach((mob) => this.remove(mob));
  }

  update(dt, player, ctx) {
    if (ctx.nightness > 0.5 && this.mobs.length < MAX_MOBS) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = SPAWN_INTERVAL;
        this.spawnNear(player);
      }
    }
    const sheepCount = this.mobs.filter((mob) => mob.kind === "sheep").length;
    if (ctx.nightness < 0.25 && sheepCount < 3 && this.mobs.length < MAX_MOBS) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = 4.5;
        this.spawnNear(player, "sheep");
      }
    }

    this.mobs.slice().forEach((mob) => {
      const pos = mob.group.position;
      const dx = player.pos.x - pos.x;
      const dz = player.pos.z - pos.z;
      const dist = Math.hypot(dx, dz);

      if (ctx.nightness < 0.15 && dist > 18) {
        this.remove(mob);
        return;
      }

      if (mob.kind === "sheep") {
        if (ctx.nightness > 0.45) {
          this.remove(mob);
          return;
        }
        mob.phase += dt;
        let dxDir = Math.cos(mob.phase * SHEEP.wander);
        let dzDir = Math.sin(mob.phase * SHEEP.wander * 0.7);
        if (dist < 8) {
          dxDir = -(dx / Math.max(dist, 0.001));
          dzDir = -(dz / Math.max(dist, 0.001));
        }
        const step = SHEEP.speed * dt * (dist < 8 ? 1 : 0.22);
        const nx = pos.x + dxDir * step;
        const nz = pos.z + dzDir * step;
        const gy = this.groundY(nx, nz, pos.y);
        if (gy !== null && Math.abs(gy - pos.y) < 1.4) {
          pos.x = nx;
          pos.z = nz;
          pos.y += (gy - pos.y) * Math.min(1, dt * 8);
        }
        mob.group.rotation.y = Math.atan2(dxDir, dzDir);
        if (mob.legL) mob.legL.rotation.x = Math.sin(mob.phase * 5) * 0.35;
        if (mob.legR) mob.legR.rotation.x = -Math.sin(mob.phase * 5) * 0.35;
        mob.cooldown = Math.max(0, mob.cooldown - dt);
        return;
      }

      mob.cooldown = Math.max(0, mob.cooldown - dt);
      if (mob.flash > 0) {
        mob.flash -= dt;
        const scale = 1 + Math.max(0, mob.flash) * 0.5;
        mob.group.scale.setScalar(scale);
      } else {
        mob.group.scale.setScalar(1);
      }

      if (dist < ZOMBIE.aggro && dist > 0.9) {
        const step = ZOMBIE.speed * dt;
        const nx = pos.x + (dx / dist) * step;
        const nz = pos.z + (dz / dist) * step;
        const gy = this.groundY(nx, nz, pos.y);
        if (gy !== null && Math.abs(gy - pos.y) < 1.4) {
          pos.x = nx;
          pos.z = nz;
          pos.y += (gy - pos.y) * Math.min(1, dt * 8);
        }
        mob.group.rotation.y = Math.atan2(dx, dz);
        mob.phase += dt * 7;
        mob.legL.rotation.x = Math.sin(mob.phase) * 0.5;
        mob.legR.rotation.x = -Math.sin(mob.phase) * 0.5;
      } else {
        mob.legL.rotation.x *= 0.9;
        mob.legR.rotation.x *= 0.9;
      }

      if (dist < ZOMBIE.reach && Math.abs(player.pos.y - pos.y) < 2 && mob.cooldown <= 0) {
        mob.cooldown = 1.1;
        ctx.onDamage?.(ZOMBIE.damage);
      }
    });
  }

  tryAttack(origin, direction, reach = 3.8) {
    let target = null;
    let bestDot = 0.55;

    this.mobs.forEach((mob) => {
      const pos = mob.group.position;
      const to = new THREE.Vector3(pos.x - origin.x, pos.y + 0.9 - origin.y, pos.z - origin.z);
      const dist = to.length();
      if (dist > reach) return;
      const dot = to.normalize().dot(direction);
      if (dot > bestDot) {
        bestDot = dot;
        target = mob;
      }
    });

    if (!target) return null;
    target.hp -= 4;
    target.flash = 0.22;
    if (target.hp <= 0) {
      this.remove(target);
      return target.kind === "sheep" ? "kill-sheep" : "kill-zombie";
    }
    return "hit";
  }

  dispose() {
    this.clear();
    this.box.dispose();
    Object.values(this.materials).forEach((mat) => mat.dispose());
  }
}