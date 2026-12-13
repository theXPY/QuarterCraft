import { base44 } from "@/api/base44Client";

export const PUBLIC_ROOM = "public";
export const SERVER_SEED = 1337;

// Thin client for the WorldRoom actor: sends our position and block edits,
// and hands everyone else's updates to the engine.
export class NetClient {
  constructor({ onCount, onHit, onKill } = {}) {
    this.engine = null;
    this.players = new Map();
    this.init = null;
    this.seat = null;
    this.skin = "classic";
    this.onCount = onCount;
    this.onHit = onHit;
    this.onKill = onKill;
    this.room = null;
    this.sub = null;
    this.lastSend = 0;
    this.lastAttack = 0;
    this.closed = false;
  }

  connect(skin) {
    this.skin = skin;
    let connId = null;
    try {
      connId = sessionStorage.getItem("qc:conn");
      if (!connId) {
        connId = crypto.randomUUID();
        sessionStorage.setItem("qc:conn", connId);
      }
    } catch {
      connId = crypto.randomUUID();
    }
    try {
      this.room = base44.actors.WorldRoom(PUBLIC_ROOM).connect({ id: connId });
      this.sub = this.room.subscribe((msg) => this.handle(msg));
    } catch (err) {
      console.error("QuarterCraft multiplayer unavailable", err);
      this.room = null;
      this.sub = null;
    }
  }

  setSkin(skin) {
    this.skin = skin;
    this.room?.send({ type: "skin", skin });
  }

  handle(msg) {
    if (this.closed || !msg || typeof msg !== "object") return;
    switch (msg.type) {
      case "you":
        this.seat = msg.seat;
        this.room?.send({ type: "skin", skin: this.skin });
        break;
      case "init":
        this.init = msg;
        this.merge(msg.players);
        this.flushEdits();
        this.sync();
        break;
      case "presence":
        this.merge(msg.players);
        this.sync();
        this.onCount?.(this.players.size);
        break;
      case "move": {
        const player = this.players.get(msg.seat);
        if (player) {
          player.x = msg.x;
          player.y = msg.y;
          player.z = msg.z;
          player.yaw = msg.yaw;
        }
        this.engine?.moveRemote(msg.seat, msg);
        break;
      }
      case "edit":
        this.engine?.applyRemoteEdit(msg.x, msg.y, msg.z, msg.id);
        break;
      case "hit":
        if (msg.to === this.seat) this.onHit?.(msg);
        break;
      case "kill":
        this.onKill?.(msg);
        break;
      default:
        break;
    }
  }

  merge(list) {
    if (!Array.isArray(list)) return;
    this.players.clear();
    list.forEach((p) => {
      if (p && Number.isInteger(p.seat)) this.players.set(p.seat, { ...p });
    });
    this.onCount?.(this.players.size);
  }

  sync() {
    const engine = this.engine;
    if (!engine) return;
    this.players.forEach((p) => {
      if (p.seat === this.seat) return;
      engine.setRemotePlayer(p.seat, p);
    });
    [...engine.remotes.keys()].forEach((seat) => {
      if (seat !== this.seat && !this.players.has(seat)) engine.removeRemotePlayer(seat);
    });
  }

  flushEdits() {
    const engine = this.engine;
    if (!engine || !this.init || !Array.isArray(this.init.edits)) return;
    if (!engine.world || !engine.world.autoRebuild) return;
    this.init.edits.forEach((e) => {
      if (Array.isArray(e) && e.length === 4) engine.applyRemoteEdit(e[0], e[1], e[2], e[3]);
    });
    this.init.edits = null;
  }

  // Called once the world is generated and can accept remote players and edits.
  attach(engine) {
    this.engine = engine;
    this.flushEdits();
    this.sync();
  }

  attack(seat) {
    if (!this.room || seat === this.seat) return;
    const now = Date.now();
    if (now - this.lastAttack < 350) return;
    this.lastAttack = now;
    this.room.send({ type: "hit", seat });
  }

  notifyDeath() {
    this.room?.send({ type: "killed" });
  }

  notifyRespawn() {
    this.room?.send({ type: "respawn" });
  }

  update(x, y, z, yaw) {
    if (!this.room) return;
    const now = Date.now();
    if (now - this.lastSend < 100) return;
    this.lastSend = now;
    this.room.send({ type: "move", x, y, z, yaw });
  }

  sendEdit(x, y, z, id) {
    this.room?.send({ type: "edit", x, y, z, id });
  }

  close() {
    this.closed = true;
    try {
      this.sub?.unsubscribe();
      this.room?.close();
    } catch {
      /* socket already gone */
    }
    this.room = null;
    this.sub = null;
    this.engine = null;
  }
}