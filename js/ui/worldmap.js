// Lanternfall - the world map (M). The pixel map of Aldermere with everything the party knows on it:
// where you are (with the heroes' faces), where you came from, the route you've walked, every place
// you've been or heard of, and map notes (where a shard, item, person or danger is). Scroll or use
// the buttons to zoom, drag to look around, click a place to read about it or travel there.

import { h, esc, spriteCanvas } from './dom.js';
import { makeCharacter } from '../pixel/sprites.js';
import { buildOverworld } from '../pixel/overworld.js';
import { REGIONS, LOCATIONS, REGION_BY_ID } from '../data/world.js';
import { trackTrail } from '../game/state.js';

const VW = 1460, VH = 1080;                 // the map area (the notes panel sits to the right)
const MIN_S = VW / 1920, MAX_S = 4;
export const MARK_ICON = { shard: '💎', item: '🗝️', person: '👤', danger: '⚠️', clue: '❓', quest: '⭐' };
const MARK_NAME = { shard: 'Ember Shard', item: 'Item', person: 'Someone to find', danger: 'Danger', clue: 'Clue', quest: 'Quest' };
const SHARD_HOME = { Courage: 'wp_oak', Wisdom: 'ss_tomb', Kindness: 'sm_grotto', Hope: 'ff_caverns' };
const EMOJI_FONT = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
const TEXT_FONT = '"Pixelify Sans", "Courier New", monospace';

// the detailed map (3840x2160, baked by tools/bake-map.ps1); the small generated map is the fallback
const HD = new Image(); HD.src = new URL('../../assets/map/aldermere.png', import.meta.url).href;
let BASE = null;
function baseMap() {
  if (BASE) return BASE;
  const m = buildOverworld();
  const c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
  const cx = c.getContext('2d'), im = cx.createImageData(m.w, m.h);
  new Uint32Array(im.data.buffer).set(m.px); cx.putImageData(im, 0, 0);
  return (BASE = c);
}
const pin = L => { const rg = REGION_BY_ID[L.region]; const p = rg.locations.find(l => l.id === L.id).pin; return [rg.map.x + p[0], rg.map.y + p[1]]; };
function headCrop(spr) {
  let top = spr.h;
  for (let y = 0; y < spr.h && top === spr.h; y++) for (let x = 0; x < spr.w; x++) if (spr.data[y * spr.w + x]) { top = y; break; }
  return [Math.round(spr.w / 2) - 12, Math.max(0, top - 1), 24, 24];
}

/** Map notes, plus (in the Storybook) the shard hints the story has given so far. */
function notesFor(s) {
  const list = (s.marks || []).map(m => ({ ...m }));
  if (s.campaign === 'scripted') {
    for (const [name, at] of Object.entries(SHARD_HOME)) {
      const k = name.toLowerCase();
      if (!s.flags?.['hint_' + k] && !s.flags?.['shard_' + k]) continue;
      if (list.some(m => m.kind === 'shard' && m.text.toLowerCase().includes(k))) continue;
      list.push({ at, kind: 'shard', text: `Shard of ${name}${s.flags['shard_' + k] ? ' (found!)' : ' is somewhere here'}`, done: !!s.flags['shard_' + k] });
    }
  }
  return list.filter(m => LOCATIONS[m.at]);
}

