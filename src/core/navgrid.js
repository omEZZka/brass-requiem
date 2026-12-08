export class NavGrid {
  constructor(physics, bounds, cell = 0.75) { this.physics = physics; this.bounds = bounds; this.cell = cell; }
  build() {}
  findPath() { return null; }
  nearestWalkable(p) { return p; }
  heightAt() { return null; }
  walkable() { return true; }
}
