// Lanternfall - walkable grid + A* pathfinding for a location.
// Built from the location's nav bounds, its heightAt() floor function and the furniture
// footprints registered by the props (B.block). Characters may step up/down at most
// MAX_STEP world px between neighbouring cells (stairs yes, balcony edge no).

const MAX_STEP = 12;

export class NavGrid {
  constructor(def, blocks = [], cell = 0.25) {
    const nb = def.nav || { x0: 0.25, y0: 0.25, x1: (def.size?.[0] ?? 16) - 0.25, y1: (def.size?.[1] ?? 12) - 0.25 };
    this.cell = cell;
    this.x0 = nb.x0; this.y0 = nb.y0;
    this.nx = Math.max(1, Math.floor((nb.x1 - nb.x0) / cell));
    this.ny = Math.max(1, Math.floor((nb.y1 - nb.y0) / cell));
    const n = this.nx * this.ny;
    this.ok = new Uint8Array(n);
    this.h = new Float32Array(n);
    for (let j = 0; j < this.ny; j++) for (let i = 0; i < this.nx; i++) {
      const [x, y] = this.centre(i, j);
      const k = j * this.nx + i;
      this.h[k] = def.heightAt?.(x, y) ?? 0;
      this.ok[k] = def.walkable ? (def.walkable(x, y) ? 1 : 0) : 1;
    }
    const pad = 0.1;
    for (const [bx, by, bw, bd, bz = 0] of blocks) {
      const i0 = Math.floor((bx - pad - this.x0) / cell), i1 = Math.ceil((bx + bw + pad - this.x0) / cell);
      const j0 = Math.floor((by - pad - this.y0) / cell), j1 = Math.ceil((by + bd + pad - this.y0) / cell);
      for (let j = Math.max(0, j0); j < Math.min(this.ny, j1); j++) for (let i = Math.max(0, i0); i < Math.min(this.nx, i1); i++) {
        const [x, y] = this.centre(i, j);
        if (x < bx - pad || x > bx + bw + pad || y < by - pad || y > by + bd + pad) continue;
        const k = j * this.nx + i;
        if (Math.abs(this.h[k] - bz) < 18) this.ok[k] = 0;
      }
    }
    for (const [bx, by, bw, bd] of def.navBlocks || []) {   // extra no-go areas declared by the map
      for (let j = 0; j < this.ny; j++) for (let i = 0; i < this.nx; i++) {
        const [x, y] = this.centre(i, j);
        if (x >= bx && x <= bx + bw && y >= by && y <= by + bd) this.ok[j * this.nx + i] = 0;
      }
    }
  }
  centre(i, j) { return [this.x0 + (i + 0.5) * this.cell, this.y0 + (j + 0.5) * this.cell]; }
  cellOf(x, y) {
    const i = Math.floor((x - this.x0) / this.cell), j = Math.floor((y - this.y0) / this.cell);
    if (i < 0 || j < 0 || i >= this.nx || j >= this.ny) return -1;
    return j * this.nx + i;
  }
  free(x, y) { const k = this.cellOf(x, y); return k >= 0 && this.ok[k] === 1; }
  heightAt(x, y) { const k = this.cellOf(x, y); return k >= 0 ? this.h[k] : 0; }