export function openWorldMap(play) {
  const s = trackTrail(play.state);
  const here = LOCATIONS[s.location];
  const trail = s.trail.filter(id => LOCATIONS[id]).filter((id, i, a) => i === 0 || a[i - 1] !== id);
  const from = trail.length > 1 ? LOCATIONS[trail.at(-2)] : null;
  const visited = new Set(trail);
  const known = new Set([...s.discovered, ...trail]);
  const notes = notesFor(s);
  const placesTotal = Object.values(LOCATIONS).filter(L => !L.wild).length;
  const placesSeen = [...visited].filter(id => !LOCATIONS[id].wild).length;

  const wrap = h(`<div id="mapview">
    <canvas width="1920" height="1080"></canvas>
    <div class="map-side panel">
      <h2>Map of Aldermere</h2>
      <div class="ms-here"><span class="ms-ico">📍</span><div><small>You are here</small><b>${esc(here?.name || s.location)}</b><i>${esc(REGION_BY_ID[here?.region]?.name || '')}${here?.wild ? ' · on the road' : ''}</i></div></div>
      ${from ? `<div class="ms-here from"><span class="ms-ico">↩</span><div><small>You came from</small><b>${esc(from.name)}</b><i>${esc(REGION_BY_ID[from.region].name)}</i></div></div>` : ''}
      <div class="ms-row"><span>👣 Places visited</span><b>${placesSeen} / ${placesTotal}</b></div>
      <div class="ms-shards">${['Courage', 'Wisdom', 'Kindness', 'Hope'].map(n => `<span class="${s.shards.includes(n) ? 'got' : ''}" title="Shard of ${n}">🔥<small>${n}</small></span>`).join('')}</div>
      <h3>Map notes</h3>
      <div class="ms-notes">${notes.length ? notes.map((m, i) => `<div class="ms-note ${m.done ? 'done' : ''}" data-note="${i}"><span class="ms-ico">${m.done ? '✅' : MARK_ICON[m.kind] || '❓'}</span><div><b>${esc(m.text)}</b><i>${esc(LOCATIONS[m.at].name)}</i></div></div>`).join('')
        : '<div class="muted">Nothing marked yet. When you learn where a shard, item or person is, it shows up here and on the map.</div>'}</div>
      <div class="ms-legend">
        <span><i class="lg cur"></i>You</span><span><i class="lg vis"></i>Been there</span><span><i class="lg kn"></i>Heard of it</span><span><i class="lg trail"></i>Your route</span>
      </div>
    </div>
    <div class="map-tools">
      <button class="btn small" data-z="in" title="Zoom in">＋</button><button class="btn small" data-z="out" title="Zoom out">－</button>
      <button class="btn small" data-z="us">📍 Find us</button><button class="btn small" data-z="all">🗺 Whole map</button>
      <span class="map-hint">Scroll to zoom · drag to look around · click a place</span>
    </div>
    <button class="btn map-close">← Back <span class="key">Esc</span></button>
    <div class="map-ui panel hidden"><h3></h3><p></p><div class="mu-notes"></div><button class="btn gold small">Travel here</button></div></div>`);
  document.getElementById('app').append(wrap);
  const cv = wrap.querySelector('canvas'), ctx = cv.getContext('2d');
  const base = () => (HD.complete && HD.naturalWidth ? HD : baseMap());
  const heads = s.heroes.map(x => {
    const spr = makeCharacter({ race: x.race, cls: x.cls, hair: x.hair, hairStyle: x.hairStyle });
    return spriteCanvas(spr, headCrop(spr));
  });

  // ---------------- view: world (1920x1080 map coords) -> screen
  const view = { s: MIN_S, x: 960, y: 540 };
  const clampView = () => {
    view.s = Math.max(MIN_S, Math.min(MAX_S, view.s));
    const hw = VW / 2 / view.s, hh = VH / 2 / view.s;
    view.x = hw >= 960 ? 960 : Math.max(hw, Math.min(1920 - hw, view.x));
    view.y = hh >= 540 ? 540 : Math.max(hh, Math.min(1080 - hh, view.y));
  };
  const toS = (x, y) => [(x - view.x) * view.s + VW / 2, (y - view.y) * view.s + VH / 2];
  const toW = (sx, sy) => [(sx - VW / 2) / view.s + view.x, (sy - VH / 2) / view.s + view.y];
  let anim = null;   // smooth zoom/pan: { s, x, y }
  const goTo = (x, y, sc) => { anim = { x, y, s: sc }; };
  if (here) { const [x, y] = pin(here); view.s = 1.25; view.x = x; view.y = y; clampView(); }

  let hover = null, selected = null, raf = 0;
  const t0 = performance.now();

  function text(str, x, y, size, col = '#fff6dc', weight = 600, outline = 6) {
    ctx.font = `${weight} ${size}px ${TEXT_FONT}`;
    ctx.lineJoin = 'round'; ctx.lineWidth = outline; ctx.strokeStyle = '#16121b'; ctx.strokeText(str, x, y);
    ctx.fillStyle = col; ctx.fillText(str, x, y);
  }
  function arrowAlong(ax, ay, cx_, cy_, bx, by, t) {
    const q = (a, c, b) => (1 - t) ** 2 * a + 2 * (1 - t) * t * c + t * t * b;
    const d = (a, c, b) => 2 * (1 - t) * (c - a) + 2 * t * (b - c);
    const x = q(ax, cx_, bx), y = q(ay, cy_, by), ang = Math.atan2(d(ay, cy_, by), d(ax, cx_, bx));
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function draw() {
    const now = (performance.now() - t0) / 1000;
    if (anim) {
      const k = 0.25;
      view.s += (anim.s - view.s) * k; view.x += (anim.x - view.x) * k; view.y += (anim.y - view.y) * k;
      if (Math.abs(anim.s - view.s) < 0.002 && Math.hypot(anim.x - view.x, anim.y - view.y) < 0.5) { Object.assign(view, anim); anim = null; }
      clampView();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#120f17'; ctx.fillRect(0, 0, 1920, 1080);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.clip();
    const img = base(), k = 1920 * view.s / img.width;          // smooth when shrinking, crisp pixels when zoomed in
    ctx.imageSmoothingEnabled = k < 1; ctx.imageSmoothingQuality = 'high';
    const [ox, oy] = toS(0, 0);
    ctx.drawImage(img, ox, oy, 1920 * view.s, 1080 * view.s);
    const z = Math.max(0.85, Math.min(1.5, view.s));   // how big labels and icons are drawn
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // the "you are here" flag goes above the pin, unless another place is right there - then below
    const flagH = (34 + 52) * z, flagW = Math.max(heads.length * 38 * z + 12, 230 * z);
    let flagBelow = false;
    if (here) {
      const [hx, hy] = toS(...pin(here));
      flagBelow = [...known].some(id => {
        const L = LOCATIONS[id]; if (!L || id === here.id || (L.wild && !visited.has(id))) return false;
        const [x, y] = toS(...pin(L));
        return Math.abs(x - hx) < flagW / 2 + 20 && y < hy && y > hy - flagH - 40 * z;
      });
    }

    // region names
    for (const rg of REGIONS) {
      const [x, y] = toS(rg.map.x + rg.label[0], rg.map.y + rg.label[1]);
      const seen = rg.locations.some(l => known.has(l.id));
      text(rg.name, x, y, 30 * z, seen ? '#f2d46c' : '#b9a982', 700, 8);
    }

    // the route walked so far (older legs fade out); the newest leg marches
    const pts = trail.slice(-30).map(id => toS(...pin(LOCATIONS[id])));
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
      const len = Math.hypot(bx - ax, by - ay); if (len < 2) continue;
      const nx = -(by - ay) / len, ny = (bx - ax) / len, bend = Math.min(60, len * 0.18);
      const cx_ = (ax + bx) / 2 + nx * bend, cy_ = (ay + by) / 2 + ny * bend;
      const newest = i === pts.length - 1, a = 0.5 + 0.5 * (i / (pts.length - 1));
      ctx.globalAlpha = a;
      ctx.lineWidth = 11 * z; ctx.strokeStyle = 'rgba(22,18,27,0.9)'; ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(cx_, cy_, bx, by); ctx.stroke();
      ctx.lineWidth = 6 * z; ctx.strokeStyle = newest ? '#fff7c2' : '#f2c84b';
      ctx.setLineDash([16 * z, 8 * z]); ctx.lineDashOffset = newest ? -now * 30 : 0;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(cx_, cy_, bx, by); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = newest ? '#fff7c2' : '#f2c84b';
      arrowAlong(ax, ay, cx_, cy_, bx, by, 0.55);
      ctx.globalAlpha = 1;
    }

    // places
    for (const rg of REGIONS) for (const loc of rg.locations) {
      const L = LOCATIONS[loc.id], isKnown = known.has(loc.id), isHere = loc.id === s.location;
      if (L.wild && !visited.has(loc.id)) continue;               // road stops only show once you've been on them
      const [x, y] = toS(...pin(L));
      const r = (L.wild ? 7 : 10) * z;
      if (!isKnown) { ctx.fillStyle = '#16121b'; ctx.fillRect(x - 5 * z, y - 5 * z, 10 * z, 10 * z); ctx.fillStyle = '#4d4a54'; ctx.fillRect(x - 3 * z, y - 3 * z, 6 * z, 6 * z); continue; }
      ctx.fillStyle = '#16121b'; ctx.fillRect(x - r - 3, y - r - 3, 2 * r + 6, 2 * r + 6);
      if (visited.has(loc.id)) { ctx.fillStyle = isHere ? '#fff0a4' : L.wild ? '#c9a46a' : '#eea43c'; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.fillStyle = '#fff8ec'; ctx.fillRect(x - r, y - r, r * 0.7, r * 0.7); }
      else { ctx.fillStyle = '#2a2230'; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.strokeStyle = '#eea43c'; ctx.lineWidth = 3; ctx.strokeRect(x - r + 1.5, y - r + 1.5, 2 * r - 3, 2 * r - 3); text('?', x, y + 1, 16 * z, '#eea43c', 700, 3); }
      if (L.wild) { ctx.font = `${13 * z}px ${EMOJI_FONT}`; ctx.fillText('👣', x, y + 1); }
      // labels sit beside the pin, on the side away from the region's middle, so neighbours don't collide
      const show = (!L.wild || view.s > 1.3) && !isHere;
      if (show) {
        const right = loc.pin[0] >= 0;
        ctx.textAlign = right ? 'left' : 'right';
        text(L.wild ? 'on the road' : L.name, x + (right ? 1 : -1) * (r + 7 * z), y, (L.wild ? 15 : 19) * z, visited.has(loc.id) ? '#fff6dc' : '#d8c9a8', 600, 5);
        ctx.textAlign = 'center';
      }
      if (from && loc.id === from.id && !isHere) {
        ctx.setLineDash([6, 5]); ctx.strokeStyle = '#89b3db'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r + 12 * z, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        text('came from', x, y - r - 18 * z, 15 * z, '#89b3db', 600, 5);
      }
    }

    // map notes: little icons beside each place
    const byPlace = {};
    for (const m of notes) (byPlace[m.at] ||= []).push(m);
    for (const [at, list] of Object.entries(byPlace)) {
      const [x, y] = toS(...pin(LOCATIONS[at]));
      const n = Math.min(4, list.length), below = at === s.location && !flagBelow;
      list.slice(0, 4).forEach((m, i) => {
        const ix = x + (i - (n - 1) / 2) * 28 * z, iy = y + (below ? 30 : -30) * z;
        ctx.fillStyle = m.done ? 'rgba(22,18,27,0.6)' : 'rgba(22,18,27,0.9)';
        ctx.beginPath(); ctx.arc(ix, iy, 13 * z, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = m.done ? '#6f8a5c' : m.kind === 'danger' ? '#e2664a' : m.kind === 'shard' ? '#f7cd5f' : '#c9b38a'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.globalAlpha = m.done ? 0.55 : 1;
        ctx.font = `${15 * z}px ${EMOJI_FONT}`; ctx.fillText(m.done ? '✅' : MARK_ICON[m.kind] || '❓', ix, iy + 1);
        ctx.globalAlpha = 1;
        if (!m.done && m.kind === 'shard') { ctx.strokeStyle = `rgba(247,205,95,${0.4 + 0.4 * Math.sin(now * 4)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ix, iy, 17 * z, 0, Math.PI * 2); ctx.stroke(); }
      });
      if (view.s > 1.8 && at !== s.location) list.slice(0, 3).forEach((m, i) => text(m.text, x, y + (28 + i * 18) * z, 14 * z, m.done ? '#9fb58e' : '#f7e2b0', 500, 4));
    }

    // you are here: a pulsing ring, a little flag and the heroes' faces
    if (here) {
      const [x, y] = toS(...pin(here));
      ctx.strokeStyle = '#fff0a4'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, (20 + Math.sin(now * 4) * 4) * z, 0, Math.PI * 2); ctx.stroke();
      const n = heads.length, hs = 34 * z, w = flagW, bh = hs + 52 * z, gap = 26 * z;
      const top = flagBelow ? y + gap : y - gap - bh;
      ctx.fillStyle = 'rgba(22,18,27,0.94)'; ctx.fillRect(x - w / 2, top, w, bh);
      ctx.strokeStyle = '#f7cd5f'; ctx.lineWidth = 3; ctx.strokeRect(x - w / 2, top, w, bh);
      ctx.fillStyle = '#f7cd5f'; ctx.beginPath();
      if (flagBelow) { ctx.moveTo(x - 9 * z, top); ctx.lineTo(x + 9 * z, top); ctx.lineTo(x, y + 14 * z); }
      else { ctx.moveTo(x - 9 * z, top + bh); ctx.lineTo(x + 9 * z, top + bh); ctx.lineTo(x, y - 14 * z); }
      ctx.fill();
      ctx.imageSmoothingEnabled = false;
      const x0 = x - (n * (hs + 4) - 4) / 2;
      heads.forEach((c, i) => {
        const hx = x0 + i * (hs + 4);
        ctx.fillStyle = s.heroes[i].color; ctx.fillRect(hx - 1, top + 5, hs + 2, hs + 2);
        ctx.fillStyle = '#221b28'; ctx.fillRect(hx + 1, top + 7, hs - 2, hs - 2);
        ctx.drawImage(c, hx, top + 6, hs, hs);
      });
      text('YOU ARE HERE', x, top + hs + 18 * z, 15 * z, '#f7cd5f', 700, 4);
      text(here.wild ? 'on the road' : here.name, x, top + hs + 38 * z, 15 * z, '#fff6dc', 600, 4);
    }
    if (hover) { const [x, y] = toS(...pin(hover)); ctx.strokeStyle = '#89b3db'; ctx.lineWidth = 3; ctx.strokeRect(x - 17 * z, y - 17 * z, 34 * z, 34 * z); }
    if (selected) { const [x, y] = toS(...pin(selected)); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(x - 19 * z, y - 19 * z, 38 * z, 38 * z); }
    ctx.restore();
  }
  const loop = () => { draw(); raf = requestAnimationFrame(loop); };
  loop();

  // ---------------- interaction
  const ui = wrap.querySelector('.map-ui');
  const close = () => { cancelAnimationFrame(raf); wrap.remove(); window.removeEventListener('keydown', keys, true); };
  const keys = e => {
    if (e.key === 'Escape' || e.key.toLowerCase() === 'm') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === '+' || e.key === '=') zoomBy(1.3); else if (e.key === '-') zoomBy(1 / 1.3);
  };
  window.addEventListener('keydown', keys, true);
  wrap.querySelector('.map-close').onclick = close;
  const zoomBy = (f, sx = VW / 2, sy = VH / 2) => {
    const [wx, wy] = toW(sx, sy), ns = Math.max(MIN_S, Math.min(MAX_S, (anim?.s ?? view.s) * f));
    goTo(wx - (sx - VW / 2) / ns, wy - (sy - VH / 2) / ns, ns);
  };
  const centerOn = (L, sc = Math.max(view.s, 1.6)) => { const [x, y] = pin(L); goTo(x, y, sc); };
  wrap.querySelector('.map-tools').onclick = e => {
    const b = e.target.closest('[data-z]'); if (!b) return;
    const z = b.dataset.z;
    if (z === 'in') zoomBy(1.35); else if (z === 'out') zoomBy(1 / 1.35);
    else if (z === 'us' && here) centerOn(here, 1.8); else if (z === 'all') goTo(960, 540, MIN_S);
  };
  wrap.querySelector('.ms-notes').onclick = e => {
    const n = e.target.closest('[data-note]'); if (!n) return;
    const L = LOCATIONS[notes[+n.dataset.note].at]; centerOn(L, 2); select(L);
  };
  const local = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1920, (e.clientY - r.top) / r.height * 1080]; };
  const pick = (sx, sy) => {
    let best = null, bd = (30 * Math.max(1, view.s)) ** 2;
    for (const id of known) {
      const L = LOCATIONS[id]; if (!L || (L.wild && !visited.has(id))) continue;
      const [x, y] = toS(...pin(L)), d = (x - sx) ** 2 + (y - sy) ** 2;
      if (d < bd) { bd = d; best = L; }
    }
    return best;
  };
  function select(L) {
    selected = L;
    if (!L) { ui.classList.add('hidden'); return; }
    ui.classList.remove('hidden');
    ui.querySelector('h3').textContent = L.name;
    const status = L.id === s.location ? 'You are here.' : visited.has(L.id) ? 'You have been here.' : 'You have heard of this place, but not been yet.';
    ui.querySelector('p').textContent = `${REGION_BY_ID[L.region].name}. ${L.blurb} ${status}`;
    const here_ = notes.filter(m => m.at === L.id);
    ui.querySelector('.mu-notes').innerHTML = here_.map(m => `<div class="${m.done ? 'done' : ''}">${m.done ? '✅' : MARK_ICON[m.kind]} <b>${esc(MARK_NAME[m.kind] || 'Note')}:</b> ${esc(m.text)}</div>`).join('');
    const btn = ui.querySelector('button');
    btn.classList.toggle('hidden', L.id === s.location || play.busy);
    btn.onclick = () => { close(); play.q('#act-in').value = `We set off to travel to ${L.name}.`; play.submit(); };
  }
  let drag = null;
  cv.addEventListener('pointerdown', e => { const [sx, sy] = local(e); if (sx > VW) return; drag = { sx, sy, vx: view.x, vy: view.y, moved: false }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    const [sx, sy] = local(e);
    if (drag) {
      if (Math.hypot(sx - drag.sx, sy - drag.sy) > 6) drag.moved = true;
      if (drag.moved) { anim = null; view.x = drag.vx - (sx - drag.sx) / view.s; view.y = drag.vy - (sy - drag.sy) / view.s; clampView(); }
    } else hover = sx < VW ? pick(sx, sy) : null;
    cv.style.cursor = drag?.moved ? 'grabbing' : hover ? 'pointer' : 'grab';
  });
  cv.addEventListener('pointerup', e => {
    const [sx, sy] = local(e);
    if (drag && !drag.moved) select(pick(sx, sy));
    drag = null;
  });
  cv.addEventListener('wheel', e => { e.preventDefault(); const [sx, sy] = local(e); if (sx < VW) zoomBy(e.deltaY < 0 ? 1.2 : 1 / 1.2, sx, sy); }, { passive: false });
  return { close };
}
