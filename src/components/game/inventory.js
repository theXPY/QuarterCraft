export const SLOT_COUNT = 10;

export class Inventory {
  constructor() {
    this.slots = new Array(SLOT_COUNT).fill(null);
  }

  reset() {
    this.slots = new Array(SLOT_COUNT).fill(null);
  }

  add(id, count = 1) {
    if (!id || count <= 0) return;
    const existing = this.slots.find((slot) => slot && slot.id === id);
    if (existing) {
      existing.count += count;
      return;
    }
    const empty = this.slots.findIndex((slot) => !slot);
    if (empty === -1) return;
    this.slots[empty] = { id, count };
  }

  at(index) {
    return this.slots[index] || null;
  }

  takeAt(index, count = 1) {
    const slot = this.slots[index];
    if (!slot) return false;
    slot.count -= count;
    if (slot.count <= 0) this.slots[index] = null;
    return true;
  }

  snapshot() {
    return this.slots.map((slot) => (slot ? { id: slot.id, count: slot.count } : null));
  }
}