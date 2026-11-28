// Lanternfall - painting toolkit.
// Procedural "painted" art primitives used by every location background and the overworld map.
// Everything renders at 1920x1080 (16:9) on an HTML canvas.

export const W = 1920;
export const H = 1080;

// ---------- randomness ----------
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rr = (r, a, b) => a + r() * (b - a);
export const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- value noise ----------
export function makeNoise(seed) {
  const r = rng(seed);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const vals = new Float32Array(256);
  for (let i = 0; i < 256; i++) vals[i] = r();
  const fade = t => t * t * (3 - 2 * t);
  const h = (x, y) => vals[perm[(perm[x & 255] + (y & 255)) & 511]];
  function n2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const u = fade(x - xi), v = fade(y - yi);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
  }
  function fbm(x, y, oct = 4) {
    let s = 0, a = 0.5, f = 1, n = 0;
    for (let i = 0; i < oct; i++) { s += a * n2(x * f + i * 17.3, y * f - i * 9.1); n += a; a *= 0.5; f *= 2.03; }
    return s / n;
  }
  return { n2, fbm };
}

// ---------- color ----------
export function hex(c) {
  if (Array.isArray(c)) return c;
  c = c.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const n = parseInt(c, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a, b, t) {
  a = hex(a); b = hex(b);
  return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
}
export function rgba(c, a = 1) { c = hex(c); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
export function shade(c, amt) { return amt >= 0 ? mix(c, '#ffffff', amt) : mix(c, '#000000', -amt); }
export function css(c) { return rgba(c, 1); }

// ---------- canvas helpers ----------
export function makeCanvas(w = W, h = H) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

/** Vertical gradient fill. stops: [[t, color, alpha?], ...] */
export function vgrad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  for (const [t, c, a = 1] of stops) g.addColorStop(t, rgba(c, a));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/** Soft radial glow. */
export function glow(ctx, x, y, r, color, alpha = 0.5, op = 'lighter') {
  ctx.save();
  ctx.globalCompositeOperation = op;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.35, rgba(color, alpha * 0.45));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** Darkened edges. */
export function vignette(ctx, strength = 0.55, color = '#000') {
  const g = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.35, W / 2, H * 0.5, H * 1.05);
  g.addColorStop(0, rgba(color, 0));
  g.addColorStop(1, rgba(color, strength));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/** Fine film grain + paper texture so flat fills feel painted. */
export function grain(ctx, amount = 14, seed = 3) {
  const r = rng(seed);
  const tile = makeCanvas(256, 256);
  const t = tile.getContext('2d');
  const img = t.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (r() - 0.5) * 2 * amount;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  t.putImageData(img, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/**
 * Builds a low-resolution procedural texture and returns it as a canvas.
 * fn(u, v) -> [r, g, b, a(0..1)] where u,v are 0..1.
 * Low res textures upscaled with smoothing give a soft, painterly wash.
 */
export function texture(w, h, fn) {
  const c = makeCanvas(w, h);
  const t = c.getContext('2d');
  const img = t.createImageData(w, h);
  let i = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = fn(x / w, y / h, x, y);
      img.data[i++] = r; img.data[i++] = g; img.data[i++] = b; img.data[i++] = (a ?? 1) * 255;
    }
  }
  t.putImageData(img, 0, 0);
  return c;
}

export function drawSoft(ctx, canvas, x, y, w, h, alpha = 1, op = 'source-over') {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = op;
  ctx.drawImage(canvas, x, y, w, h);
  ctx.restore();
}

/** Drifting mist band built from noise. */
export function mist(ctx, noise, y, h, color, alpha = 0.5, scale = 4, seedOff = 0) {
  const c = hex(color);
  const tex = texture(240, Math.max(8, Math.round(h / 8)), (u, v) => {
    const n = noise.fbm(u * scale + seedOff, v * 2 + seedOff, 4);
    const edge = Math.sin(v * Math.PI);
    return [c[0], c[1], c[2], clamp((n - 0.35) * 2.2) * edge * alpha];
  });
  drawSoft(ctx, tex, 0, y, W, h);
}

/** Painterly short brush strokes. colorFn(r, x, y) -> css color */
export function strokes(ctx, r, count, area, colorFn, opts = {}) {
  const { len = [6, 16], width = [1.5, 3], angle = [-Math.PI / 2 - 0.4, -Math.PI / 2 + 0.4], scaleY = null, alpha = 1 } = opts;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.globalAlpha = alpha;
  for (let i = 0; i < count; i++) {
    const x = rr(r, area.x, area.x + area.w);
    const yt = opts.bias ? Math.pow(r(), opts.bias) : r();
    const y = area.y + yt * area.h;
    const s = scaleY ? scaleY(y) : 1;
    const l = rr(r, len[0], len[1]) * s;
    const a = rr(r, angle[0], angle[1]);
    ctx.strokeStyle = colorFn(r, x, y);
    ctx.lineWidth = rr(r, width[0], width[1]) * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rr(r, -2, 2), y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.restore();
}

/** Wobbly closed blob path (rocks, bushes, puddles). */
export function blobPath(ctx, cx, cy, rx, ry, r, wobble = 0.18, pts = 14, flatBottom = false) {
  ctx.beginPath();
  const verts = [];
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const k = 1 + rr(r, -wobble, wobble);
    let y = cy + Math.sin(a) * ry * k;
    if (flatBottom && Math.sin(a) > 0.3) y = Math.min(y, cy + ry * 0.45);
    verts.push([cx + Math.cos(a) * rx * k, y]);
  }
  for (let i = 0; i < pts; i++) {
    const p0 = verts[i], p1 = verts[(i + 1) % pts];
    const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
    if (i === 0) ctx.moveTo(mx, my);
    else ctx.quadraticCurveTo(p0[0], p0[1], mx, my);
  }
  const p0 = verts[0], p1 = verts[1];
  ctx.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
  ctx.closePath();
}

/** Light shafts fanning from a point. */
export function rays(ctx, ox, oy, angles, length, width, color, alpha = 0.12) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const a of angles) {
    const dx = Math.cos(a), dy = Math.sin(a);
    const px = -dy, py = dx;
    const g = ctx.createLinearGradient(ox, oy, ox + dx * length, oy + dy * length);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(0.6, rgba(color, alpha * 0.5));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(ox + px * width * 0.15, oy + py * width * 0.15);
    ctx.lineTo(ox + dx * length + px * width, oy + dy * length + py * width);
    ctx.lineTo(ox + dx * length - px * width, oy + dy * length - py * width);
    ctx.lineTo(ox - px * width * 0.15, oy - py * width * 0.15);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---------- nature props ----------

/**
 * Evergreen pine: drooping, needle-fringed tiers with an uneven silhouette.
 * light: {color, side:+1 lit from right / -1 from left, amt}
 */
export function pine(ctx, x, base, h, w, color, r, light = null, detail = 1) {
  const trunkH = h * 0.08;
  ctx.fillStyle = css(shade(color, -0.4));
  ctx.fillRect(x - w * 0.04, base - trunkH * 1.6, w * 0.08, trunkH * 1.6);
  const tiers = 6 + Math.floor(r() * 4);
  const crownH = h - trunkH;
  const lean = rr(r, -0.04, 0.04) * w;
  const side = light?.side ?? 1;
  for (let i = 0; i < tiers; i++) {
    const f = i / tiers;
    const cx = x + lean * f;
    const by = base - trunkH - crownH * Math.pow(f, 0.95) * 0.84;
    const tw = (w / 2) * Math.pow(1 - f, 0.9) * rr(r, 0.78, 1.15) + 3;
    const th = (crownH / tiers) * rr(r, 1.7, 2.2);
    const apexY = by - th;
    // tier outline: bowed edges + drooping saw-tooth bottom
    const path = new Path2D();
    path.moveTo(cx, apexY);
    path.quadraticCurveTo(cx + tw * 0.35, apexY + th * 0.45, cx + tw, by + th * 0.12);
    const tips = 3 + Math.floor(tw / 14);
    for (let k = 1; k <= tips * 2; k++) {
      const t = k / (tips * 2);
      const px = cx + tw - tw * 2 * t;
      const py = by + (k % 2 ? -th * rr(r, 0.12, 0.22) : th * rr(r, 0.02, 0.14));
      path.lineTo(px, py);
    }
    path.quadraticCurveTo(cx - tw * 0.35, apexY + th * 0.45, cx, apexY);
    path.closePath();
    const tierCol = shade(color, rr(r, -0.05, 0.04) - 0.08 * (1 - f));
    ctx.fillStyle = css(tierCol);
    ctx.fill(path);
    if (detail > 0.5 && tw > 10) {
      // needle fringe along the bottom edge
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = css(shade(tierCol, -0.25));
      ctx.lineWidth = Math.max(1, w * 0.012);
      const n = Math.floor(tw / 3);
      for (let k = 0; k < n; k++) {
        const t = r();
        const px = cx - tw + tw * 2 * t;
        const py = by + rr(r, -th * 0.18, th * 0.06);
        const dir = px < cx ? -1 : 1;
        ctx.beginPath(); ctx.moveTo(px, py - 4); ctx.lineTo(px + dir * rr(r, 1, 5), py + rr(r, 3, 9)); ctx.stroke();
      }
      ctx.restore();
    }
    if (light) {
      ctx.save();
      ctx.clip(path);
      const g = ctx.createLinearGradient(cx - tw * side * 0.1, 0, cx + tw * side, 0);
      g.addColorStop(0, rgba(light.color, 0));
      g.addColorStop(1, rgba(light.color, light.amt ?? 0.35));
      ctx.fillStyle = g;
      ctx.fillRect(cx - tw - 4, apexY - 4, tw * 2 + 8, th * 1.4);
      const g2 = ctx.createLinearGradient(0, by - th * 0.45, 0, by + th * 0.1);
      g2.addColorStop(0, 'rgba(0,0,0,0)');
      g2.addColorStop(1, 'rgba(0,0,0,0.32)');
      ctx.fillStyle = g2;
      ctx.fillRect(cx - tw - 4, by - th * 0.45, tw * 2 + 8, th * 0.7);
      ctx.restore();
      // rim light on the sun side
      if ((light.amt ?? 0) > 0.15) {
        ctx.save();
        ctx.strokeStyle = rgba(light.color, Math.min(0.7, light.amt * 1.3));
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, apexY);
        ctx.quadraticCurveTo(cx + side * tw * 0.35, apexY + th * 0.45, cx + side * tw, by + th * 0.1);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
}

/** Bushy undergrowth silhouette along a horizon line (hides the base of tree layers). */
export function undergrowth(ctx, y, h, color, r, light = null) {
  ctx.save();
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.moveTo(-20, y + h);
  let x = -20;
  while (x < W + 40) {
    const bw = rr(r, 30, 90);
    const bh = rr(r, h * 0.35, h);
    ctx.quadraticCurveTo(x + bw * 0.1, y + h - bh, x + bw * 0.5, y + h - bh);
    ctx.quadraticCurveTo(x + bw * 0.9, y + h - bh, x + bw, y + h - bh * rr(r, 0.2, 0.5));
    x += bw;
  }
  ctx.lineTo(W + 40, y + h + 400);
  ctx.lineTo(-20, y + h + 400);
  ctx.closePath();
  ctx.fill();
  if (light) {
    ctx.clip();
    glow(ctx, light.x, y, light.r, light.color, light.amt, 'source-over');
  }
  ctx.restore();
}

/** A hanging evergreen bough made of needle fans (foreground framing). */
export function bough(ctx, x, y, len, dir, r, col = '#0e1a17', tip = '#2b4637') {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#120d09'; ctx.lineWidth = 12;
  const cx = x + dir * len * 0.5, cy = y + len * 0.05, ex = x + dir * len, ey = y + len * 0.22;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
  const fans = Math.floor(len / 9);
  for (let i = 0; i < fans; i++) {
    const t = (i + r()) / fans;
    const bx = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * cx + t * t * ex + rr(r, -8, 8);
    const by = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy + t * t * ey + rr(r, -6, 10);
    const size = rr(r, 30, 70) * (1 - t * 0.4);
    for (let k = 0; k < 14; k++) {
      const a = Math.PI / 2 + rr(r, -1.7, 1.7) + dir * 0.35;
      const l = size * rr(r, 0.35, 1);
      ctx.strokeStyle = r() > 0.8 ? css(tip) : css(shade(col, rr(r, -0.2, 0.25)));
      ctx.lineWidth = rr(r, 2.5, 5);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + Math.cos(a) * l * 0.5, by + Math.sin(a) * l * 0.4, bx + Math.cos(a) * l, by + Math.sin(a) * l);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Fern: arching fronds of small leaflets. */
export function fern(ctx, x, y, size, color, r, flip = 1) {
  ctx.save();
  ctx.lineCap = 'round';
  const fronds = 5 + Math.floor(r() * 4);
  for (let i = 0; i < fronds; i++) {
    const a = -Math.PI / 2 + (i / (fronds - 1) - 0.5) * 2.4 * flip + rr(r, -0.15, 0.15);
    const len = size * rr(r, 0.6, 1);
    const col = shade(color, rr(r, -0.15, 0.15));
    ctx.strokeStyle = css(shade(col, -0.2));
    ctx.lineWidth = 2;
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len * 0.8 + len * 0.25;
    const cx = x + Math.cos(a) * len * 0.5, cy = y + Math.sin(a) * len * 0.75 - len * 0.1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
    // leaflets
    const n = 9;
    for (let k = 1; k < n; k++) {
      const t = k / n;
      const px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * cx + t * t * ex;
      const py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy + t * t * ey;
      const ll = size * 0.16 * (1 - t * 0.7);
      ctx.strokeStyle = css(shade(col, (t - 0.5) * 0.2));
      ctx.lineWidth = 3.2 * (1 - t * 0.5);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a + s * 1.1) * ll, py + Math.sin(a + s * 1.1) * ll + ll * 0.4);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** Mossy boulder with lit top. */
export function boulder(ctx, x, y, rx, ry, stone, moss, r, lightCol = '#ffe2a8') {
  ctx.save();
  // contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + ry * 0.55, rx * 1.15, ry * 0.25, 0, 0, Math.PI * 2); ctx.fill();
  blobPath(ctx, x, y, rx, ry, r, 0.12, 12, true);
  const g = ctx.createLinearGradient(x - rx, y - ry, x + rx * 0.6, y + ry);
  g.addColorStop(0, css(shade(stone, 0.18)));
  g.addColorStop(0.5, css(stone));
  g.addColorStop(1, css(shade(stone, -0.5)));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  // cracks & speckles
  strokes(ctx, r, 40, { x: x - rx, y: y - ry, w: rx * 2, h: ry * 2 }, () => rgba(shade(stone, -0.4), 0.5), { len: [4, 14], width: [1, 2], angle: [0, Math.PI] });
  // moss cap
  ctx.fillStyle = css(moss);
  blobPath(ctx, x - rx * 0.1, y - ry * 0.75, rx * 0.95, ry * 0.5, r, 0.25, 12);
  ctx.fill();
  strokes(ctx, r, 120, { x: x - rx, y: y - ry * 1.2, w: rx * 1.9, h: ry * 0.9 }, (rn) => css(shade(moss, rr(rn, -0.2, 0.3))), { len: [3, 8], width: [2, 3.5] });
  glow(ctx, x + rx * 0.3, y - ry * 0.8, rx * 0.9, lightCol, 0.18, 'soft-light');
  ctx.restore();
}

/** Glowing mushroom. */
export function mushroom(ctx, x, y, s, capCol, glowCol, r) {
  ctx.save();
  ctx.fillStyle = '#d8cdb4';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.12, y);
  ctx.quadraticCurveTo(x - s * 0.18, y - s * 0.5, x - s * 0.06, y - s * 0.8);
  ctx.lineTo(x + s * 0.08, y - s * 0.8);
  ctx.quadraticCurveTo(x + s * 0.15, y - s * 0.45, x + s * 0.12, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = css(capCol);
  ctx.beginPath();
  ctx.ellipse(x, y - s * 0.8, s * 0.42, s * 0.28, rr(r, -0.2, 0.2), Math.PI, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = rgba('#ffffff', 0.55);
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + rr(r, -s * 0.28, s * 0.28), y - s * 0.85 - rr(r, 0, s * 0.12), s * 0.04, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  glow(ctx, x, y - s * 0.8, s * 1.6, glowCol, 0.35);
}

// ---------- architecture helpers ----------

/** Wooden plank texture fill for a rectangle (vertical or horizontal grain). */
export function planks(ctx, x, y, w, h, base, r, { horizontal = true, plank = 34, seams = 0.5 } = {}) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const n = Math.ceil((horizontal ? h : w) / plank);
  for (let i = 0; i < n; i++) {
    const col = shade(base, rr(r, -0.12, 0.1));
    ctx.fillStyle = css(col);
    if (horizontal) ctx.fillRect(x, y + i * plank, w, plank);
    else ctx.fillRect(x + i * plank, y, plank, h);
    // grain
    strokes(ctx, r, horizontal ? w / 10 : h / 10,
      horizontal ? { x, y: y + i * plank + 2, w, h: plank - 4 } : { x: x + i * plank + 2, y, w: plank - 4, h },
      () => rgba(shade(col, -0.25), 0.35),
      { len: [20, 60], width: [1, 1.6], angle: horizontal ? [-0.03, 0.03] : [Math.PI / 2 - 0.03, Math.PI / 2 + 0.03] });
    ctx.fillStyle = rgba('#000', seams);
    if (horizontal) ctx.fillRect(x, y + i * plank, w, 2);
    else ctx.fillRect(x + i * plank, y, 2, h);
  }
  ctx.restore();
}

/** Rough cut stone blocks (walls, hearths). */
export function stoneBlocks(ctx, x, y, w, h, base, r, { bw = 70, bh = 44, mortar = '#1d1712' } = {}) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = css(mortar);
  ctx.fillRect(x, y, w, h);
  for (let row = 0, yy = y; yy < y + h; row++, yy += bh) {
    let xx = x - (row % 2 ? bw / 2 : 0);
    while (xx < x + w) {
      const bwi = bw * rr(r, 0.75, 1.25);
      const col = shade(base, rr(r, -0.18, 0.14));
      ctx.fillStyle = css(col);
      ctx.beginPath();
      ctx.roundRect(xx + 2, yy + 2, bwi - 4, bh - 4, 6);
      ctx.fill();
      // bevel
      ctx.fillStyle = rgba(shade(col, 0.25), 0.5);
      ctx.fillRect(xx + 5, yy + 3, bwi - 12, 3);
      ctx.fillStyle = rgba('#000', 0.25);
      ctx.fillRect(xx + 4, yy + bh - 7, bwi - 10, 3);
      xx += bwi;
    }
  }
  ctx.restore();
}

/** Flickering-flame shape (static frame). */
export function flame(ctx, x, y, w, h, r) {
  const layers = [['#ff6a1a', 1], ['#ffb02e', 0.72], ['#fff0a8', 0.4]];
  for (const [c, k] of layers) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - w * k * 0.5, y);
    const tips = 3;
    for (let i = 0; i <= tips; i++) {
      const t = i / tips;
      const tx = x - w * k * 0.5 + w * k * t;
      const ty = y - h * k * rr(r, 0.65, 1) * (1 - Math.abs(t - 0.5) * 0.9);
      ctx.quadraticCurveTo(tx - w * k * 0.12, y - h * k * 0.3, tx, ty);
    }
    ctx.quadraticCurveTo(x + w * k * 0.55, y - h * 0.1, x + w * k * 0.5, y);
    ctx.closePath();
    ctx.fill();
  }
}

/** Candle with halo. */
export function candle(ctx, x, y, h, r, wax = '#efe3c2') {
  ctx.fillStyle = css(wax);
  ctx.fillRect(x - 5, y - h, 10, h);
  ctx.fillStyle = rgba('#fff', 0.35);
  ctx.fillRect(x - 4, y - h, 3, h);
  flame(ctx, x, y - h, 8, 20, r);
  glow(ctx, x, y - h - 8, 90, '#ffb347', 0.35);
}

/** Simple text with soft shadow. */
export function label(ctx, text, x, y, { font = '600 28px "Palatino Linotype", "Book Antiqua", Georgia, serif', color = '#2b1d10', align = 'center', shadow = null, spacing = 0 } = {}) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (spacing) ctx.letterSpacing = spacing + 'px';
  if (shadow) { ctx.fillStyle = shadow; ctx.fillText(text, x + 2, y + 2); }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}