  /** Nearest walkable cell centre to (x, y), searching outwards in rings. */
  nearestFree(x, y, maxR = 24) {
    if (this.free(x, y)) return [x, y];
    const ci = Math.floor((x - this.x0) / this.cell), cj = Math.floor((y - this.y0) / this.cell);
    for (let r = 1; r <= maxR; r++) {
      let best = null, bd = Infinity;
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r) continue;
        if (i < 0 || j < 0 || i >= this.nx || j >= this.ny || !this.ok[j * this.nx + i]) continue;
        const [cx, cy] = this.centre(i, j);
        const d = (cx - x) ** 2 + (cy - y) ** 2;
        if (d < bd) { bd = d; best = [cx, cy]; }
      }
      if (best) return best;
    }
    return [x, y];
  }

  /** Straight walk possible from a to b without crossing blocked cells or ledges? */
  los(ax, ay, bx, by) {
    const dist = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(1, Math.ceil(dist / (this.cell * 0.4)));
    let prev = this.cellOf(ax, ay);
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const k = this.cellOf(ax + (bx - ax) * t, ay + (by - ay) * t);
      if (k < 0 || !this.ok[k]) return false;
      if (prev >= 0 && Math.abs(this.h[k] - this.h[prev]) > MAX_STEP) return false;
      prev = k;
    }
    return true;
  }

  /** A* path from (ax, ay) to (bx, by). Returns a list of world points (excluding the start). */
  find(ax, ay, bx, by) {
    [ax, ay] = this.nearestFree(ax, ay);
    [bx, by] = this.nearestFree(bx, by);
    const start = this.cellOf(ax, ay), goal = this.cellOf(bx, by);
    if (start < 0 || goal < 0) return [[bx, by]];
    if (start === goal || this.los(ax, ay, bx, by)) return [[bx, by]];
    const { nx, ny, ok, h } = this;
    const n = nx * ny;
    const g = new Float32Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), closed = new Uint8Array(n);
    const gx = goal % nx, gy = (goal / nx) | 0;
    const hf = k => { const dx = Math.abs(k % nx - gx), dy = Math.abs(((k / nx) | 0) - gy); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    const heap = new MinHeap();
    g[start] = 0; heap.push(start, hf(start));
    const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    let found = false;
    while (heap.size) {
      const k = heap.pop();
      if (k === goal) { found = true; break; }
      if (closed[k]) continue;
      closed[k] = 1;
      const i = k % nx, j = (k / nx) | 0;
      for (const [di, dj, c] of NB) {
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
        const q = jj * nx + ii;
        if (!ok[q] || closed[q] || Math.abs(h[q] - h[k]) > MAX_STEP) continue;
        if (di && dj && (!ok[j * nx + ii] || !ok[jj * nx + i])) continue;   // no corner cutting
        const ng = g[k] + c;
        if (ng < g[q]) { g[q] = ng; from[q] = k; heap.push(q, ng + hf(q)); }
      }
    }
    if (!found) return [[bx, by]];
    const cells = [];
    for (let k = goal; k !== start && k >= 0; k = from[k]) cells.push(k);
    cells.reverse();
    const pts = cells.map(k => this.centre(k % nx, (k / nx) | 0));
    pts[pts.length - 1] = [bx, by];
    // string-pull: skip intermediate points that have a clear straight line
    const out = [];
    let cx = ax, cy = ay, idx = 0;
    while (idx < pts.length) {
      let far = idx;
      for (let m = pts.length - 1; m > idx; m--) if (this.los(cx, cy, pts[m][0], pts[m][1])) { far = m; break; }
      out.push(pts[far]);
      [cx, cy] = pts[far];
      idx = far + 1;
    }
    return out;
  }
}

class MinHeap {
  constructor() { this.k = []; this.p = []; }
  get size() { return this.k.length; }
  push(key, pri) {
    const { k, p } = this;
    let i = k.length; k.push(key); p.push(pri);
    while (i > 0) {
      const u = (i - 1) >> 1;
      if (p[u] <= p[i]) break;
      [k[u], k[i]] = [k[i], k[u]]; [p[u], p[i]] = [p[i], p[u]]; i = u;
    }
  }
  pop() {
    const { k, p } = this;
    const top = k[0], lk = k.pop(), lp = p.pop();
    if (k.length) {
      k[0] = lk; p[0] = lp;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < k.length && p[l] < p[m]) m = l;
        if (r < k.length && p[r] < p[m]) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]]; [p[m], p[i]] = [p[i], p[m]]; i = m;
      }
    }
    return top;
  }
}
