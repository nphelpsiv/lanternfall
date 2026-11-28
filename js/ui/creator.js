// Lanternfall - the character creator: 1-4 heroes, each with a name, race, class, hair and a
// player colour. Shows a live animated sprite, the stats it ends up with, and its powers.

import { h, esc, spriteCanvas } from './dom.js';
import { makeCharacter, HAIR } from '../pixel/sprites.js';
import { PAL } from '../pixel/palette.js';
import { CLASSES, RACES, POWERS, STATS, STAT_INFO, HAIR_STYLES, GENDERS, makeHero } from '../game/rules.js';

const PLAYER_COLORS = ['#eea43c', '#89b3db', '#81a853', '#d47d95', '#e2664a', '#a27abe', '#5f9f90', '#e9dcc0'];
// random names, each with the voice that suits it (m / f / n)
const NAME_GENDER = { Bram: 'm', Lyra: 'f', Tamsin: 'f', Odo: 'm', Fern: 'f', Rook: 'm', Juniper: 'f', Bo: 'm', Wren: 'f', Gus: 'm', Saffi: 'f', Thorn: 'm', Merry: 'f', Kip: 'm', Ember: 'f', Moss: 'm', Ivy: 'f', Bartholomew: 'm', Nim: 'f', Rosie: 'f', Grub: 'm', Sable: 'f', Pebble: 'f', Quill: 'm' };
const NAMES = Object.keys(NAME_GENDER);
const RACE_HAIR = { human: 'brown', elf: 'silver', orc: 'black', dwarf: 'red', banshee: 'white' };

function randomHero(i, taken) {
  const races = Object.keys(RACES), classes = Object.keys(CLASSES);
  const race = races[(Math.random() * races.length) | 0];
  const free = NAMES.filter(n => !taken.includes(n));
  const name = free[(Math.random() * free.length) | 0];
  return {
    name, gender: NAME_GENDER[name] || 'm',
    race, cls: classes[(i * 3 + ((Math.random() * 7) | 0)) % classes.length],
    hair: RACE_HAIR[race], hairStyle: race === 'elf' || race === 'banshee' ? 'long' : 'short',
    color: PLAYER_COLORS[i],
  };
}

