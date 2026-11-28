// Lanternfall - retro palette + colour quantizer.
// Every frame is snapped to this palette with a small ordered dither, which gives the
// late-90s pixel-art look. Colours are grouped in ramps (dark -> light).

export const PAL = {
  void: '#0b0910', ink: '#16121b', shadow: '#221b28', dusk: '#33293a',
  wood0: '#21150e', wood1: '#382215', wood2: '#51321e', wood3: '#6d4628', wood4: '#8c5e35', wood5: '#ad7c48', wood6: '#cda068',
  stone0: '#25242b', stone1: '#37353f', stone2: '#4d4a54', stone3: '#67626b', stone4: '#857f85', stone5: '#a59e9b', stone6: '#c9c1b5',
  grass0: '#13211a', grass1: '#1d3523', grass2: '#2b4e2f', grass3: '#3f6a38', grass4: '#5a8844', grass5: '#81a853', grass6: '#b0ca6d',
  blue0: '#10162a', blue1: '#1a2747', blue2: '#273f6a', blue3: '#385e92', blue4: '#5786bc', blue5: '#89b3db', blue6: '#c4def1',
  teal1: '#1b3534', teal2: '#285250', teal3: '#3c7870', teal4: '#5f9f90',
  red0: '#2c0f14', red1: '#4c181d', red2: '#762425', red3: '#a2382b', red4: '#cc5734',
  fire1: '#df7c2d', fire2: '#eea43c', fire3: '#f7cd5f', fire4: '#fff0a4', white: '#fff8ec',
  purp0: '#1f132c', purp1: '#352046', purp2: '#53306c', purp3: '#784c94', purp4: '#a27abe',
  skin0: '#5a3624', skin1: '#8a573a', skin2: '#c0845c', skin3: '#e5b188', skin4: '#f4d1ae',
  sand1: '#987646', sand2: '#c5a067', sand3: '#e3c98f',
  gold1: '#a3761f', gold2: '#d5a636', gold3: '#f2d46c',
  orc1: '#3c5728', orc2: '#5b7c38', orc3: '#83a04f',
  ghost1: '#7a97ab', ghost2: '#afcbd8', ghost3: '#def0f4',
  pink1: '#9c4a63', pink2: '#d47d95',
  rust: '#8e4a2a', moss: '#56662e', cream: '#e9dcc0',
};

export function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** Pack an [r,g,b] or '#hex' colour into a little-endian RGBA Uint32 (ImageData layout). */
export function pack(c) {
  const [r, g, b] = typeof c === 'string' ? hexToRgb(c) : c;
  return (255 << 24 | b << 16 | g << 8 | r) >>> 0;
}
/** Packed palette lookup by name: C.wood3 etc. */
export const C = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, pack(v)]));
export const RGB = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, hexToRgb(v)]));

// ---------- quantizer: 32x32x32 lookup table to nearest palette colour ----------
const LIST = Object.values(PAL).map(hexToRgb);
let LUT = null;
function buildLUT() {
  LUT = new Uint32Array(32 * 32 * 32);
  for (let r = 0; r < 32; r++) for (let g = 0; g < 32; g++) for (let b = 0; b < 32; b++) {
    const R = r * 8 + 4, G = g * 8 + 4, B = b * 8 + 4;
    let best = 0, bd = 1e12;
    for (let i = 0; i < LIST.length; i++) {
      const p = LIST[i];
      // weighted distance (more sensitive to green, less to blue) with a "redmean" tweak
      const rm = (R + p[0]) / 2;
      const dr = R - p[0], dg = G - p[1], db = B - p[2];
      const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
      if (d < bd) { bd = d; best = i; }
    }
    const p = LIST[best];
    LUT[(r << 10) | (g << 5) | b] = (255 << 24 | p[2] << 16 | p[1] << 8 | p[0]) >>> 0;
  }
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - 0.47));

/**
 * Snap float RGB buffers (0..255+) to the palette with ordered dither and write into out (Uint32).
 */
export function quantize(rf, gf, bf, out, w, h, dither = 14) {
  if (!LUT) buildLUT();
  for (let y = 0; y < h; y++) {
    const by = (y & 3) << 2;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const t = BAYER[by | (x & 3)] * dither;
      let r = rf[i] + t, g = gf[i] + t, b = bf[i] + t;
      r = r < 0 ? 0 : r > 255 ? 255 : r;
      g = g < 0 ? 0 : g > 255 ? 255 : g;
      b = b < 0 ? 0 : b > 255 ? 255 : b;
      out[i] = LUT[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)];
    }
  }
}
