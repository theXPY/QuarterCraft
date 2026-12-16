const MAX_HEALTH = 20;
const MAX_HUNGER = 20;
const MAX_BREATH = 10;

export class Survival {
  constructor() {
    this.reset();
  }

  reset() {
    this.maxHealth = MAX_HEALTH;
    this.health = MAX_HEALTH;
    this.maxHunger = MAX_HUNGER;
    this.hunger = MAX_HUNGER;
    this.maxBreath = MAX_BREATH;
    this.breath = MAX_BREATH;
    this.dead = false;
    this.kills = 0;
    this.exhaustion = 0;
    this.regenTimer = 0;
    this.starveTimer = 0;
    this.drownTimer = 0;
    this.hurtFlash = 0;
  }

  hurt(amount) {
    if (this.dead) return;
    this.health = Math.max(0, this.health - amount);
    this.hurtFlash = 0.5;
    if (this.health <= 0) this.dead = true;
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  eat(amount = 6) {
    if (this.dead || this.hunger >= this.maxHunger - 0.5) return false;
    this.hunger = Math.min(this.maxHunger, this.hunger + amount);
    return true;
  }

  update(dt, ctx) {
    if (this.dead) return;
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 1.8);

    if (ctx.headUnder) {
      this.breath = Math.max(0, this.breath - dt);
      if (this.breath <= 0) {
        this.drownTimer += dt;
        if (this.drownTimer >= 1) {
          this.drownTimer = 0;
          this.hurt(1);
        }
      }
    } else {
      this.breath = Math.min(this.maxBreath, this.breath + dt * 4);
      this.drownTimer = 0;
    }

    this.exhaustion += dt * (ctx.sprinting ? 0.3 : 0.11);
    if (this.exhaustion >= 4) {
      this.exhaustion -= 4;
      this.hunger = Math.max(0, this.hunger - 1);
    }

    if (this.hunger <= 0) {
      this.regenTimer = 0;
      this.starveTimer += dt;
      if (this.starveTimer >= 4) {
        this.starveTimer = 0;
        this.hurt(1);
      }
    } else if (this.hunger >= 17 && this.health < this.maxHealth) {
      this.regenTimer += dt;
      if (this.regenTimer >= 4) {
        this.regenTimer = 0;
        this.heal(1);
        this.exhaustion += 1.5;
      }
    } else {
      this.regenTimer = 0;
    }
  }
}