export function openCreator(root, { onStart, onBack, chooseCampaign }) {
  const party = [randomHero(0, []), randomHero(1, [])];
  if (party[1].name === party[0].name) { party[1].name = NAMES.find(n => n !== party[0].name); party[1].gender = NAME_GENDER[party[1].name] === 'f' ? 'f' : 'm'; }
  let sel = 0;
  let anim = 0, timer = null;

  const el = h(`<div id="creator">
    <div class="head"><h1>Gather your heroes</h1><div class="tabs" id="cr-tabs"></div></div>
    <div class="cr-body">
      <div class="cr-col panel cr-preview">
        <canvas id="cr-spr" width="44" height="60"></canvas>
        <input class="text-in cr-name" id="cr-name" maxlength="16" spellcheck="false">
        <button class="btn small ghost" id="cr-rand">🎲 Random hero</button>
        <div class="cr-section">He or she?</div><div class="choices gender" id="cr-gender"></div>
        <div class="cr-section">Player colour</div><div class="swatches" id="cr-color"></div>
      </div>
      <div class="cr-col panel scroll">
        <div class="cr-section">Race</div><div class="choices" id="cr-race"></div><div class="tagline" id="cr-race-t"></div>
        <div class="cr-section">Fighting style</div><div class="choices" id="cr-cls"></div><div class="tagline" id="cr-cls-t"></div>
        <div class="cr-section">Hair</div><div class="swatches" id="cr-hair"></div>
        <div class="choices" id="cr-style" style="margin-top:8px"></div>
      </div>
      <div class="cr-col panel scroll" id="cr-stats"></div>
    </div>
    <div class="cr-foot">
      <button class="btn ghost" id="cr-back">← Back</button>
      <div class="lineup" id="cr-lineup"></div>
      <button class="btn gold" id="cr-go">Begin the adventure →</button>
    </div>
  </div>`);
  root.append(el);
  const q = s => el.querySelector(s);

  function hero() { return party[sel]; }
  function render() {
    const H = hero();
    // tabs
    q('#cr-tabs').innerHTML = party.map((p, i) => `<div class="tab ${i === sel ? 'on' : ''}" data-i="${i}"><span class="dot" style="background:${p.color}"></span>${esc(p.name || 'Hero ' + (i + 1))}${party.length > 1 ? `<span data-del="${i}" title="Remove" style="margin-left:6px;opacity:.6">✕</span>` : ''}</div>`).join('')
      + (party.length < 4 ? '<div class="tab" data-add="1">＋ Add hero</div>' : '');
    q('#cr-name').value = H.name;
    // races & classes
    q('#cr-race').innerHTML = Object.entries(RACES).map(([k, r]) => `<div class="choice ${k === H.race ? 'on' : ''}" data-race="${k}">${r.label}</div>`).join('');
    q('#cr-race-t').textContent = RACES[H.race].tagline + ' Trait: ' + RACES[H.race].traits.join(', ') + '.';
    q('#cr-cls').innerHTML = Object.entries(CLASSES).map(([k, c]) => `<div class="choice ${k === H.cls ? 'on' : ''}" data-cls="${k}">${c.label}</div>`).join('');
    q('#cr-cls-t').textContent = CLASSES[H.cls].tagline;
    q('#cr-hair').innerHTML = Object.entries(HAIR).map(([k, v]) => `<div class="swatch ${k === H.hair ? 'on' : ''}" data-hair="${k}" title="${k}" style="background:${PAL[v[1]]}"></div>`).join('');
    q('#cr-style').innerHTML = HAIR_STYLES.map(s => `<div class="choice ${s === H.hairStyle ? 'on' : ''}" data-style="${s}" style="min-width:100px">${s}</div>`).join('');
    q('#cr-gender').innerHTML = Object.entries(GENDERS).map(([k, g]) => `<div class="choice ${k === H.gender ? 'on' : ''}" data-gender="${k}" title="${g.pronouns}">${g.label}</div>`).join('');
    q('#cr-color').innerHTML = PLAYER_COLORS.map(c => `<div class="swatch ${c === H.color ? 'on' : ''}" data-color="${c}" style="background:${c}"></div>`).join('');
    // stats + powers
    const hz = makeHero({ ...H, id: "x" });
    q('#cr-stats').innerHTML = `<div class="cr-section">${esc(RACES[H.race].label)} ${esc(CLASSES[H.cls].label)}</div>
      <div class="stat-row"><span>❤ Health</span><div class="stat-bar"><i style="width:${hz.maxHp / 18 * 100}%;background:linear-gradient(90deg,#a2382b,#e2664a)"></i></div><b>${hz.maxHp}</b></div>
      <div class="stat-row"><span>✦ Energy</span><div class="stat-bar"><i style="width:${hz.maxEnergy / 11 * 100}%;background:linear-gradient(90deg,#385e92,#89b3db)"></i></div><b>${hz.maxEnergy}</b></div>
      ${STATS.map(s => `<div class="stat-row"><span>${STAT_INFO[s].label}</span><div class="stat-bar"><i style="width:${(hz.stats[s] + 2) / 7 * 100}%"></i></div><b>${hz.stats[s] >= 0 ? '+' : ''}${hz.stats[s]}</b></div>`).join('')}
      <div class="cr-section" style="margin-top:12px">Powers</div>
      ${hz.powers.map(p => `<div class="power"><span class="cost">${POWERS[p]?.cost ? POWERS[p].cost + ' ✦' : 'free'}</span><b>${esc(p)}</b><br>${esc(POWERS[p]?.desc || '')}</div>`).join('')}
      <div class="hint">Learns at level 2-5: ${Object.values(CLASSES[H.cls].learn).join(', ')}.</div>`;
    // lineup
    const lu = q('#cr-lineup'); lu.innerHTML = '';
    party.forEach((p, i) => {
      const c = spriteCanvas(makeCharacter({ race: p.race, cls: p.cls, hair: p.hair, hairStyle: p.hairStyle }));
      c.style.outline = i === sel ? `3px solid ${p.color}` : 'none'; c.style.borderRadius = '6px'; c.style.cursor = 'pointer';
      c.onclick = () => { sel = i; render(); };
      lu.append(c);
    });
    drawPreview();
  }
  function drawPreview() {
    const H = hero();
    const phase = anim % 12;
    const pose = phase >= 9 ? 'cast' : 'idle';
    const spr = makeCharacter({ race: H.race, cls: H.cls, hair: H.hair, hairStyle: H.hairStyle, pose, frame: anim % 2, facing: phase >= 6 && phase < 8 ? 'back' : 'front' });
    spriteCanvas(spr, null, q('#cr-spr'));
  }
  timer = setInterval(() => { anim++; drawPreview(); }, 450);

  el.addEventListener('click', e => {
    const t = e.target.closest('[data-i],[data-add],[data-race],[data-cls],[data-hair],[data-style],[data-color],[data-gender]');
    const del = e.target.closest('[data-del]');
    if (del) { party.splice(+del.dataset.del, 1); sel = Math.min(sel, party.length - 1); render(); return; }
    if (!t) return;
    const H = hero(), d = t.dataset;
    if (d.i != null) sel = +d.i;
    else if (d.add) {
      const used = party.map(p => p.color);
      const nh = randomHero(party.length, party.map(p => p.name));
      nh.color = PLAYER_COLORS.find(c => !used.includes(c));
      party.push(nh); sel = party.length - 1;
    } else if (d.race) { H.race = d.race; if (Object.values(RACE_HAIR).includes(H.hair)) H.hair = RACE_HAIR[d.race]; }
    else if (d.cls) H.cls = d.cls;
    else if (d.hair) H.hair = d.hair;
    else if (d.style) H.hairStyle = d.style;
    else if (d.gender) H.gender = d.gender;
    else if (d.color) {
      const other = party.find(p => p !== H && p.color === d.color);
      if (other) other.color = H.color;
      H.color = d.color;
    }
    render();
  });
  q('#cr-name').oninput = e => { hero().name = e.target.value.replace(/[^\p{L}\p{N} '\-]/gu, '').slice(0, 16); renderTabsOnly(); };
  function renderTabsOnly() {
    const tab = q(`#cr-tabs .tab[data-i="${sel}"]`);
    if (tab) tab.childNodes[1].textContent = hero().name || 'Hero ' + (sel + 1);
  }
  q('#cr-rand').onclick = () => { const keep = hero().color; party[sel] = { ...randomHero(sel, party.map(p => p.name)), color: keep }; render(); };
  q('#cr-back').onclick = () => { close(); onBack(); };
  q('#cr-go').onclick = async () => {
    party.forEach((p, i) => { if (!p.name.trim()) p.name = 'Hero ' + (i + 1); });
    const campaign = chooseCampaign ? await chooseCampaign() : 'claude';
    if (!campaign) return;            // backed out: keep editing the party
    close(); onStart(party.map(p => ({ ...p, name: p.name.trim() })), campaign);
  };
  function close() { clearInterval(timer); el.remove(); }
  render();
  return { close };
}
