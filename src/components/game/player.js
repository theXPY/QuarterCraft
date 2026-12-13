import { WORLD_SIZE, WATER_ID } from "./world";

const RADIUS = 0.3;
const HEIGHT = 1.8;
export const EYE_HEIGHT = 1.62;

export class Player {
  constructor(world) {
    this.world = world;
    this.pos = { x: WORLD_SIZE / 2 + 0.5, y: 40, z: WORLD_SIZE / 2 + 0.5 };
    this.vel = { x: 0, y: 0, z: 0 };
    this.yaw = Math.PI * 0.75;
    this.pitch = -0.15;
    this.onGround = false;
    this.flying = false;
    this.sprinting = false;
    this.inWater = false;
  }

  collidesAt(x, y, z) {
    const minX = Math.floor(x - RADIUS + 1e-4);
    const maxX = Math.floor(x + RADIUS - 1e-4);
    const minY = Math.floor(y + 1e-4);
    const maxY = Math.floor(y + HEIGHT - 1e-4);
    const minZ = Math.floor(z - RADIUS + 1e-4);
    const maxZ = Math.floor(z + RADIUS - 1e-4);

    for (let bx = minX; bx <= maxX; bx++) {
      for (let by = minY; by <= maxY; by++) {
        for (let bz = minZ; bz <= maxZ; bz++) {
          if (this.world.isSolid(bx, by, bz)) return true;
        }
      }
    }
    return false;
  }

  hasGround(x, z) {
    const y = Math.floor(this.pos.y - 0.08);
    return (
      this.world.isSolid(Math.floor(x - RADIUS), y, Math.floor(z - RADIUS)) ||
      this.world.isSolid(Math.floor(x + RADIUS), y, Math.floor(z - RADIUS)) ||
      this.world.isSolid(Math.floor(x - RADIUS), y, Math.floor(z + RADIUS)) ||
      this.world.isSolid(Math.floor(x + RADIUS), y, Math.floor(z + RADIUS))
    );
  }

  update(dt, input) {
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const step = dt / steps;
    for (let i = 0; i < steps; i++) this.step(step, input);
  }

  step(dt, input) {
    const world = this.world;
    const feet = world.get(
      Math.floor(this.pos.x),
      Math.floor(this.pos.y + 0.4),
      Math.floor(this.pos.z),
    );
    this.inWater = feet === WATER_ID;

    const sneak = !!input.sneak;
    const sprint = this.sprinting && !sneak;
    let speed;
    if (this.flying) speed = sprint ? 18 : 9.5;
    else if (this.inWater) speed = 3.8;
    else if (sneak) speed = 1.9;
    else if (sprint) speed = 7.4;
    else speed = 4.6;

    let mx = 0;
    let mz = 0;
    if (input.forward) mz -= 1;
    if (input.back) mz += 1;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    const len = Math.hypot(mx, mz);
    if (len > 0) {
      mx /= len;
      mz /= len;
    }
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    this.vel.x = (mx * cos + mz * sin) * speed;
    this.vel.z = (-mx * sin + mz * cos) * speed;

    if (this.flying) {
      this.vel.y = 0;
      if (input.jump) this.vel.y = speed * 0.85;
      else if (sneak) this.vel.y = -speed * 0.85;
    } else if (this.inWater) {
      this.vel.y -= 9 * dt;
      if (input.jump) this.vel.y = 3.6;
      this.vel.y = Math.max(this.vel.y, -3.4);
    } else {
      this.vel.y -= 26 * dt;
      if (this.vel.y < -55) this.vel.y = -55;
      if (input.jump && this.onGround) {
        this.vel.y = 8.6;
        this.onGround = false;
      }
    }

    this.onGround = false;

    // X axis
    const nextX = this.pos.x + this.vel.x * dt;
    if (!this.collidesAt(nextX, this.pos.y, this.pos.z)) {
      const ledgeBlocked =
        !this.flying && sneak && this.onGround === false && !this.hasGround(nextX, this.pos.z);
      if (!ledgeBlocked) this.pos.x = nextX;
      else this.vel.x = 0;
    } else {
      this.vel.x = 0;
    }

    // Z axis
    const nextZ = this.pos.z + this.vel.z * dt;
    if (!this.collidesAt(this.pos.x, this.pos.y, nextZ)) {
      const ledgeBlocked = !this.flying && sneak && !this.hasGround(this.pos.x, nextZ);
      if (!ledgeBlocked) this.pos.z = nextZ;
      else this.vel.z = 0;
    } else {
      this.vel.z = 0;
    }

    // Y axis
    const nextY = this.pos.y + this.vel.y * dt;
    if (!this.collidesAt(this.pos.x, nextY, this.pos.z)) {
      this.pos.y = nextY;
    } else {
      if (this.vel.y < 0) this.onGround = true;
      this.vel.y = 0;
    }

    const limit = WORLD_SIZE - 0.6;
    this.pos.x = Math.max(0.6, Math.min(limit, this.pos.x));
    this.pos.z = Math.max(0.6, Math.min(limit, this.pos.z));
    if (this.pos.y < -20) {
      this.pos.y = 45;
      this.vel.y = 0;
    }
  }
}