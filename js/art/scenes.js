// Lanternfall - location background painters (1920x1080).
// Each painter draws a full-screen location. Characters will stand on the floor area
// (roughly y = 620..1000), so the centre of every scene is kept open for them.

import {
  W, H, rng, rr, pick, makeNoise, hex, mix, rgba, shade, css, vgrad, glow, vignette, grain,
  texture, drawSoft, mist, strokes, blobPath, rays, pine, fern, boulder, mushroom,
  planks, stoneBlocks, flame, candle, label, clamp, makeCanvas, smooth, undergrowth, bough,
} from './paint.js';

// =====================================================================
// WHISPERPINE WILDS - Mossheart Glade (evergreen forest clearing, dusk)
// =====================================================================
function forestGlade(ctx) {
  const r = rng(1101);
  const N = makeNoise(42);
  const sun = { x: 1150, y: 455 };

  // --- sky: deep teal dusk warming to gold at the horizon ---
  vgrad(ctx, 0, 0, W, 720, [[0, '#0c1b26'], [0.3, '#1f3f4a'], [0.6, '#6f7f68'], [0.85, '#d9b47a'], [1, '#f6d796']]);
  glow(ctx, sun.x, sun.y, 760, '#ffbf66', 0.42);
  glow(ctx, sun.x, sun.y, 240, '#fff3c8', 0.55);
  // soft clouds
  mist(ctx, N, 20, 200, '#b8a98a', 0.3, 2.5, 2);
  mist(ctx, N, 140, 200, '#e8cc98', 0.22, 3, 6);

  // --- layered pine forest, far to near (atmospheric perspective) ---
  const layers = [
    { base: 520, hr: [120, 220], col: '#7f9a8c', n: 120, w: [34, 58], gap: 0, light: 0.22, mistCol: '#f2dcac', bush: 26 },
    { base: 575, hr: [190, 300], col: '#567669', n: 90, w: [52, 84], gap: 120, light: 0.26, mistCol: '#d9c89a', bush: 34 },
    { base: 632, hr: [290, 430], col: '#31504a', n: 54, w: [84, 130], gap: 300, light: 0.3, mistCol: '#a9b796', bush: 44 },
    { base: 690, hr: [480, 660], col: '#1a2f2d', n: 26, w: [140, 210], gap: 560, light: 0.34, mistCol: null, bush: 0 },
  ];
  layers.forEach((L, li) => {
    const xs = [];
    for (let i = 0; i < L.n; i++) xs.push(rr(r, -80, W + 80));
    xs.sort((a, b) => Math.abs(b - sun.x) - Math.abs(a - sun.x)); // trees nearest the sun drawn last
    for (const x of xs) {
      if (Math.abs(x - 1000) < L.gap * rr(r, 0.8, 1.1)) continue;
      const h = rr(r, L.hr[0], L.hr[1]);
      const w = rr(r, L.w[0], L.w[1]);
      const toward = x < sun.x ? 1 : -1;
      const nearSun = clamp(1 - Math.abs(x - sun.x) / 800);
      pine(ctx, x, L.base + rr(r, 0, 26), h, w, shade(L.col, rr(r, -0.06, 0.06)), r,
        { color: '#ffd28a', side: toward, amt: L.light * (0.35 + nearSun) }, li > 0 ? 1 : 0);
    }
    if (L.bush) undergrowth(ctx, L.base - L.bush * 0.4, L.bush, shade(L.col, -0.08), r, { x: sun.x, r: 500, color: '#ffd28a', amt: 0.18 });
    if (L.mistCol) mist(ctx, N, L.base - 110, 190, L.mistCol, 0.5 - li * 0.08, 5, li * 3.7);
  });

  // --- god rays through the clearing ---
  const angs = [];
  for (let i = 0; i < 9; i++) angs.push(rr(r, 1.75, 2.55));
  rays(ctx, sun.x, sun.y - 40, angs, 900, 60, '#ffe0a0', 0.10);
  rays(ctx, sun.x, sun.y - 40, [1.15, 1.3, 1.45], 700, 50, '#ffe0a0', 0.07);

  // --- clearing floor ---
  const top = 640;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, top + 30);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, top + Math.sin(x * 0.006) * 14 + N.n2(x * 0.02, 3) * 18);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
  const fg = ctx.createLinearGradient(0, top, 0, H);
  fg.addColorStop(0, '#5f6a3c'); fg.addColorStop(0.25, '#3f5231'); fg.addColorStop(0.7, '#22321f'); fg.addColorStop(1, '#141f14');
  ctx.fillStyle = fg; ctx.fill();
  ctx.clip();
  // mottled moss + shadow patches
  const moss = texture(320, 80, (u, v) => {
    const n = N.fbm(u * 10, v * 4, 5);
    const c = mix('#1c2a18', '#8a9a52', smooth(0.3, 0.7, n));
    return [c[0], c[1], c[2], 0.7];
  });
  drawSoft(ctx, moss, 0, top - 10, W, H - top + 10, 0.85, 'soft-light');
  // tree-line shadow
  vgrad(ctx, 0, top - 10, W, 90, [[0, '#0b1410', 0.75], [1, '#0b1410', 0]]);
  // warm light pool where the rays land
  glow(ctx, 1040, 760, 640, '#ffcf7a', 0.2);
  // darker edges of the clearing
  const side = ctx.createLinearGradient(0, 0, W, 0);
  side.addColorStop(0, 'rgba(5,12,8,0.6)'); side.addColorStop(0.25, 'rgba(5,12,8,0)');
  side.addColorStop(0.75, 'rgba(5,12,8,0)'); side.addColorStop(1, 'rgba(5,12,8,0.6)');
  ctx.fillStyle = side; ctx.fillRect(0, top, W, H - top);
  ctx.restore();

  // --- winding dirt path ---
  const pathC = y => 980 + Math.sin((y - top) * 0.012) * 70 - (y - top) * 0.08;
  const pathHW = y => 26 + Math.pow((y - top) / (H - top), 1.6) * 260;
  ctx.save();
  ctx.beginPath();
  for (let y = top + 8; y <= H + 10; y += 10) ctx.lineTo(pathC(y) - pathHW(y) * (1 + N.n2(y * 0.05, 1) * 0.25), y);
  for (let y = H + 10; y >= top + 8; y -= 10) ctx.lineTo(pathC(y) + pathHW(y) * (1 + N.n2(y * 0.05, 9) * 0.25), y);
  ctx.closePath();
  const pg = ctx.createLinearGradient(0, top, 0, H);
  pg.addColorStop(0, '#b79d6a'); pg.addColorStop(0.3, '#7a6243'); pg.addColorStop(1, '#3b2c1e');
  ctx.fillStyle = pg; ctx.fill();
  ctx.clip();
  strokes(ctx, r, 900, { x: 500, y: top, w: 1000, h: H - top }, (rn, x, y) => rgba(rn() > 0.5 ? '#c9b083' : '#3a2b1d', 0.35),
    { len: [3, 10], width: [2, 5], angle: [-0.2, 0.2], scaleY: y => 0.3 + (y - top) / (H - top) });
  // pebbles
  for (let i = 0; i < 70; i++) {
    const y = rr(r, top + 40, H);
    const x = pathC(y) + rr(r, -1, 1) * pathHW(y) * 0.8;
    const s = 0.3 + (y - top) / (H - top);
    ctx.fillStyle = css(shade('#8f8170', rr(r, -0.3, 0.2)));
    ctx.beginPath(); ctx.ellipse(x, y, 7 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.35)';
    ctx.beginPath(); ctx.ellipse(x - 2 * s, y - 1.5 * s, 3 * s, 1.6 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  glow(ctx, 1000, 760, 380, '#ffcf7a', 0.18);
  ctx.restore();

  // --- standing rune stone (right-middle) ---
  const sx = 1440, sy = 770;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(sx + 20, sy + 8, 95, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sx - 62, sy + 6);
  ctx.quadraticCurveTo(sx - 78, sy - 160, sx - 30, sy - 250);
  ctx.quadraticCurveTo(sx + 10, sy - 285, sx + 46, sy - 240);
  ctx.quadraticCurveTo(sx + 78, sy - 150, sx + 64, sy + 6);
  ctx.closePath();
  const sg = ctx.createLinearGradient(sx - 70, 0, sx + 70, 0);
  sg.addColorStop(0, '#3e4a45'); sg.addColorStop(0.55, '#68756b'); sg.addColorStop(1, '#a39a78');
  ctx.fillStyle = sg; ctx.fill();
  ctx.save(); ctx.clip();
  strokes(ctx, r, 90, { x: sx - 70, y: sy - 280, w: 140, h: 290 }, () => rgba('#22302b', 0.35), { len: [6, 20], width: [1, 2], angle: [1.2, 1.9] });
  ctx.fillStyle = '#4f6a3a';
  blobPath(ctx, sx - 30, sy - 10, 60, 30, r, 0.3, 10); ctx.fill();
  strokes(ctx, r, 80, { x: sx - 70, y: sy - 40, w: 110, h: 50 }, (rn) => css(shade('#5d7b3f', rr(rn, -0.2, 0.3))), { len: [3, 8], width: [2, 3] });
  ctx.restore();
  // glowing runes
  ctx.save();
  ctx.strokeStyle = '#8ff7e6'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.shadowColor = '#5ff0dd'; ctx.shadowBlur = 18;
  const runes = [[0, -200], [2, -150], [-4, -100], [4, -55]];
  for (const [dx, dy] of runes) {
    const x = sx + dx, y = sy + dy;
    ctx.beginPath();
    ctx.moveTo(x, y - 18); ctx.lineTo(x, y + 18);
    const k = Math.floor(r() * 3);
    if (k === 0) { ctx.moveTo(x, y - 6); ctx.lineTo(x + 12, y - 16); ctx.moveTo(x, y + 4); ctx.lineTo(x - 12, y - 6); }
    if (k === 1) { ctx.moveTo(x - 12, y - 10); ctx.lineTo(x + 12, y + 6); }
    if (k === 2) { ctx.arc(x, y, 9, 0, Math.PI); }
    ctx.stroke();
  }
  ctx.restore();
  glow(ctx, sx, sy - 130, 200, '#4fe3cf', 0.22);

  // --- mossy boulders (left-middle) ---
  boulder(ctx, 370, 800, 130, 88, '#5c635a', '#5f7c3c', r);
  boulder(ctx, 230, 860, 70, 46, '#545a52', '#5a7638', r);
  mushroom(ctx, 480, 850, 46, '#3fb6c0', '#5ff0f0', r);
  mushroom(ctx, 515, 862, 30, '#3fb6c0', '#5ff0f0', r);
  mushroom(ctx, 455, 868, 24, '#3fb6c0', '#5ff0f0', r);
  mushroom(ctx, 1525, 800, 34, '#d06ac0', '#ff8fe8', r);
  mushroom(ctx, 1550, 808, 22, '#d06ac0', '#ff8fe8', r);

  // --- fallen log (lower right) ---
  ctx.save();
  const lx = 1480, ly = 975;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(lx + 230, ly + 52, 300, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(lx, ly); ctx.rotate(-0.06);
  const lg = ctx.createLinearGradient(0, -55, 0, 55);
  lg.addColorStop(0, '#6b4e33'); lg.addColorStop(0.45, '#4a3422'); lg.addColorStop(1, '#22170f');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.roundRect(0, -55, 520, 110, 50); ctx.fill();
  ctx.save(); ctx.clip();
  strokes(ctx, r, 160, { x: 0, y: -55, w: 520, h: 110 }, () => rgba('#1a110a', 0.45), { len: [30, 80], width: [1.5, 3], angle: [-0.05, 0.05] });
  ctx.fillStyle = '#4c6a32';
  blobPath(ctx, 250, -52, 230, 26, r, 0.35, 16); ctx.fill();
  strokes(ctx, r, 260, { x: 30, y: -80, w: 460, h: 50 }, (rn) => css(shade('#5d7b3f', rr(rn, -0.2, 0.35))), { len: [3, 9], width: [2, 3.5] });
  ctx.restore();
  // cut end with rings
  ctx.fillStyle = '#a5845a';
  ctx.beginPath(); ctx.ellipse(0, 0, 34, 55, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(80,55,30,0.7)'; ctx.lineWidth = 2;
  for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.ellipse(0, 0, 34 * k / 5, 55 * k / 5, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();

  // --- grass blades over the floor ---
  strokes(ctx, r, 5200, { x: 0, y: top, w: W, h: H - top },
    (rn, x, y) => {
      const lit = clamp(1 - Math.hypot(x - 1040, (y - 760) * 1.6) / 850);
      const n = N.fbm(x / 140, y / 70, 3);
      const base = mix('#1f3220', '#5f7a3a', smooth(0.3, 0.7, n));
      return rgba(mix(shade(base, rr(rn, -0.2, 0.15)), '#e0c47a', lit * 0.5 * rn()), rr(rn, 0.55, 0.95));
    },
    { len: [7, 18], width: [1.6, 3.4], bias: 0.75, scaleY: y => 0.35 + (y - top) / (H - top) * 1.3 });
  // little flowers
  for (let i = 0; i < 90; i++) {
    const y = rr(r, top + 30, H - 20); const x = rr(r, 60, W - 60);
    const s = 0.4 + (y - top) / (H - top);
    ctx.fillStyle = pick(r, ['#f3efe0', '#bcd3ff', '#ffe28a', '#e9b8f0']);
    ctx.beginPath(); ctx.arc(x, y, 3.2 * s, 0, Math.PI * 2); ctx.fill();
  }

  // --- foreground trunks framing the shot ---
  function trunk(x0, x1, litSide) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, -10); ctx.lineTo(x1, -10);
    ctx.quadraticCurveTo(x1 + 10, 700, x1 + 60, H + 10);
    ctx.lineTo(x0 - 60, H + 10);
    ctx.quadraticCurveTo(x0 - 10, 700, x0, -10);
    ctx.closePath();
    const g = ctx.createLinearGradient(x0 - 40, 0, x1 + 40, 0);
    if (litSide > 0) { g.addColorStop(0, '#120c08'); g.addColorStop(0.75, '#2a1d14'); g.addColorStop(1, '#6e5233'); }
    else { g.addColorStop(0, '#6e5233'); g.addColorStop(0.25, '#2a1d14'); g.addColorStop(1, '#120c08'); }
    ctx.fillStyle = g; ctx.fill();
    ctx.clip();
    strokes(ctx, r, 260, { x: x0 - 60, y: 0, w: x1 - x0 + 120, h: H }, (rn) => rgba(rn() > 0.6 ? '#000' : '#5a4430', 0.35),
      { len: [40, 120], width: [2, 5], angle: [Math.PI / 2 - 0.06, Math.PI / 2 + 0.06] });
    ctx.fillStyle = 'rgba(70,100,45,0.7)';
    blobPath(ctx, (x0 + x1) / 2, 960, (x1 - x0) * 0.8, 90, r, 0.3, 12); ctx.fill();
    ctx.restore();
  }
  trunk(-40, 120, 1);
  trunk(1800, 1960, -1);

  // overhanging boughs framing the top corners
  bough(ctx, 60, -20, 560, 1, r);
  bough(ctx, 80, 110, 360, 1, r);
  bough(ctx, W - 60, -30, 600, -1, r);
  bough(ctx, W - 80, 130, 320, -1, r);

  // foreground ferns
  fern(ctx, 150, 1075, 190, '#2f5a2c', r, 1);
  fern(ctx, 330, 1085, 150, '#3a6a33', r, 1);
  fern(ctx, 1780, 1080, 200, '#2f5a2c', r, -1);
  fern(ctx, 1650, 1090, 140, '#3a6a33', r, -1);
  fern(ctx, 600, 1090, 110, '#38612f', r, 1);

  // fireflies
  for (let i = 0; i < 28; i++) {
    const x = rr(r, 180, W - 180), y = rr(r, 470, 960);
    glow(ctx, x, y, rr(r, 8, 15), '#e9ff8a', 0.5);
    ctx.fillStyle = '#fbffd0';
    ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  }

  vignette(ctx, 0.62, '#06100e');
  grain(ctx, 12, 7);
}

// =====================================================================
// HEARTHOLLOW - The Sleeping Griffin (tavern interior, night)
// =====================================================================
function tavern(ctx) {
  const r = rng(2202);
  const N = makeNoise(77);
  const floorY = 590;
  const fire = { x: 540, y: 545 };

  // --- back wall: plaster + timber frame ---
  vgrad(ctx, 0, 0, W, floorY, [[0, '#2a1a10'], [1, '#4a3020']]);
  const plaster = texture(200, 60, (u, v) => {
    const n = N.fbm(u * 10, v * 6, 5);
    const c = mix('#5e4430', '#8a6a4a', n);
    return [c[0], c[1], c[2], 1];
  });
  drawSoft(ctx, plaster, 0, 150, W, 270);
  // lower wainscot paneling
  planks(ctx, 0, 420, W, floorY - 420, '#3f2818', r, { horizontal: false, plank: 46, seams: 0.45 });
  ctx.fillStyle = '#24160c'; ctx.fillRect(0, 410, W, 18);
  ctx.fillStyle = 'rgba(255,200,140,0.15)'; ctx.fillRect(0, 410, W, 3);
  // timber beams
  ctx.fillStyle = '#24160c';
  ctx.fillRect(0, 120, W, 36);
  for (const px of [180, 860, 1130, 1240]) ctx.fillRect(px - 18, 120, 36, floorY - 120);
  // diagonal braces
  ctx.strokeStyle = '#24160c'; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.moveTo(180, 156); ctx.lineTo(290, 300); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1240, 156); ctx.lineTo(1140, 290); ctx.stroke();
  // upper wall (dark, under the roof)
  vgrad(ctx, 0, 0, W, 125, [[0, '#120b06'], [1, '#2a1a10']]);

  // --- arched window with moonlit night ---
  const wx = 900, wy = 175, ww = 200, wh = 215;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(wx, wy + wh); ctx.lineTo(wx, wy + 70);
  ctx.arc(wx + ww / 2, wy + 70, ww / 2, Math.PI, 0);
  ctx.lineTo(wx + ww, wy + wh); ctx.closePath();
  ctx.fillStyle = '#1a1209'; ctx.lineWidth = 22; ctx.strokeStyle = '#1a1209'; ctx.stroke();
  ctx.clip();
  vgrad(ctx, wx, wy - 40, ww, wh + 40, [[0, '#0d1838'], [1, '#2c4a7a']]);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = rgba('#ffffff', rr(r, 0.3, 0.9)); ctx.fillRect(rr(r, wx, wx + ww), rr(r, wy - 30, wy + wh * 0.7), 2, 2); }
  ctx.fillStyle = '#f4edd0'; ctx.beginPath(); ctx.arc(wx + 140, wy + 60, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0d1838'; ctx.beginPath(); ctx.arc(wx + 152, wy + 52, 24, 0, Math.PI * 2); ctx.fill();
  // distant rooftops
  ctx.fillStyle = '#0a0f1f';
  ctx.beginPath(); ctx.moveTo(wx, wy + wh);
  for (let x = wx; x <= wx + ww; x += 25) ctx.lineTo(x, wy + wh - 30 - (Math.floor(x / 25) % 2) * 25 - r() * 15);
  ctx.lineTo(wx + ww, wy + wh); ctx.fill();
  // leaded diamond panes (clipped to the window)
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(20,14,8,0.8)';
  for (let k = -8; k < 8; k++) { ctx.beginPath(); ctx.moveTo(wx + k * 30, wy - 30); ctx.lineTo(wx + k * 30 + 220, wy + wh + 30); ctx.stroke(); ctx.beginPath(); ctx.moveTo(wx + k * 30 + 220, wy - 30); ctx.lineTo(wx + k * 30, wy + wh + 30); ctx.stroke(); }
  ctx.restore();
  // mullions
  ctx.strokeStyle = '#1a1209'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy - 30); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + 120); ctx.lineTo(wx + ww, wy + 120); ctx.stroke();
  ctx.fillStyle = '#3b2615'; ctx.fillRect(wx - 20, wy + wh, ww + 40, 16);
  // moonbeam onto the floor
  rays(ctx, wx + ww / 2, wy + 100, [1.3, 1.42, 1.55], 620, 70, '#9cc0ff', 0.06);

  // --- the hearth (stone chimney breast) ---
  const hx0 = 300, hx1 = 780;
  stoneBlocks(ctx, hx0, 0, hx1 - hx0, floorY, '#6d6458', r, { bw: 80, bh: 48 });
  // side shading on chimney
  const hs = ctx.createLinearGradient(hx0, 0, hx1, 0);
  hs.addColorStop(0, 'rgba(0,0,0,0.5)'); hs.addColorStop(0.2, 'rgba(0,0,0,0)'); hs.addColorStop(0.85, 'rgba(0,0,0,0)'); hs.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = hs; ctx.fillRect(hx0, 0, hx1 - hx0, floorY);
  // firebox
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(390, floorY); ctx.lineTo(390, 410); ctx.arc(540, 410, 150, Math.PI, 0); ctx.lineTo(690, floorY); ctx.closePath();
  ctx.fillStyle = '#100805'; ctx.fill();
  ctx.clip();
  glow(ctx, fire.x, fire.y, 260, '#ff7a1a', 0.55);
  ctx.restore();
  // arch keystones
  ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 22;
  ctx.beginPath(); ctx.arc(540, 410, 161, Math.PI, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3;
  for (let a = Math.PI; a <= Math.PI * 2 + 0.01; a += Math.PI / 9) {
    ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * 150, 410 + Math.sin(a) * 150); ctx.lineTo(540 + Math.cos(a) * 172, 410 + Math.sin(a) * 172); ctx.stroke();
  }
  // logs + fire
  ctx.fillStyle = '#3a2416';
  ctx.save(); ctx.translate(540, 572); ctx.rotate(0.12); ctx.fillRect(-110, -14, 220, 28); ctx.restore();
  ctx.save(); ctx.translate(540, 566); ctx.rotate(-0.15); ctx.fillRect(-100, -13, 200, 26); ctx.restore();
  ctx.fillStyle = '#ff9a3c'; ctx.fillRect(450, 578, 180, 8);
  flame(ctx, 500, 560, 90, 140, r);
  flame(ctx, 575, 562, 110, 175, r);
  flame(ctx, 540, 565, 70, 110, r);
  glow(ctx, 540, 500, 160, '#ffd27a', 0.6);
  // embers
  for (let i = 0; i < 30; i++) { ctx.fillStyle = rgba('#ffcf6a', rr(r, 0.5, 1)); ctx.beginPath(); ctx.arc(rr(r, 460, 620), rr(r, 330, 520), rr(r, 1, 2.5), 0, Math.PI * 2); ctx.fill(); }
  // hanging kettle hook
  ctx.strokeStyle = '#151010'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(620, 300); ctx.lineTo(620, 420); ctx.stroke();
  // mantel
  ctx.fillStyle = '#2e1c10'; ctx.fillRect(280, 236, 520, 34);
  ctx.fillStyle = 'rgba(255,190,120,0.25)'; ctx.fillRect(280, 236, 520, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(290, 270, 500, 10);
  candle(ctx, 320, 236, 38, r);
  candle(ctx, 760, 236, 30, r);
  // jars & a little lantern on the mantel
  ctx.fillStyle = '#5a7a6a'; ctx.beginPath(); ctx.roundRect(370, 196, 34, 40, 8); ctx.fill();
  ctx.fillStyle = '#7a4a3a'; ctx.beginPath(); ctx.roundRect(690, 206, 28, 30, 6); ctx.fill();

  // tavern sign above the mantel: "The Sleeping Griffin"
  ctx.save();
  ctx.strokeStyle = '#151010'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(420, 20); ctx.lineTo(430, 70); ctx.moveTo(660, 20); ctx.lineTo(650, 70); ctx.stroke();
  ctx.fillStyle = '#4a2f1a';
  ctx.beginPath(); ctx.roundRect(395, 70, 290, 120, 18); ctx.fill();
  ctx.strokeStyle = '#c99a4a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(405, 80, 270, 100, 12); ctx.stroke();
  // crescent moon + Zzz
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.arc(450, 128, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a2f1a';
  ctx.beginPath(); ctx.arc(462, 120, 24, 0, Math.PI * 2); ctx.fill();
  label(ctx, 'The Sleeping', 575, 112, { font: 'italic 600 26px "Palatino Linotype", "Book Antiqua", Georgia, serif', color: '#e9c46a' });
  label(ctx, 'GRIFFIN', 575, 148, { font: '700 34px "Palatino Linotype", "Book Antiqua", Georgia, serif', color: '#e9c46a', spacing: 4 });
  label(ctx, 'z', 488, 100, { font: 'italic 18px Georgia, serif', color: '#e9c46a' });
  label(ctx, 'z', 500, 86, { font: 'italic 14px Georgia, serif', color: '#e9c46a' });
  ctx.restore();

  // --- left corner: barrels, crates, hanging shield ---
  function barrel(x, y, w, h) {
    const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, '#2a180c'); g.addColorStop(0.45, '#7a5232'); g.addColorStop(1, '#24150a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.42, y); ctx.quadraticCurveTo(x - w * 0.55, y - h / 2, x - w * 0.42, y - h);
    ctx.lineTo(x + w * 0.42, y - h); ctx.quadraticCurveTo(x + w * 0.55, y - h / 2, x + w * 0.42, y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1a1410'; ctx.lineWidth = 6;
    for (const t of [0.15, 0.85]) {
      ctx.beginPath(); ctx.moveTo(x - w * 0.5, y - h * t); ctx.quadraticCurveTo(x, y - h * t + 8, x + w * 0.5, y - h * t); ctx.stroke();
    }
    ctx.fillStyle = '#5a3a20';
    ctx.beginPath(); ctx.ellipse(x, y - h, w * 0.42, 10, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(150, 640, 170, 30, 0, 0, Math.PI * 2); ctx.fill();
  barrel(90, 640, 120, 150);
  barrel(215, 650, 120, 150);
  barrel(150, 492, 110, 140);
  // shield on wall
  ctx.save();
  ctx.translate(90, 260);
  ctx.fillStyle = '#5a1f1f';
  ctx.beginPath(); ctx.moveTo(-50, -60); ctx.lineTo(50, -60); ctx.lineTo(50, 0); ctx.quadraticCurveTo(45, 50, 0, 75); ctx.quadraticCurveTo(-45, 50, -50, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#b38a3e'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = '#d7b25a'; ctx.fillRect(-6, -50, 12, 110); ctx.fillRect(-40, -12, 80, 12);
  ctx.restore();

  // --- the bar (right) ---
  const bx = 1290;
  // back shelves
  ctx.fillStyle = '#2b1a0e'; ctx.fillRect(bx, 150, W - bx, 270);
  for (const sy of [235, 325, 410]) {
    ctx.fillStyle = '#4a2f19'; ctx.fillRect(bx, sy, W - bx, 14);
    ctx.fillStyle = 'rgba(255,190,120,0.2)'; ctx.fillRect(bx, sy, W - bx, 3);
    // bottles and jugs
    let x = bx + 20;
    while (x < W - 30) {
      const kind = r();
      const col = pick(r, ['#2f6b3a', '#6b2f2f', '#2f4a6b', '#7a6a2a', '#5a2f6b', '#3a7a6a']);
      if (kind < 0.6) {
        const h = rr(r, 40, 70);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.roundRect(x, sy - h, 22, h, 6); ctx.fill();
        ctx.fillRect(x + 7, sy - h - 16, 8, 18);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 4, sy - h + 6, 4, h - 14);
        x += 30;
      } else if (kind < 0.85) {
        ctx.fillStyle = '#8a6a4a';
        ctx.beginPath(); ctx.ellipse(x + 20, sy - 24, 20, 24, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(x + 14, sy - 58, 12, 14);
        x += 46;
      } else { x += 30; }
    }
  }
  // hanging mugs on hooks
  for (let i = 0; i < 9; i++) {
    const mx = bx + 40 + i * 66;
    ctx.strokeStyle = '#151010'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(mx, 150); ctx.lineTo(mx, 166); ctx.stroke();
    ctx.fillStyle = '#8a6a44'; ctx.beginPath(); ctx.roundRect(mx - 14, 166, 28, 34, 5); ctx.fill();
    ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(mx + 16, 182, 9, -1.2, 1.2); ctx.stroke();
  }
  // counter
  const cTop = 520;
  planks(ctx, 1220, cTop + 30, W - 1220, 180, '#4a2e18', r, { horizontal: false, plank: 60, seams: 0.5 });
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(1220, cTop + 30, W - 1220, 180);
  ctx.fillStyle = '#6b4526'; ctx.fillRect(1200, cTop, W - 1200, 34);
  ctx.fillStyle = 'rgba(255,200,140,0.35)'; ctx.fillRect(1200, cTop, W - 1200, 4);
  ctx.fillStyle = '#2a180c'; ctx.fillRect(1200, cTop + 34, W - 1200, 8);
  // counter items
  for (const [mx, h] of [[1300, 40], [1350, 36], [1640, 42]]) {
    ctx.fillStyle = '#9a7a4e'; ctx.beginPath(); ctx.roundRect(mx, cTop - h, 30, h, 5); ctx.fill();
    ctx.fillStyle = '#f2ead0'; ctx.beginPath(); ctx.ellipse(mx + 15, cTop - h, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  candle(ctx, 1500, cTop, 34, r);
  // tap barrel on the counter
  barrel(1800, cTop, 130, 120);
  ctx.fillStyle = '#b38a3e'; ctx.fillRect(1790, cTop - 50, 22, 10);

  // --- floor: perspective planks ---
  const vp = { x: 960, y: 200 };
  ctx.save();
  ctx.beginPath(); ctx.rect(0, floorY, W, H - floorY); ctx.clip();
  ctx.fillStyle = '#3a2414'; ctx.fillRect(0, floorY, W, H - floorY);
  const nStrips = 34;
  for (let i = -nStrips; i <= nStrips; i++) {
    const bx0 = vp.x + i * 120, bx1 = vp.x + (i + 1) * 120;
    const t0 = (floorY - vp.y) / (H - vp.y);
    const col = shade('#5a3a20', rr(r, -0.15, 0.12));
    ctx.fillStyle = css(col);
    ctx.beginPath();
    ctx.moveTo(vp.x + (bx0 - vp.x) * t0, floorY);
    ctx.lineTo(vp.x + (bx1 - vp.x) * t0, floorY);
    ctx.lineTo(bx1, H); ctx.lineTo(bx0, H); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(vp.x + (bx0 - vp.x) * t0, floorY); ctx.lineTo(bx0, H); ctx.stroke();
    // cross seams
    for (let s = 0; s < 4; s++) {
      const yy = floorY + Math.pow(r(), 0.8) * (H - floorY);
      const tt = (yy - vp.y) / (H - vp.y);
      ctx.beginPath(); ctx.moveTo(vp.x + (bx0 - vp.x) * tt, yy); ctx.lineTo(vp.x + (bx1 - vp.x) * tt, yy); ctx.stroke();
    }
  }
  const grainTex = texture(240, 60, (u, v) => {
    const n = N.fbm(u * 30, v * 3, 4);
    return [n * 255, n * 200, n * 150, 0.25];
  });
  drawSoft(ctx, grainTex, 0, floorY, W, H - floorY, 0.6, 'overlay');
  // shadow where wall meets floor
  vgrad(ctx, 0, floorY, W, 60, [[0, '#000', 0.55], [1, '#000', 0]]);
  ctx.restore();

  // --- rug in the middle of the room ---
  ctx.save();
  ctx.translate(980, 830);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(6, 10, 400, 150, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b2222';
  ctx.beginPath(); ctx.ellipse(0, 0, 390, 140, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c99a4a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(0, 0, 360, 122, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#2a3a5a'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.ellipse(0, 0, 320, 104, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#8a3a2a';
  ctx.beginPath(); ctx.ellipse(0, 0, 200, 62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c99a4a';
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * 260, Math.sin(a) * 84, 7, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();

  // --- sleeping cat by the fire ---
  ctx.save();
  ctx.translate(720, 655);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 22, 70, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c47a3a';
  ctx.beginPath(); ctx.ellipse(0, 0, 58, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-44, -6, 24, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-62, -20); ctx.lineTo(-58, -44); ctx.lineTo(-44, -28); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-36, -26); ctx.lineTo(-26, -46); ctx.lineTo(-22, -22); ctx.fill();
  ctx.strokeStyle = '#c47a3a'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(50, 8); ctx.quadraticCurveTo(70, 34, 10, 30); ctx.stroke();
  ctx.strokeStyle = '#8a4e20'; ctx.lineWidth = 4;
  for (const sx of [-10, 8, 26]) { ctx.beginPath(); ctx.moveTo(sx, -28); ctx.quadraticCurveTo(sx + 6, -10, sx, 6); ctx.stroke(); }
  ctx.strokeStyle = '#3a2010'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(-52, -6, 5, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(-38, -6, 5, 0.2, Math.PI - 0.2); ctx.stroke();
  label(ctx, 'z', -10, -60, { font: 'italic 22px Georgia, serif', color: 'rgba(255,240,200,0.8)' });
  label(ctx, 'z', 6, -80, { font: 'italic 16px Georgia, serif', color: 'rgba(255,240,200,0.6)' });
  ctx.restore();

  // --- round tables with stools ---
  function table(x, y, s) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(0, 70, 150, 30, 0, 0, Math.PI * 2); ctx.fill();
    // stools
    for (const [sx, sy] of [[-150, 40], [150, 46]]) {
      ctx.fillStyle = '#3a2414'; ctx.fillRect(sx - 30, sy - 10, 8, 60); ctx.fillRect(sx + 22, sy - 10, 8, 60);
      ctx.fillStyle = '#6b4526'; ctx.beginPath(); ctx.ellipse(sx, sy - 12, 40, 14, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#2e1c10'; ctx.fillRect(-12, -10, 24, 80);
    ctx.fillStyle = '#4a2e18'; ctx.beginPath(); ctx.ellipse(0, 70, 50, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3e2614'; ctx.beginPath(); ctx.ellipse(0, -2, 120, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a5030'; ctx.beginPath(); ctx.ellipse(0, -10, 120, 38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(40,20,10,0.5)'; ctx.lineWidth = 2;
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(-110, -10 + k * 12); ctx.lineTo(110, -10 + k * 12); ctx.stroke(); }
    ctx.fillStyle = '#9a7a4e'; ctx.beginPath(); ctx.roundRect(-70, -48, 26, 34, 5); ctx.fill();
    ctx.fillStyle = '#f2ead0'; ctx.beginPath(); ctx.ellipse(-57, -48, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c8b89a'; ctx.beginPath(); ctx.ellipse(40, -14, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    candle(ctx, x - 10 * s, y - 14 * s, 26 * s, r);
  }
  table(300, 860, 1.05);
  table(1620, 900, 1.1);

  // --- wagon-wheel chandelier ---
  ctx.save();
  ctx.strokeStyle = '#151010'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(960, 0); ctx.lineTo(960, 70); ctx.moveTo(960, 0); ctx.lineTo(860, 92); ctx.moveTo(960, 0); ctx.lineTo(1060, 92); ctx.stroke();
  ctx.strokeStyle = '#4a2f1a'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.ellipse(960, 96, 120, 26, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,200,130,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(960, 91, 120, 26, 0, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#4a2f1a'; ctx.lineWidth = 6;
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI; ctx.beginPath(); ctx.moveTo(960 + Math.cos(a) * 118, 96 + Math.sin(a) * 25); ctx.lineTo(960 - Math.cos(a) * 118, 96 - Math.sin(a) * 25); ctx.stroke(); }
  ctx.restore();
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; candle(ctx, 960 + Math.cos(a) * 118, 92 + Math.sin(a) * 24, 24, r); }
  glow(ctx, 960, 100, 420, '#ffb347', 0.18);

  // --- foreground ceiling beam ---
  vgrad(ctx, 0, 0, W, 40, [[0, '#0a0604'], [1, '#1e130b']]);
  ctx.fillStyle = 'rgba(255,180,110,0.12)'; ctx.fillRect(0, 36, W, 3);

  // --- warm firelight over the whole room ---
  glow(ctx, fire.x, fire.y - 40, 1100, '#ff8a2a', 0.2);
  glow(ctx, fire.x, floorY + 120, 520, '#ff9a3c', 0.18);
  vignette(ctx, 0.7, '#080402');
  grain(ctx, 12, 11);
}

export const SCENES = {
  forest_glade: forestGlade,
  tavern: tavern,
};

export function paintScene(id, ctx) {
  const fn = SCENES[id];
  if (!fn) throw new Error('Unknown scene: ' + id);
  ctx.save();
  fn(ctx);
  ctx.restore();
}
