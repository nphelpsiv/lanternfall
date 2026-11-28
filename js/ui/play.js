// Lanternfall - the play screen. Shows the party, narration and the "what do you do?" box, plays
// the Dungeon Master's beats (text + voice + stage directions), runs the dice, and handles travel,
// defeat, saving and the map / journal / hero sheets.

import { h, esc, modal, toast, spriteCanvas, topModal, closeTopModal } from './dom.js';
import { makeCharacter } from '../pixel/sprites.js';
import { NPC_PRESETS, guessGender } from '../game/npcs.js';
import { CLASSES, RACES, POWERS, STATS, STAT_INFO, DIFF_NAME, GENDERS, resolveRoll, OUTCOME_LABEL, chanceOf, rollParts } from '../game/rules.js';
import { QUEST, START_BY_ID } from '../game/prompt.js';
import { applyEvent, allDown, heroById, serialize, trackTrail } from '../game/state.js';
import { explainError, fallbackReply } from '../game/dm.js';
import { LOCATIONS, REGION_BY_ID } from '../data/world.js';
import { mapFor } from '../pixel/maps/index.js';
import { TAVERN } from '../pixel/maps/tavern.js';
import { openWorldMap } from './worldmap.js';
import { makeDictation } from './voice.js';
import { writeSave, listSaves } from './storage.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const DIE_DOTS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };


/** Crop box around a sprite's head (top of the opaque pixels). */
function headCrop(spr) {
  let top = spr.h;
  for (let y = 0; y < spr.h && top === spr.h; y++) for (let x = 0; x < spr.w; x++) if (spr.data[y * spr.w + x]) { top = y; break; }
  return [Math.round(spr.w / 2) - 12, Math.max(0, top - 1), 24, 24];
}

export class Play {
  constructor(app, state) {
    this.app = app; this.state = trackTrail(state);
    this.stage = app.stage;
    this.queue = []; this.playing = false; this.replyDone = false;
    this.busy = false; this.lastRequest = null; this.pendingTravel = null;
    this.skip = null;
  }

