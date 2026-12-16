import { BLOCKS, ITEMS } from "./blocks";

export const SLOT_COUNT = 27;

export class Inventory {
  constructor() {
    this.slots = new Array(SLOT_COUNT).fill(null);
  }

  reset() {
    this.slots = new Array(SLOT_COUNT).fill(null);
  }

  restore(slots) {
    this.slots = new Array(SLOT_COUNT).fill(null);
    if (!Array.isArray(slots)) return;
    slots.slice(0, SLOT_COUNT).forEach((slot, index) => {
      if (!slot || !Number.isInteger(slot.id) || !Number.isInteger(slot.count) || slot.count < 1) {
        return;
      }
      if (!ITEMS[slot.id] && !BLOCKS[slot.id]) return;
      this.slots[index] = { ...slot };
    });
  }

  count(id) {
    return this.slots.reduce((total, slot) => total + (slot?.id === id ? slot.count : 0), 0);
  }

  canAdd(id, count = 1) {
    if (!id || count <= 0) return false;
    if (ITEMS[id]?.maxDurability) {
      return this.slots.filter((slot) => !slot).length >= count;
    }
    return this.slots.some((slot) => slot?.id === id) || this.slots.some((slot) => !slot);
  }

  canAddAfter(id, count = 1, deductions = []) {
    if (!id || count <= 0) return false;
    const slots = this.snapshot();
    for (const deduction of deductions) {
      let remaining = deduction.count;
      for (let i = 0; i < slots.length && remaining > 0; i++) {
        const slot = slots[i];
        if (slot?.id !== deduction.id) continue;
        const removed = Math.min(slot.count, remaining);
        slot.count -= removed;
        remaining -= removed;
        if (slot.count <= 0) slots[i] = null;
      }
      if (remaining > 0) return false;
    }

    if (ITEMS[id]?.maxDurability) {
      return slots.filter((slot) => !slot).length >= count;
    }
    return slots.some((slot) => slot?.id === id) || slots.some((slot) => !slot);
  }

  add(id, count = 1) {
    if (!this.canAdd(id, count)) return false;
    const item = ITEMS[id];
    if (item?.maxDurability) {
      for (let i = 0; i < count; i++) {
        const empty = this.slots.findIndex((slot) => !slot);
        this.slots[empty] = {
          id,
          count: 1,
          durability: item.maxDurability,
          maxDurability: item.maxDurability,
        };
      }
      return true;
    }

    const existing = this.slots.find((slot) => slot && slot.id === id);
    if (existing) {
      existing.count += count;
      return true;
    }
    const empty = this.slots.findIndex((slot) => !slot);
    if (empty === -1) return false;
    this.slots[empty] = { id, count };
    return true;
  }

  at(index) {
    return this.slots[index] || null;
  }

  remove(id, count = 1) {
    if (count <= 0 || this.count(id) < count) return false;
    let remaining = count;
    for (let i = 0; i < this.slots.length && remaining > 0; i++) {
      const slot = this.slots[i];
      if (slot?.id !== id) continue;
      const removed = Math.min(slot.count, remaining);
      slot.count -= removed;
      remaining -= removed;
      if (slot.count <= 0) this.slots[i] = null;
    }
    return true;
  }

  takeAt(index, count = 1) {
    const slot = this.slots[index];
    if (!slot || count <= 0) return false;
    slot.count -= count;
    if (slot.count <= 0) this.slots[index] = null;
    return true;
  }

  move(fromIndex, toIndex) {
    if (
      fromIndex < 0
      || fromIndex >= SLOT_COUNT
      || toIndex < 0
      || toIndex >= SLOT_COUNT
      || fromIndex === toIndex
      || !this.slots[fromIndex]
    ) return false;
    const source = this.slots[fromIndex];
    const target = this.slots[toIndex];
    if (!target) {
      this.slots[toIndex] = source;
      this.slots[fromIndex] = null;
      return true;
    }
    if (target.id === source.id && !ITEMS[target.id]?.maxDurability) {
      target.count += source.count;
      this.slots[fromIndex] = null;
      return true;
    }
    this.slots[toIndex] = source;
    this.slots[fromIndex] = target;
    return true;
  }

  damageAt(index) {
    const slot = this.slots[index];
    if (slot?.durability == null) return false;
    if (slot.durability <= 1) this.slots[index] = null;
    else slot.durability--;
    return true;
  }

  snapshot() {
    return this.slots.map((slot) => (slot ? { ...slot } : null));
  }
}