export class Weapons {
  constructor() {
    this.current = 'wpn_wrench';
    this.owned = ['wpn_wrench'];
    this.ammo = { rivets: 30, shells: 0, coils: 0, cells: 0, grenades: 0 };
    this.spread = 0;
  }
  async init() {}
  give(id) { if (!this.owned.includes(id)) this.owned.push(id); this.current = id; }
  has(id) { return this.owned.includes(id); }
  select(id) { if (this.has(id)) this.current = id; }
  next() {}
  prev() {}
  addAmmo(type, n) { this.ammo[type] = Math.max(0, (this.ammo[type] || 0) + n); }
  hasAmmo(type) { return (this.ammo[type] || 0) > 0; }
  ammoCounts() { return { ...this.ammo }; }
  update() {}
  getAmmo(type) { return { mag: 0, reserve: this.ammo[type] || 0 }; }
  hudInfo() { return { mag: 0, magSize: 0, reserve: 0, name: this.current, reloading: null }; }
  slots() { return this.owned.map((id) => ({ id, name: id, active: id === this.current, owned: true })); }
  reset() { this.owned = ['wpn_wrench']; this.current = 'wpn_wrench'; this.ammo = { rivets: 30, shells: 0, coils: 0, cells: 0, grenades: 0 }; }
  toJSON() { return { owned: [...this.owned], current: this.current, ammo: { ...this.ammo } }; }
  fromJSON(d) { if (d.owned) this.owned = [...d.owned]; if (d.current) this.current = d.current; if (d.ammo) this.ammo = { ...this.ammo, ...d.ammo }; }
}