  // ================================================================ setup
  mount() {
    const el = h(`<div id="hud">
      <div id="party"></div>
      <div id="topbar" class="panel"><div class="loc"></div><div class="reg"></div><div class="obj"></div><div class="shards"></div></div>
      <div id="toolbar">
        <button class="btn small" data-act="map">🗺 Map <span class="key">M</span></button>
        <button class="btn small" data-act="journal">📜 Journal <span class="key">J</span></button>
        <button class="btn small" data-act="heroes">🛡 Heroes <span class="key">H</span></button>
        <button class="btn small" data-act="menu">☰ <span class="key">Esc</span></button>
      </div>
      <div id="bottom">
        <div id="narration" class="panel"><div class="who hidden-who"></div><div class="txt"></div><div class="more hidden">▼ Enter</div></div>
        <div id="ask" class="panel hidden">
          <div class="prompt"><div class="who-turn"></div><div class="swap"></div></div>
          <div class="chips"></div>
          <div class="inrow"><input class="text-in" id="act-in" maxlength="300" spellcheck="true" autocomplete="off">
            <button class="btn small mic" id="mic" title="Speak your action">🎤</button>
            <button class="btn gold" id="act-go">Do it!</button></div>
        </div>
      </div>
    </div>`);
    document.getElementById('app').append(el);
    this.el = el;
    const q = s => el.querySelector(s);
    this.q = q;
    el.querySelector('#toolbar').onclick = e => { const b = e.target.closest('[data-act]'); if (b) this.tool(b.dataset.act); };
    q('#act-go').onclick = () => this.submit();
    q('#act-in').addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); this.submit(); }
      // storybook: a number key picks that choice (when nothing has been typed yet)
      else if (this.state.campaign === 'scripted' && /^[1-9]$/.test(e.key) && !e.target.value) {
        const chip = q(`#ask .chip[data-n="${e.key}"]`);
        if (chip) { e.preventDefault(); chip.click(); }
      }
      e.stopPropagation();
    });
    q('#ask .chips').onclick = e => { const c = e.target.closest('.chip'); if (c) { q('#act-in').value = c.dataset.label; this.submit(); } };
    q('#ask .swap').onclick = e => { const b = e.target.closest('[data-hero]'); if (b) { this.state.current = +b.dataset.hero; this.showAsk(); } };
    q('#narration').onclick = () => this.advance();
    const dict = makeDictation((txt, fin) => { q('#act-in').value = txt; if (fin) q('#act-in').focus(); }, on => q('#mic').classList.toggle('on', on));
    if (dict) q('#mic').onclick = () => dict.toggle(); else q('#mic').classList.add('hidden');
    this.keyHandler = e => this.onKey(e);
    window.addEventListener('keydown', this.keyHandler);
    this.enterLocation(this.state.location, true);
    this.renderParty(); this.renderTop();
  }
  unmount() {
    window.removeEventListener('keydown', this.keyHandler);
    this.app.voice.stop();
    this.el?.remove();
    this.dead = true;
  }

  async begin() {
    const s = this.state;
    if (s.heroes.some(x => !GENDERS[x.gender])) await this.askGenders();   // older saves: no voice yet, or the old 'they' option
    if (this.dead) return;
    if (!s.started) {
      s.started = true;
      const names = s.heroes.map(x => `${x.name} the ${RACES[x.race].label} ${CLASSES[x.cls].label} [${x.id}]${GENDERS[x.gender] ? ` (${GENDERS[x.gender].pronouns})` : ''}`).join(', ');
      if (s.campaign !== 'claude') {
        await this.ask('system', `START OF THE CAMPAIGN. The heroes are: ${names}. Open the first scene in the Sleeping Griffin: introduce the tavern, the characters inside, and the problem at the door. Spawn everyone on stage.`);
        return;
      }
      const start = START_BY_ID[s.start] || START_BY_ID.hearthollow;
      await this.prologue(start);
      if (this.dead) return;
      s.lastRecapTurn = 0;
      await this.ask('system', `START OF THE CAMPAIGN. The heroes are: ${names}. The players have just watched the prologue (the Dawnlantern shattered into four Ember Shards, the Gloam is creeping in, find the shards and relight the lantern). ` +
        `Open with the "${start.id}" opening scene at ${LOCATIONS[start.loc].name} [${start.loc}]: introduce the place, the characters here and the first problem. ` +
        'Within this first reply, have a character explain the big problem in simple words a 6-year-old would understand, and set the objective to the first step of the quest. Spawn everyone on stage.');
    } else {
      await this.resumeRecap();
      if (this.dead) return;
      const last = s.lastBeats?.[s.lastBeats.length - 1];
      if (last) this.showText(this.speakerName(last.speaker), last.text, last.speaker !== 'narrator');
      this.afterTurn();
    }
  }

  /** The short spoken intro before a Claude campaign's first scene: what went wrong and what the heroes must do. */
  async prologue(start) {
    const ago = { whisperpine: 'Tonight', sunscar: 'Two nights ago' }[start.id] || 'Last night';
    const ev = (type, o = {}) => ({ type, who: '', at: '', kind: '', amount: 0, text: '', ...o });
    const beats = [
      ['The Legend of the Dawnlantern', 'For a thousand years, the Dawnlantern burned atop the white towers of Brightspire. Its gentle golden light kept every night in Aldermere safe.', [ev('sound', { kind: 'bell' })]],
      ['The Lantern Shatters', `${ago}, the Dawnlantern SHATTERED! Its light broke into four Ember Shards - Courage, Wisdom, Kindness and Hope - and they streaked across the sky to the far corners of the land.`, [ev('flash', { kind: '#fff0a4' }), ev('shake', { amount: 4 }), ev('sound', { kind: 'crash' })]],
      ['The Gloam Is Coming', 'Now a cold, whispering mist called the Gloam is creeping out of the east. It makes folk forgetful, grumpy and afraid... and it wakes up shadowy things.', [ev('sound', { kind: 'howl' })]],
      ['Your Quest', 'Brave heroes, it is up to you: find the four Ember Shards, bring back the light, and relight the Dawnlantern - before the Gloam covers everything!', [ev('flash', { kind: '#f7cd5f' }), ev('sound', { kind: 'magic' })]],
      [start.label, `Our story begins in ${start.where}, at ${start.label}...`, []],
    ];
    this.busy = true;
    this.hideAsk();
    for (const [title, text, events] of beats) {
      if (this.dead) break;
      this.banner(title, title === 'Your Quest' ? QUEST : '');
      await this.playBeat({ speaker: 'narrator', voice: 'narrator', text, events });
    }
    this.banner(null);
    this.state.journal.push(`The quest begins at ${start.label}: ${QUEST}`);
    this.busy = false;
  }

  /** Loading a game: one spoken line reminding everyone what's going on, from the journal. */
  async resumeRecap() {
    const s = this.state;
    const recent = (s.journal || []).slice(-3);
    if (!recent.length) return;
    this.busy = true;
    this.banner('The Story So Far', QUEST);
    const shards = s.shards.length ? ` You have found ${s.shards.length} of the four Ember Shards (${s.shards.join(', ')}).` : ' You have not found any Ember Shards yet.';
    await this.playBeat({ speaker: 'narrator', voice: 'narrator', text: `The story so far: ${recent.join(' ')}${shards}${s.objective ? ` Right now: ${s.objective}` : ''}`, events: [] });
    this.banner(null);
    this.busy = false;
  }

  /** A big title across the top of the stage (prologue and recaps). banner(null) hides it. */
  banner(title, sub = '') {
    let b = this.el.querySelector('.story-banner');
    if (!title) { if (b) { b.classList.add('out'); setTimeout(() => b.remove(), 600); } return; }
    if (b) b.remove();
    b = h(`<div class="story-banner"><div class="t">${esc(title)}</div>${sub ? `<div class="s">${esc(sub)}</div>` : ''}</div>`);
    this.el.append(b);
  }

  /** Older saves have no he/she/they for the heroes: ask once, so everyone gets the right voice. */
  askGenders() {
    return new Promise(resolve => {
      const s = this.state;
      for (const x of s.heroes) if (!GENDERS[x.gender]) x.gender = '';
      const el = h(`<div class="gender-pick"><h2>Is each hero a he or a she?</h2>
        <p class="hint" style="font-size:24px;margin-bottom:18px">This picks each hero's voice and whether the story says he or she. You can change it later on the Heroes page.</p>
        <div class="gp-list">${s.heroes.map((x, i) => `<div class="gp-row"><b style="color:${x.color}">${esc(x.name)}</b><span class="muted">${RACES[x.race].label} ${CLASSES[x.cls].label}</span>
          <div class="choices">${Object.entries(GENDERS).map(([k, g]) => `<div class="choice" data-h="${i}" data-g="${k}">${g.label}<small>${g.pronouns}</small></div>`).join('')}</div></div>`).join('')}</div>
        <div class="row" style="justify-content:flex-end;margin-top:20px"><button class="btn gold" id="gp-ok" disabled>Continue →</button></div></div>`);
      const m = modal(el, { locked: true });
      const ok = el.querySelector('#gp-ok');
      el.onclick = e => {
        const c = e.target.closest('[data-g]');
        if (c) {
          s.heroes[+c.dataset.h].gender = c.dataset.g;
          el.querySelectorAll(`[data-h="${c.dataset.h}"]`).forEach(x => x.classList.toggle('on', x === c));
          ok.disabled = s.heroes.some(x => !GENDERS[x.gender]);
        }
        if (e.target === ok && !ok.disabled) { m.close(); this.renderParty(); resolve(); }
      };
    });
  }

  /** Build the stage for a location and put the party (and anyone saved) on it. */
  enterLocation(locId, restoring = false) {
    const st = this.stage, s = this.state;
    let def = mapFor(locId);
    if (!def) { def = TAVERN; toast(`(The map for ${LOCATIONS[locId]?.name || locId} is still being painted - using a stand-in.)`); }
    this.def = def;
    if (!restoring && def.weather && s.weather === 'clear') s.weather = def.weather;   // e.g. the misty bog
    st.setLocation(def, { time: s.time, weather: s.weather });
    this.app.audio?.location(locId, { time: s.time, weather: s.weather });
    const arrive = (!s.started && def.start) || def.arrive || Object.keys(def.pois || {})[0];
    for (const hero of s.heroes) {
      const pos = restoring ? s.positions[hero.id] : null;
      st.addEntity({ id: hero.id, name: hero.name, hero, at: pos ? { x: pos[0], y: pos[1] } : arrive });
      if (hero.down) st.anim(hero.id, 'faint');
    }
    if (restoring) for (const n of Object.values(s.npcs)) {
      const pos = s.positions[n.id];
      this.spawnNpc(n.id, n.kind, n.name, pos ? { x: pos[0], y: pos[1] } : null);
      if (n.down) st.anim(n.id, 'faint');
    }
    st.setMarker(s.heroes[s.current]?.id);
    this.renderTop();
  }
  spawnNpc(id, kind, name, at) {
    const k = NPC_PRESETS[kind] ? kind : (Object.keys(NPC_PRESETS).find(x => kind && (x.includes(kind) || kind.includes(x))) || 'villager_man');
    this.stage.addEntity({ id, kind: k, name: name || NPC_PRESETS[k].label, at: at || this.def.arrive || 'door' });
  }
  stageInfo() {
    const st = this.stage;
    const positions = {};
    for (const id of st.ents.keys()) positions[id] = st.nearestPoi(id);
    return {
      places: Object.entries(this.def.pois || {}).map(([id, p]) => ({ id, label: p.label })),
      exits: this.def.exits || [],
      positions,
    };
  }
  heroId(who) { const hero = heroById(this.state, who); return hero ? hero.id : who; }
  speakerName(sp) {
    if (!sp || sp === 'narrator') return '';
    const hero = heroById(this.state, sp);
    if (hero) return hero.name;
    return this.state.npcs[sp]?.name || this.stage.get(sp)?.name || sp;
  }

  // ================================================================ HUD
  renderParty() {
    const box = this.q('#party'); box.innerHTML = '';
    this.state.heroes.forEach((hero, i) => {
      const low = !hero.down && hero.hp <= Math.ceil(hero.maxHp / 3);
      const card = h(`<div class="hero-card panel ${i === this.state.current ? 'turn' : ''} ${hero.down ? 'down' : ''} ${low ? 'low' : ''}" style="--hc:${hero.color}">
        <div class="pt"></div>
        <div><div class="nm" style="color:${hero.color}">${esc(hero.name)} <small>Lv ${hero.level} ${CLASSES[hero.cls].label}</small></div>
          <div class="bar hp"><i style="width:${hero.hp / hero.maxHp * 100}%"></i><span>❤ ${hero.hp}/${hero.maxHp}</span></div>
          <div class="bar en"><i style="width:${hero.energy / hero.maxEnergy * 100}%"></i><span>✦ ${hero.energy}/${hero.maxEnergy}</span></div>
          <div class="st">${hero.down ? 'Knocked out! ' : low ? '⚠ Badly hurt! ' : ''}${esc(hero.status.join(', '))}</div></div></div>`);
      const spr = makeCharacter({ race: hero.race, cls: hero.cls, hair: hero.hair, hairStyle: hero.hairStyle });
      card.querySelector('.pt').append(spriteCanvas(spr, headCrop(spr)));
      card.onclick = () => this.tool('heroes');
      box.append(card);
    });
  }
  renderTop() {
    const s = this.state, loc = LOCATIONS[s.location];
    this.q('#topbar .loc').textContent = loc?.name || s.location;
    this.q('#topbar .reg').textContent = `${REGION_BY_ID[loc?.region]?.name || ''} · ${s.time}`;
    this.q('#topbar .obj').innerHTML = s.objective ? `<b>Goal:</b> ${esc(s.objective)}` : '';
    // the big quest is always on screen, so nobody forgets what the whole adventure is about
    this.q('#topbar .shards').innerHTML = `<span class="quest">🔥 Quest: find the 4 Ember Shards &amp; relight the Dawnlantern</span><span class="count">Shards found: ${s.shards.length}/4${s.shards.length ? ` · ${esc(s.shards.join(' · '))}` : ''}</span>`;
    const top = this.q('#topbar'), k = +getComputedStyle(top.parentNode).getPropertyValue('--hud-k') || 1;
    this.q('#toolbar').style.top = Math.round(top.offsetTop + top.offsetHeight * k + 10 * k) + 'px';   // keep the buttons below the (scaled, maybe taller) top panel
  }
  showText(who, text, speech = false, color = null) {
    const w = this.q('#narration .who');
    const changed = who && (w.textContent !== who || w.classList.contains('hidden-who'));
    w.textContent = who || ''; w.classList.toggle('hidden-who', !who);
    w.style.color = color || '';
    w.style.setProperty('--sc', color || '#f2d46c');
    if (changed) { w.classList.remove('flash'); void w.offsetWidth; w.classList.add('flash'); }   // a new voice: flash the name tag
    const t = this.q('#narration .txt');
    t.classList.toggle('speech', speech);
    t.textContent = text;
  }
  thinking(on, label = 'The Dungeon Master is thinking') {
    if (on) {
      this.q('#narration .who').classList.add('hidden-who');
      this.q('#narration .txt').innerHTML = `<div class="thinking"><div class="lantern-spin"></div>${esc(label)}...</div>`;
    }
  }
  showAsk() {
    const s = this.state, hero = s.heroes[s.current] || s.heroes[0];
    const ask = this.q('#ask');
    ask.classList.remove('hidden');
    this.q('#bottom').classList.add('asking');
    this.q('#ask .who-turn').innerHTML = `<span class="dot" style="display:inline-block;width:22px;height:22px;border-radius:50%;background:${hero.color};border:2px solid #000"></span> What does <b style="color:${hero.color}">&nbsp;${esc(hero.name)}&nbsp;</b> do?`;
    this.q('#ask .swap').innerHTML = s.heroes.length > 1 ? `Someone else? ${s.heroes.map((x, i) => i === s.current ? '' : `<button class="btn small ghost" data-hero="${i}" style="color:${x.color};min-height:36px;font-size:19px;padding:2px 12px">${esc(x.name)}</button>`).join('')}` : '';
    const story = s.campaign === 'scripted';
    const list = (s.suggestions || []).slice(0, story ? 9 : 4);
    const chips = this.q('#ask .chips');
    chips.classList.toggle('story', story);
    chips.innerHTML = list.map((x, i) => `<span class="chip" data-n="${i + 1}" data-label="${esc(x)}">${story ? `<b>${i + 1}</b>` : ''}${esc(x)}</span>`).join('');
    const inp = this.q('#act-in');
    inp.placeholder = hero.down ? `${hero.name} is knocked out... (others can help!)`
      : story ? `Pick a choice (press 1-${list.length}), or type what ${hero.name} does...` : `Type what ${hero.name} does, says or tries...`;
    inp.value = '';
    setTimeout(() => inp.focus(), 50);
    this.stage.setMarker(hero.id);
    this.renderParty();
  }
  hideAsk() { this.q('#ask').classList.add('hidden'); this.q('#bottom').classList.remove('asking'); }

  // ================================================================ DM turns
  submit() {
    const txt = this.q('#act-in').value.trim();
    if (!txt || this.busy) return;
    this.hideAsk();
    const hero = this.state.heroes[this.state.current];
    this.showText(hero.name, txt, true, hero.color);
    this.ask('action', txt);
  }

  /** Send something to the DM and play the reply. */
  async ask(kind, text) {
    if (this.busy || this.dead) return;
    this.busy = true;
    this.lastRequest = [kind, text];
    this.hideAsk();
    this.queue = []; this.replyDone = false; this.pendingTravel = null; this.beatsThisTurn = [];
    await sleep(kind === 'action' ? 700 : 0);
    this.thinking(true, this.state.campaign === 'scripted' ? 'Turning the page' : undefined);
    this.stage.setSpeaker(null);
    let reply;
    const runner = this.runQueue();
    try {
      reply = await this.app.dm.turn(this.state, this.stageInfo(), kind, text, { onBeat: b => this.queue.push(b) });
    } catch (e) {
      console.error(e);
      this.replyDone = true;
      await runner;
      this.busy = false;
      this.showError(explainError(e));
      return;
    }
    this.replyDone = true;
    await runner;
    await this.finishTurn(reply);
  }
  showError(msg) {
    this.showText('', '');
    const t = this.q('#narration .txt');
    t.innerHTML = `<div style="color:#f7cd5f">${esc(msg)}</div>`;
    const row = h('<div class="row" style="margin-top:14px"><button class="btn small gold">Try again</button><button class="btn small ghost">Type something else</button></div>');
    row.children[0].onclick = () => { const [k, tx] = this.lastRequest; this.ask(k, tx); };
    row.children[1].onclick = () => this.showAsk();
    t.append(row);
  }

  async runQueue() {
    this.playing = true;
    let first = true;
    while (!this.dead) {
      if (this.queue.length) {
        const beat = this.queue.shift();
        if (first) first = false;
        this.beatsThisTurn.push(beat);
        await this.playBeat(beat);
      } else if (this.replyDone) break;
      else await sleep(60);
    }
    this.playing = false;
  }

  async playBeat(beat) {
    const s = this.state;
    const sp = beat.speaker && beat.speaker !== 'narrator' ? this.heroId(beat.speaker) : 'narrator';
    const who = this.speakerName(sp);
    const hero = heroById(s, sp);
    this.stage.setSpeaker(sp === 'narrator' ? null : sp);
    const recap = sp === 'narrator' && /^(the |our )?story so far/i.test(beat.text || '') && !this.el.querySelector('.story-banner:not(.out)');
    if (recap) this.banner('The Story So Far', QUEST);
    // stage directions start with the beat
    const evDone = this.runEvents(beat.events || []);
    // text + voice
    const speech = sp !== 'narrator';
    this.showText(who, '', speech, hero?.color);
    const kind = this.stage.get(sp)?.kind || '';
    const voiceP = this.app.voice.speak(beat.text, { speaker: sp, style: speech ? (beat.voice || 'gruff') : 'narrator', hint: `${who} ${kind}`, gender: speech ? this.genderOf(sp, beat, who, kind) : '' });
    const typed = this.typewrite(beat.text);
    let skipped = false;
    const skipP = new Promise(r => { this.skip = () => { skipped = true; r(); }; });
    await Promise.race([Promise.all([typed, voiceP]), skipP]);
    if (skipped) { this.app.voice.stop(); this.finishTyping?.(); }
    else if (!this.app.voice.enabled) await Promise.race([sleep(600 + beat.text.length * 28 / this.app.config.textSpeed), skipP]);
    await Promise.race([evDone, sleep(skipped ? 300 : 4000)]);
    this.skip = null;
    if (recap) this.banner(null);
    if (!skipped) await sleep(350);
  }
  advance() { if (this.skip) this.skip(); }

  /**
   * Whether a speaker should sound like a man ('m'), a woman ('f') or either ('n' / '').
   * Heroes use what the players picked; Claude says for everyone else (and we remember it so a
   * character keeps their voice); otherwise guess from the name and what kind of character they are.
   */
  genderOf(sp, beat, name, kind) {
    const hero = heroById(this.state, sp);
    if (hero) return hero.gender || '';
    const npc = this.state.npcs[sp];
    const said = { male: 'm', female: 'f' }[beat.gender];
    if (said) { if (npc) npc.gender = said; return said; }
    return npc?.gender || guessGender(sp, name, kind);
  }

  typewrite(text) {
    const t = this.q('#narration .txt');
    const speed = 42 * (this.app.config.textSpeed || 1);
    return new Promise(resolve => {
      let i = 0, done = false;
      const fin = () => { if (done) return; done = true; t.textContent = text; clearInterval(iv); this.finishTyping = null; resolve(); };
      this.finishTyping = fin;
      const iv = setInterval(() => {
        i += Math.max(1, Math.round(speed / 30));
        t.textContent = text.slice(0, i);
        if (i >= text.length) fin();
      }, 1000 / 30);
    });
  }

  /** Play a beat's stage directions in order; moves/anims run alongside, projectiles are awaited. */
  async runEvents(events) {
    const st = this.stage, s = this.state;
    const pending = [];
    for (const raw of events) {
      const ev = { ...raw, who: this.heroId(raw.who), at: raw.at ? this.heroId(raw.at) : '' };
      try { this.app.audio?.onEvent(ev); } catch (err) { console.warn('sound failed', err); }
      try {
        switch (ev.type) {
          case 'move': pending.push(st.moveTo(ev.who, ev.at, { run: ev.kind === 'run' })); await sleep(120); break;
          case 'spawn': {
            if (!ev.who) break;
            applyEvent(s, ev);
            if (st.has(ev.who)) st.removeEntity(ev.who);
            this.spawnNpc(ev.who, ev.kind, ev.text, ev.at || null);
            s.npcs[ev.who].kind = st.get(ev.who)?.kind || s.npcs[ev.who].kind;
            break;
          }
          case 'despawn': {
            const id = ev.who;
            if (!st.has(id)) { applyEvent(s, ev); break; }
            if (ev.kind) { await st.effect(ev.kind, id); st.removeEntity(id); }
            else {
              const exit = this.def.arrive || 'door';
              pending.push(st.moveTo(id, exit).then(() => st.removeEntity(id)));
            }
            applyEvent(s, ev);
            break;
          }
          case 'face': st.face(ev.who, ev.at); break;
          case 'anim': {
            const e = st.get(ev.who);
            if (e?.creature && ev.kind === 'sleep') { st.anim(ev.who, 'nod'); e.asleep = true; e.zzzAt = st.t; break; }
            pending.push(st.anim(ev.who, ev.kind, ev.at || null));
            break;
          }
          case 'effect': {
            const target = ev.at || ev.who, src = ev.at && ev.who ? ev.who : null;
            if (!target) break;
            if (src) await st.effect(ev.kind, target, src);
            else pending.push(st.effect(ev.kind, target));
            break;
          }
          case 'emote': st.emote(ev.who, ev.kind); break;
          case 'travel': if (LOCATIONS[ev.at]) this.pendingTravel = ev.at; break;
          case 'time': applyEvent(s, ev); st.setTime(s.time); this.renderTop(); break;
          case 'weather': applyEvent(s, ev); st.setWeather(s.weather); break;
          case 'shake': st.shake(Math.min(8, Math.max(1, ev.amount || 3)), 0.4); break;
          case 'flash': st.flash(/^#|^rgb|^[a-z]+$/i.test(ev.kind) ? ev.kind : '#ffffff', 0.45, 0.35); break;
          case 'sound': case 'fanfare': break;                              // audio.onEvent already played it
          default: this.showNotes(applyEvent(s, ev));
        }
      } catch (err) { console.warn('event failed', ev, err); }
    }
    this.renderParty(); this.renderTop();
    await Promise.all(pending);
  }
  showNotes(notes) {
    const st = this.stage;
    for (const n of notes) {
      if (n.float && st.has(n.float[0])) st.floatText(...n.float);
      if (n.hurt && st.has(n.hurt)) st.anim(n.hurt, 'hurt');
      if (n.down && st.has(n.down)) { setTimeout(() => st.anim(n.down, 'faint'), 450); this.app.audio?.sfx('faint', { delay: 0.45 }); }
      if (n.npcDown && st.has(n.npcDown)) { setTimeout(() => st.anim(n.npcDown, 'faint'), 450); this.app.audio?.sfx('faint', { delay: 0.45 }); }
      if (n.up && st.has(n.up)) { st.anim(n.up, 'revive'); this.app.audio?.sfx('revive'); }
      if (n.levelup) { st.effect('levelup', n.levelup.id); this.app.audio?.sfx('levelup', { gap: 0 }); n.msgs.forEach((m, i) => setTimeout(() => toast(m, true), i * 1800)); }
      if (n.shard) { st.effect('holy', this.state.heroes[this.state.current]?.id); this.app.audio?.sfx('shard'); st.flash('#fff0a4', 0.5, 0.8); }
      if (n.toast && !n.levelup) toast(n.toast, !!n.shard);
    }
  }

  async finishTurn(reply) {
    const s = this.state;
    s.turn++;
    if (reply.objective) s.objective = reply.objective;
    if (reply.journal) s.journal.push(reply.journal);
    s.suggestions = reply.suggestions || [];
    s.mode = reply.mode || s.mode; s.mood = reply.mood || s.mood;
    if (s.mode === 'combat' || s.mode === 'battle') s.lastFightTurn = s.turn;
    this.app.onMood?.(s.mood);
    s.lastBeats = (this.beatsThisTurn || []).slice(-3).map(b => ({ speaker: b.speaker, text: b.text }));
    const nx = s.heroes.findIndex(x => x.id === reply.next_player || x.name === reply.next_player);
    if (nx >= 0) s.current = nx;
    this.renderTop(); this.renderParty();

    let follow = null;
    if (this.pendingTravel) {
      const to = this.pendingTravel; this.pendingTravel = null;
      const newRegion = LOCATIONS[to]?.region !== LOCATIONS[s.location]?.region;
      await this.travel(to);
      follow = ['system', `The party has arrived at ${LOCATIONS[to].name} [${to}]. Describe the new place and what's happening here, spawn the characters who are here, and give the heroes something to do.`];
      // Claude games: a short "story so far" when the party reaches a new land, or after a long stretch
      if (s.campaign === 'claude' && (newRegion || s.turn - (s.lastRecapTurn ?? 0) >= 8)) {
        s.lastRecapTurn = s.turn;
        follow[1] += ' Begin with ONE narrator beat (max 45 words) that starts with "The story so far:" and recaps, in simple words for kids: the big quest (four Ember Shards, relight the Dawnlantern), the most important things the heroes have done, how many shards they have, and why they came here.';
      }
    } else if (allDown(s)) {
      s.defeats++;
      follow = ['system', 'PARTY DEFEATED - every hero has been knocked out. Narrate the defeat gently and where they wake up, then travel there and revive them.'];
    }
    this.busy = false;
    this.autosave();
    if (follow) return this.ask(...follow);
    if (reply.roll?.needed) return this.dice(reply.roll);
    this.showAsk();
  }
  afterTurn() { this.busy = false; this.showAsk(); }

  async travel(to) {
    const st = this.stage;
    this.app.voice.stop();
    const s = this.state, region = LOCATIONS[to]?.region;
    const seen = s.regionsSeen ||= [LOCATIONS[s.location]?.region].filter(Boolean);
    this.app.audio?.sfx('travel');
    await st.fade(1, 2.2);
    applyEvent(s, { type: 'travel', at: to });
    this.enterLocation(to);
    await sleep(250);
    if (region && !seen.includes(region)) { seen.push(region); this.app.audio?.fanfare('full'); }   // first time in a new land
    await st.fade(0, 1.6);
  }

  async autosave() {
    if (/[?&]test=/.test(location.search) && !/[?&]save=1/.test(location.search)) return;   // automated checks never touch real saves
    const s = this.state;
    s.positions = {};
    for (const [id, e] of this.stage.ents) s.positions[id] = [+e.x.toFixed(2), +e.y.toFixed(2)];
    try { await writeSave('Autosave', serialize(s, 'Autosave')); } catch (e) { console.warn('autosave failed', e); }
  }

  // ================================================================ dice
  dice(roll) {
    const s = this.state;
    const hero = heroById(s, roll.player) || s.heroes[s.current];
    s.current = s.heroes.indexOf(hero);
    this.renderParty(); this.stage.setMarker(hero.id);
    const stat = STATS.includes(roll.stat) ? roll.stat : CLASSES[hero.cls].primary;
    const { parts, mod } = rollParts(hero, stat, { power: roll.power, reason: roll.reason });
    const target = [7, 9, 11, 13].includes(roll.target) ? roll.target : Math.max(5, Math.min(15, roll.target || 9));
    const need = target - mod;
    const vals = [0, 0];
    const sign = n => (n >= 0 ? '+' : '−') + Math.abs(n);
    const pct = m => Math.round(chanceOf(m, target) * 100);
    const plain = pct(0), withB = pct(mod);
    // every bonus as its own chip: green helps, red hurts - so it's obvious what changed the odds
    const chips = parts.map(p => `<span class="bonus ${p.value >= 0 ? 'up' : 'down'}" title="${esc(p.why)}"><b>${sign(p.value)}</b> ${esc(p.label)}<small>${esc(p.why)}</small></span>`).join('')
      || '<span class="bonus none">No bonuses for this one - just the dice!</span>';
    const unusedPower = roll.power && !parts.some(p => p.why === 'using one of their powers');
    const el = h(`<div class="dice-panel">
      <div class="who" style="color:${hero.color}">${esc(hero.name)}${roll.power ? ` uses <b>${esc(roll.power)}</b>` : ''}</div>
      <div class="why">Roll ${esc(roll.reason || 'the dice')}!</div>
      <div class="math">${STAT_INFO[stat].icon} ${STAT_INFO[stat].label} check &nbsp;·&nbsp; ${DIFF_NAME[target] || 'Target'}: get <b>${target}</b> or more</div>
      <div class="bonuses"><span class="lbl">Bonuses:</span>${chips}${parts.length ? `<span class="bonus total">= <b>${sign(mod)}</b> total</span>` : ''}</div>
      ${unusedPower ? `<div class="odds">(${esc(roll.power)} isn't one of ${esc(hero.name)}'s powers, so no bonus for it.)</div>` : ''}
      <div class="chance">
        <div class="crow"><span>Just the dice</span><div class="cbar"><i style="width:${plain}%"></i></div><b>${plain}%</b></div>
        <div class="crow mine" style="--hc:${hero.color}"><span>With ${esc(hero.name)}'s bonuses</span><div class="cbar"><i style="width:${withB}%"></i></div><b>${withB}%</b></div>
      </div>
      <div class="odds">You need <b>${need <= 2 ? 'any roll' : need + ' or more'}</b> on the two dice (${Math.round(chanceOf(mod, target, true) * 100)}% for at least a partial success)</div>
      <div class="dice-row"><div class="die empty" data-d="0"></div><div class="plus">+</div><div class="die empty" data-d="1"></div></div>
      <div class="dice-hint">Roll your two real dice, then click each die (or type the numbers 1-6) to match them.</div>
      <div class="res"></div>
      <div class="row" style="justify-content:center;margin-top:18px;gap:20px">
        <button class="btn ghost" id="d-auto">🎲 Roll for me</button>
        <button class="btn gold" id="d-ok" disabled>Done</button>
      </div></div>`);
    const m = modal(el, { locked: true });
    const dieEls = [...el.querySelectorAll('.die')];
    const paint = (i) => {
      const d = dieEls[i], v = vals[i];
      d.classList.toggle('empty', !v); d.innerHTML = '';
      if (v) for (const [x, y] of DIE_DOTS[v]) d.append(h(`<i style="left:${x}%;top:${y}%"></i>`));
      el.querySelector('#d-ok').disabled = !(vals[0] && vals[1]);
    };
    let next = 0;
    const audio = this.app.audio;
    dieEls.forEach((d, i) => d.onclick = () => { vals[i] = vals[i] % 6 + 1; next = i === 0 ? 1 : 0; paint(i); audio?.sfx('die_click', { gap: 0 }); });
    const keys = e => {
      if (/^[1-6]$/.test(e.key)) { vals[next] = +e.key; paint(next); next = next === 0 ? 1 : 0; audio?.sfx('die_click', { gap: 0 }); e.preventDefault(); e.stopPropagation(); }
      else if (e.key === 'Enter' && vals[0] && vals[1]) { e.preventDefault(); e.stopPropagation(); el.querySelector('#d-ok').click(); }
    };
    window.addEventListener('keydown', keys, true);
    el.querySelector('#d-auto').onclick = async () => {
      dieEls.forEach(d => d.classList.add('rolling'));
      audio?.sfx('dice_roll', { gap: 0 });
      for (let k = 0; k < 10; k++) { vals[0] = 1 + (Math.random() * 6 | 0); vals[1] = 1 + (Math.random() * 6 | 0); paint(0); paint(1); await sleep(70); }
      dieEls.forEach(d => d.classList.remove('rolling'));
      audio?.sfx('dice_land', { gap: 0 });
    };
    let luckyUsed = false;
    el.querySelector('#d-ok').onclick = async () => {
      const r = resolveRoll(vals[0], vals[1], mod, target);
      if (vals[0] === 6 && vals[1] === 6) audio?.fanfare('short');                     // double sixes!
      else audio?.sfx({ critical_success: 'sting_crit', success: 'sting_success', partial_success: 'sting_partial', failure: 'sting_failure', critical_failure: 'sting_critfail' }[r.outcome], { gap: 0 });
      el.querySelector('.res').innerHTML = `<div class="math">${vals[0]} + ${vals[1]} ${mod >= 0 ? '+' : '−'} ${Math.abs(mod)} = <b>${r.total}</b> vs ${target}</div><div class="result ${r.outcome}">${OUTCOME_LABEL[r.outcome]}</div>`;
      el.querySelector('.dice-hint').classList.add('hidden');
      const ok = el.querySelector('#d-ok'), auto = el.querySelector('#d-auto');
      const canLuck = !luckyUsed && hero.powers.includes('Lucky Break') && !hero.luckUsed && (r.outcome === 'failure' || r.outcome === 'critical_failure' || r.outcome === 'partial_success');
      auto.classList.add('hidden');
      if (canLuck) {
        auto.outerHTML = '<button class="btn ghost" id="d-luck">🍀 Use Lucky Break (roll again)</button>';
        el.querySelector('#d-luck').onclick = () => {
          luckyUsed = true; hero.luckUsed = true; vals[0] = vals[1] = 0; paint(0); paint(1);
          el.querySelector('.res').innerHTML = ''; el.querySelector('.dice-hint').classList.remove('hidden');
          el.querySelector('#d-luck').remove(); ok.textContent = 'Done'; ok.onclick = done; ok.disabled = true;
        };
      }
      ok.textContent = 'Continue →';
      ok.onclick = () => finish(r);
      if (r.outcome === 'critical_success') this.stage.effect('confetti', hero.id);
      if (r.outcome === 'critical_failure') this.stage.emote(hero.id, 'sweat');
    };
    const done = el.querySelector('#d-ok').onclick;
    const finish = r => {
      window.removeEventListener('keydown', keys, true);
      m.close();
      const why = parts.length ? ` (${parts.map(p => `${p.label} ${sign(p.value)}`).join(', ')})` : '';
      const txt = `${hero.name} [${hero.id}] rolled ${r.d1} and ${r.d2}, plus ${STAT_INFO[stat].label} bonuses ${mod >= 0 ? '+' : ''}${mod}${why} = ${r.total} against ${target} (${DIFF_NAME[target] || ''}) ${roll.reason}${roll.power ? ` using ${roll.power}` : ''}. outcome=${r.outcome}. Narrate what happens.`;
      this.ask('roll', txt);
    };
  }

  // ================================================================ tools & menus
  onKey(e) {
    if (this.dead) return;
    const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === 'Escape') { if (!closeTopModal()) this.tool('menu'); e.preventDefault(); return; }
    if (topModal() || typing) return;
    if (e.key === 'Enter' || e.key === ' ') { this.advance(); e.preventDefault(); return; }
    const k = e.key.toLowerCase();
    if (k === 'm') this.tool('map'); else if (k === 'j') this.tool('journal'); else if (k === 'h') this.tool('heroes');
  }
  tool(name) {
    if (topModal()) return;
    if (name === 'map') this.openMap();
    else if (name === 'journal') this.openJournal();
    else if (name === 'heroes') this.openHeroes();
    else if (name === 'menu') this.openMenu();
  }
  openJournal() {
    const s = this.state;
    modal(`<h2>Journal</h2><div class="journal">
      <p><b style="color:#f7cd5f">Goal:</b> ${esc(s.objective || 'Explore and see what happens!')}</p>
      <p><b style="color:#f7cd5f">Ember Shards:</b> ${s.shards.length ? esc(s.shards.join(', ')) : 'none yet'} (${s.shards.length}/4)</p>
      <ol>${s.journal.map(j => `<li>${esc(j)}</li>`).join('') || '<li class="muted">Nothing written yet.</li>'}</ol></div>`);
  }
  openHeroes() {
    const s = this.state;
    const el = h(`<div><h2>The Heroes</h2><div class="sheet-grid"></div></div>`);
    for (const x of s.heroes) {
      const card = h(`<div class="sheet panel"><div class="pt"></div><div>
        <h3 style="color:${x.color}">${esc(x.name)}</h3>
        <div class="line">Level ${x.level} ${RACES[x.race].label} ${CLASSES[x.cls].label} · XP ${x.xp} · Gold ${x.gold || 0}</div>
        <div class="line">❤ ${x.hp}/${x.maxHp} &nbsp; ✦ ${x.energy}/${x.maxEnergy}${x.down ? ' &nbsp; <b style="color:#e2664a">Knocked out</b>' : ''}${x.status.length ? ` &nbsp; <span style="color:#f7cd5f">${esc(x.status.join(', '))}</span>` : ''}</div>
        <div class="line">${STATS.map(st => `${STAT_INFO[st].label} ${x.stats[st] >= 0 ? '+' : ''}${x.stats[st]}`).join(' · ')}</div>
        <div class="line voice-pick">He or she: ${Object.entries(GENDERS).map(([k, g]) => `<button class="btn small ${x.gender === k ? 'gold' : 'ghost'}" data-gh="${x.id}" data-g="${k}">${g.label}</button>`).join('')}</div>
        <div class="line" style="color:#f2d46c;margin-top:8px">Powers</div>
        <div class="items">${x.powers.map(p => `<b>${esc(p)}</b> <span class="muted">(${POWERS[p]?.cost ? POWERS[p].cost + '✦' : 'free'})</span> ${esc(POWERS[p]?.desc || '')}`).join('<br>')}</div>
        <div class="line" style="color:#f2d46c;margin-top:8px">Items</div>
        <div class="items">${esc(x.items.join(', ') || 'nothing')}</div></div></div>`);
      card.querySelector('.pt').append(spriteCanvas(makeCharacter({ race: x.race, cls: x.cls, hair: x.hair, hairStyle: x.hairStyle })));
      el.querySelector('.sheet-grid').append(card);
    }
    el.onclick = e => {
      const b = e.target.closest('[data-gh]'); if (!b) return;
      const x = heroById(s, b.dataset.gh); if (!x) return;
      x.gender = b.dataset.g;
      el.querySelectorAll(`[data-gh="${x.id}"]`).forEach(o => { o.classList.toggle('gold', o === b); o.classList.toggle('ghost', o !== b); });
      this.app.voice.speak(`Hello! I'm ${x.name}.`, { speaker: x.id, style: 'cheerful', gender: x.gender });
      this.autosave();
    };
    modal(el);
  }
  openMenu() {
    const el = h(`<div style="width:560px;display:flex;flex-direction:column;gap:16px"><h2>Paused</h2>
      <button class="btn" data-m="resume">Resume</button><button class="btn" data-m="save">💾 Save game</button>
      <button class="btn" data-m="load">📂 Load game</button><button class="btn" data-m="settings">⚙ Settings</button>
      <button class="btn ghost" data-m="quit">Quit to title</button></div>`);
    const m = modal(el);
    el.onclick = e => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      m.close();
      if (b.dataset.m === 'save') this.openSave();
      if (b.dataset.m === 'load') this.app.openLoad();
      if (b.dataset.m === 'settings') this.app.openSettings();
      if (b.dataset.m === 'quit') { this.autosave(); this.app.toTitle(); }
    };
  }
  async openSave() {
    const s = this.state;
    const def = `${s.heroes.map(x => x.name).join(' ')} ${new Date().toLocaleDateString().replace(/\//g, '-')}`;
    const el = h(`<div><h2>Save game</h2>
      <div class="field"><label>Name</label><input type="text" id="sv-name" value="${esc(def)}" maxlength="60" autofocus></div>
      <div class="row" style="justify-content:flex-end"><button class="btn gold" id="sv-go">Save</button></div>
      <div class="hint" style="margin:20px 0 10px">Or overwrite:</div><div class="save-list"></div></div>`);
    const m = modal(el);
    const doSave = async name => {
      this.autosave();
      s.positions = {}; for (const [id, e] of this.stage.ents) s.positions[id] = [+e.x.toFixed(2), +e.y.toFixed(2)];
      try { const n = await writeSave(name, serialize(s, name)); toast(`Saved "${n}"`); m.close(); } catch (e) { toast('Save failed: ' + e.message); }
    };
    el.querySelector('#sv-go').onclick = () => doSave(el.querySelector('#sv-name').value);
    el.querySelector('#sv-name').addEventListener('keydown', e => { if (e.key === 'Enter') doSave(e.target.value); e.stopPropagation(); });
    const list = await listSaves().catch(() => []);
    el.querySelector('.save-list').innerHTML = list.filter(x => x.name !== 'Autosave').map(x => `<div class="save-item"><span>${esc(x.name)}<small>${new Date(x.time).toLocaleString()}</small></span><button class="btn small" data-n="${esc(x.name)}">Overwrite</button></div>`).join('') || '<div class="muted" style="font-size:22px">No saves yet.</div>';
    el.querySelector('.save-list').onclick = e => { const b = e.target.closest('[data-n]'); if (b) doSave(b.dataset.n); };
  }

  openMap() { this.mapView = openWorldMap(this); }
}
