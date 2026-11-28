// Lanternfall - tiny DOM helpers: build elements from HTML, modals, toasts.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Element from an HTML string. */
export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const stack = [];
/** Open a modal panel. Returns { el, close }. Escape closes the top modal (unless locked). */
export function modal(inner, { onClose, locked = false, cls = '' } = {}) {
  const back = h(`<div class="modal-back"><div class="modal panel ${cls}"></div></div>`);
  const box = back.firstElementChild;
  if (typeof inner === 'string') box.innerHTML = inner; else box.append(inner);
  if (!locked) {
    const x = h('<button class="btn small ghost close" title="Close (Esc)">✕</button>');
    box.append(x);
    x.onclick = () => m.close();
  }
  document.getElementById('app').append(back);
  const m = {
    el: box, back, locked,
    close() {
      if (m.closed) return; m.closed = true;
      back.remove();
      const i = stack.indexOf(m); if (i >= 0) stack.splice(i, 1);
      onClose?.();
    },
  };
  stack.push(m);
  setTimeout(() => box.querySelector('[autofocus]')?.focus(), 30);
  return m;
}
export function topModal() { return stack[stack.length - 1] || null; }
export function closeTopModal() { const m = topModal(); if (m && !m.locked) { m.close(); return true; } return false; }

export function toast(text, big = false) {
  const t = h(`<div class="toast ${big ? 'big' : ''}">${esc(text)}</div>`);
  document.getElementById('toasts').append(t);
  setTimeout(() => t.remove(), 3700);
}

/** A sprite ({w,h,data}) drawn to a canvas, optionally cropped [x, y, w, h]. */
export function spriteCanvas(spr, crop = null, canvas = document.createElement('canvas')) {
  const [cx, cy, cw, ch] = crop || [0, 0, spr.w, spr.h];
  canvas.width = cw; canvas.height = ch;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(spr.w, spr.h);
  new Uint32Array(img.data.buffer).set(spr.data);
  ctx.clearRect(0, 0, cw, ch);
  ctx.putImageData(img, -cx, -cy);
  return canvas;
}
