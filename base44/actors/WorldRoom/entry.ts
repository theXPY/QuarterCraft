import { Actor } from 'base44:runtime/actors';

// One shared public world. Every player generates the same terrain from this seed.
const WORLD_SEED = 1337;
const WORLD_SIZE = 128;
const WORLD_HEIGHT = 64;
const MAX_USERS = 16;
const MAX_EDITS = 20000;
const MAX_BLOCK_ID = 120;

const num = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const int = (value) => (Number.isInteger(value) ? value : null);

export default class WorldRoom extends Actor {
  users = new Map(); // conn.id -> { seat, skin, x, y, z, yaw, lastMove }
  edits = new Map(); // "x,y,z" -> [x, y, z, blockId]
  nextSeat = 1;

  async handleStart() {
    const saved = await this.storage.get('edits');
    if (Array.isArray(saved)) {
      this.edits = new Map(saved.map((e) => [`${e[0]},${e[1]},${e[2]}`, e]));
    }
    const seats = await this.storage.get('seats');
    if (Array.isArray(seats)) this.users = new Map(seats);
    for (const user of this.users.values()) {
      if (typeof user.kills !== 'number') user.kills = 0;
      if (typeof user.lastHit !== 'number') user.lastHit = 0;
      if (typeof user.lastHitAt !== 'number') user.lastHitAt = 0;
      if (typeof user.dead !== 'boolean') user.dead = false;
      if (user.lastAttacker === undefined) user.lastAttacker = null;
    }
    const live = new Set(this.getConnections().map((c) => c.id));
    for (const id of [...this.users.keys()]) if (!live.has(id)) this.users.delete(id);
    this.nextSeat = Math.max(0, ...[...this.users.values()].map((u) => u.seat)) + 1;
  }

  async handleConnect(conn) {
    if (!this.users.has(conn.id)) {
      if (this.users.size >= MAX_USERS) {
        conn.reject(4001, 'world full');
        return;
      }
      this.users.set(conn.id, {
        seat: this.nextSeat++,
        skin: 'classic',
        x: null,
        y: null,
        z: null,
        yaw: 0,
        lastMove: 0,
        lastHit: 0,
        lastHitAt: 0,
        kills: 0,
        dead: false,
        lastAttacker: null,
      });
      await this.saveSeats();
    }
    const user = this.users.get(conn.id);
    // A fresh connection is a fresh life, so a player who left while dead is not invulnerable.
    user.dead = false;
    user.lastAttacker = null;
    conn.send({ type: 'you', seat: user.seat });
    conn.send({
      type: 'init',
      seed: WORLD_SEED,
      edits: [...this.edits.values()],
      players: this.roster(),
    });
    this.broadcastPresence();
  }

  async handleMessage(conn, msg) {
    if (!msg || typeof msg !== 'object') return;
    const user = this.users.get(conn.id);
    if (!user) return;

    if (msg.type === 'skin') {
      if (typeof msg.skin === 'string' && msg.skin.length <= 24) {
        user.skin = msg.skin;
        this.broadcastPresence();
      }
      return;
    }

    if (msg.type === 'move') {
      const x = num(msg.x);
      const y = num(msg.y);
      const z = num(msg.z);
      if (x === null || y === null || z === null) return;
      const now = Date.now();
      if (now - user.lastMove < 40) return; // at most ~25 updates per second
      user.lastMove = now;
      user.x = x;
      user.y = y;
      user.z = z;
      user.yaw = num(msg.yaw) ?? 0;
      this.broadcast({ type: 'move', seat: user.seat, x: user.x, y: user.y, z: user.z, yaw: user.yaw });
      return;
    }

    if (msg.type === 'edit') {
      const x = int(msg.x);
      const y = int(msg.y);
      const z = int(msg.z);
      const id = int(msg.id);
      if (x === null || y === null || z === null || id === null) return;
      if (x < 0 || z < 0 || x >= WORLD_SIZE || z >= WORLD_SIZE || y < 0 || y >= WORLD_HEIGHT) return;
      if (id < 0 || id > MAX_BLOCK_ID) return;
      const key = `${x},${y},${z}`;
      if (!this.edits.has(key) && this.edits.size >= MAX_EDITS) return;
      this.edits.set(key, [x, y, z, id]);
      this.broadcast({ type: 'edit', x, y, z, id });
      await this.storage.put('edits', [...this.edits.values()]);
      return;
    }

    if (msg.type === 'hit') {
      const seat = int(msg.seat);
      if (seat === null || seat === user.seat) return;
      const target = this.findBySeat(seat);
      if (!target || target.dead) return;
      const now = Date.now();
      if (now - user.lastHit < 400) return;
      if (!this.inReach(user, target)) return;
      user.lastHit = now;
      target.lastHitAt = now;
      target.lastAttacker = user.seat;
      this.broadcast({ type: 'hit', from: user.seat, to: target.seat });
      return;
    }

    if (msg.type === 'killed') {
      if (user.dead) return;
      user.dead = true;
      const recent = Date.now() - user.lastHitAt < 10000;
      const killer = recent && user.lastAttacker !== null ? this.findBySeat(user.lastAttacker) : null;
      user.lastAttacker = null;
      if (killer && killer !== user) killer.kills += 1;
      this.broadcast({
        type: 'kill',
        killer: killer ? killer.seat : null,
        victim: user.seat,
        kills: killer ? killer.kills : 0,
      });
      return;
    }

    if (msg.type === 'respawn') {
      user.dead = false;
      user.lastAttacker = null;
    }
  }

  findBySeat(seat) {
    for (const user of this.users.values()) if (user.seat === seat) return user;
    return null;
  }

  inReach(a, b) {
    if (a.x === null || b.x === null) return false;
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const dz = a.z - b.z;
    return dx * dx + dy * dy + dz * dz <= 36;
  }

  async handleClose(conn) {
    this.users.delete(conn.id);
    await this.saveSeats();
    this.broadcastPresence();
  }

  roster() {
    return [...this.users.values()].map((u) => ({
      seat: u.seat,
      skin: u.skin,
      x: u.x,
      y: u.y,
      z: u.z,
      yaw: u.yaw,
    }));
  }

  broadcastPresence() {
    this.broadcast({ type: 'presence', players: this.roster() });
  }

  saveSeats() {
    return this.storage.put('seats', [...this.users.entries()]);
  }
}