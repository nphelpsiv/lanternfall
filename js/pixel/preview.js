// Preview scenes for the art-style check: a location with a party + NPCs placed in it.
import { buildLocation, renderLocation } from './scene.js';
import { Raster } from './raster.js';
import { makeCharacter, makeCat } from './sprites.js';
import { TAVERN } from './maps/tavern.js';

const MAPS = { tavern: TAVERN };

function tavernCast() {
  const ch = (spec, x, y, extra = {}) => ({ sprite: makeCharacter(spec), x, y, ...extra });
  return [
    // the party (4 heroes) in the middle of the room
    ch({ race: 'human', cls: 'knight', hair: 'brown' }, 7.6, 4.7),
    ch({ race: 'elf', cls: 'mage', hair: 'silver', hairStyle: 'long' }, 8.7, 5.0),
    ch({ race: 'orc', cls: 'rogue', hair: 'black' }, 7.4, 5.9, { flip: true }),
    ch({ race: 'banshee', cls: 'healer', hair: 'white', hairStyle: 'long' }, 8.6, 6.2, { light: { r: 40, c: [0.25, 0.4, 0.5] } }),
    // Mabel the innkeeper behind the bar
    ch({ race: 'dwarf', noBeard: true, hair: 'red', hairStyle: 'bun', outfit: { main: 'wood3', light: 'wood4', shade: 'wood2', apron: 'cream', legs: 'wood2', belt: 'wood1', weapon: 'mug' } }, 4.6, 1.2),
    // the big drunk warrior blocking the front door
    ch({ race: 'human', big: true, hair: 'red', beard: 'red', horns: true, outfit: { main: 'wood2', light: 'wood3', shade: 'wood1', legs: 'stone2', boots: 'wood1', belt: 'stone1', hat: 'helm', weapon: 'axe', cape: 'red1' } }, 1.5, 10.6),
    // patrons
    ch({ race: 'human', hair: 'blond', outfit: { main: 'teal2', light: 'teal3', shade: 'teal1', weapon: 'mug' } }, 6.0, 9.6),
    ch({ race: 'dwarf', hair: 'grey', outfit: { main: 'red2', light: 'red3', shade: 'red1' } }, 8.2, 9.9, { flip: true }),
    ch({ race: 'human', hair: 'black', hairStyle: 'pony', outfit: { main: 'purp2', light: 'purp3', shade: 'purp1' } }, 3.3, 10.6),
    ch({ race: 'elf', hair: 'blond', outfit: { main: 'grass3', light: 'grass4', shade: 'grass2', weapon: 'mug' } }, 4.7, 10.6, { flip: true }),
    // the bard on stage
    ch({ race: 'human', hair: 'ginger', hairStyle: 'spiky', outfit: { main: 'red3', light: 'red4', shade: 'red2', hat: 'cap', hatCol: ['gold2', 'gold1'], feather: 'blue4', weapon: 'lute' } }, 16.5, 11.0, { flip: true }),
    // mysterious hooded stranger upstairs
    ch({ race: 'human', outfit: { main: 'stone1', light: 'stone2', shade: 'stone0', hat: 'hood', hatCol: ['stone1', 'stone0'], legs: 'stone0' } }, 15.9, 2.4, { flip: true }),
    // the cat that never wakes up
    { sprite: makeCat(), x: 1.9, y: 4.6, z: 1 },
  ];
}

export function renderPreview(name, displayCtx, t = 0.6) {
  const def = MAPS[name];
  const loc = buildLocation(def);
  const work = new Raster(loc.base.w, loc.base.h);
  const small = document.createElement('canvas');
  small.width = loc.base.w; small.height = loc.base.h;
  const sctx = small.getContext('2d');
  const img = sctx.createImageData(small.width, small.height);
  const cast = name === 'tavern' ? tavernCast() : [];
  renderLocation(loc, cast, t, img, work);
  sctx.putImageData(img, 0, 0);
  displayCtx.imageSmoothingEnabled = false;
  displayCtx.drawImage(small, 0, 0, 1920, 1080);
  return { loc, cast, work, img, small, sctx };
}

/** Zoomed sheet of every class x race (for checking sprite detail). */
export function renderSpriteSheet(displayCtx) {
  const races = ['human', 'elf', 'orc', 'dwarf', 'banshee'];
  const classes = ['knight', 'mage', 'healer', 'witch', 'paladin', 'rogue', 'archer'];
  const hair = ['brown', 'silver', 'black', 'red', 'white'];
  displayCtx.fillStyle = '#3a3440'; displayCtx.fillRect(0, 0, 1920, 1080);
  displayCtx.imageSmoothingEnabled = false;
  const sc = 4, cw = 44 * sc, ch = 60 * sc * 0.72;
  races.forEach((race, j) => classes.forEach((cls, i) => {
    const spr = makeCharacter({ race, cls, hair: hair[j], hairStyle: j === 1 || j === 4 ? 'long' : 'short' });
    const c = document.createElement('canvas'); c.width = spr.w; c.height = spr.h;
    const cx = c.getContext('2d'); const im = cx.createImageData(spr.w, spr.h);
    new Uint32Array(im.data.buffer).set(spr.data); cx.putImageData(im, 0, 0);
    displayCtx.drawImage(c, 40 + i * (cw + 80), -40 + j * ch, spr.w * sc, spr.h * sc);
  }));
}
