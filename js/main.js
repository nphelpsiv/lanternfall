// Lanternfall - start-up: title screen, settings, character creator, loading, and the play screen.

import { Stage } from './engine/stage.js';
import { TAVERN } from './pixel/maps/tavern.js';
import { Voice } from './ui/voice.js';
import { ClaudeDM, MODELS } from './game/dm.js';
import { QUEST, STARTS, START_BY_ID } from './game/prompt.js';
import { ScriptedDM } from './game/campaign/engine.js';
import { newGame, deserialize } from './game/state.js';
import { h, esc, modal, toast, closeTopModal, topModal } from './ui/dom.js';
import { loadConfig, listSaves, readSave, deleteSave } from './ui/storage.js';
import { openSettings } from './ui/settings.js';
import { openCreator } from './ui/creator.js';
import { Play } from './ui/play.js';
import { GameAudio } from './audio/index.js';

const appEl = document.getElementById('app');
function fit() {
  const k = Math.min(innerWidth / 1920, innerHeight / 1080);
  document.documentElement.style.setProperty('--k', k);
}
addEventListener('resize', fit); fit();

const app = {
  config: null, stage: null, voice: new Voice(), audio: new GameAudio(), dm: null, play: null, title: null,
  onMood(m) { this.audio.setMood(m); },
  onSound(k) { this.audio.onEvent({ type: 'sound', kind: k }); },

  applyConfig() {
    const c = this.config;
    this.voice.enabled = c.voiceOn; this.voice.rate = c.voiceRate; this.voice.narratorName = c.narrator;
    this.audio.setVolumes({ music: c.musicVolume ?? 0.7, amb: c.ambVolume ?? 0.7, sfx: c.sfxVolume ?? 0.8 });
    if (this.play) this.dm = this.dmFor(this.play.state);
    this.title?.querySelector('.foot') && (this.title.querySelector('.foot').innerHTML = this.footText());
  },
  /** Each adventure is told one way, start to finish: the written Storybook, or Claude. */
  dmFor(state) { return state.campaign === 'scripted' ? new ScriptedDM() : new ClaudeDM(this.config); },
  claudeReady() { return this.config.dmBackend === 'subscription' || !!this.config.apiKey; },
  footText() {
    const label = esc(MODELS.find(m => m.id === this.config.model)?.label || this.config.model);
    if (this.config.dmBackend === 'subscription') return `Storybook campaign, or Claude Dungeon Master (${label}, using your Claude subscription through Claude Code)`;
    return this.config.apiKey
      ? `Storybook campaign, or Claude Dungeon Master (${label})`
      : 'Storybook campaign ready · add Claude in Settings for a Claude Dungeon Master too';
  },
  /** "How should this story be told?" - resolves 'scripted', 'claude', or null (go back). */
  chooseCampaign() {
    return new Promise(resolve => {
      const ready = this.claudeReady();
      const el = h(`<div class="campaign-pick"><h2>How should this story be told?</h2>
        <div class="cp-row">
          <button class="cp-card" data-c="scripted" autofocus><div class="cp-ico">📖</div><b>The Storybook Campaign</b>
            <p>A fully written adventure across all of Aldermere. Pick from choices, roll the dice, and find the four Ember Shards. Every choice changes the story.</p>
            <small>Works any time - no Claude needed.</small></button>
          <button class="cp-card" data-c="claude"><div class="cp-ico">✨</div><b>Claude Dungeon Master</b>
            <p>Claude makes up the story as you play. Type anything you can imagine, and Claude answers as narrator and every character.</p>
            <small>${ready ? (this.config.dmBackend === 'subscription' ? 'Uses your Claude subscription.' : 'Uses your Claude API key.') : 'Set up Claude in Settings first.'}</small></button>
        </div>
        <button class="btn ghost" data-c="">← Back to the heroes</button></div>`);
      const m = modal(el, { locked: true });
      el.onclick = e => {
        const b = e.target.closest('[data-c]'); if (!b) return;
        const pick = b.dataset.c || null;
        if (pick === 'claude' && !ready) { toast('Claude isn\'t set up yet - open Settings from the title screen, or pick the Storybook.'); return; }
        m.close();
        if (pick !== 'claude') return resolve(pick);
        this.chooseStart().then(start => (start ? resolve({ campaign: 'claude', start }) : this.chooseCampaign().then(resolve)));
      };
    });
  },
  /** "Where does your story begin?" (Claude campaigns) - resolves a start id, or null (go back). */
  chooseStart() {
    return new Promise(resolve => {
      const el = h(`<div class="start-pick"><h2>Where does your story begin?</h2>
        <p class="sp-quest">The quest is always the same: <b>${esc(QUEST)}</b> Only the first scene changes.</p>
        <div class="sp-grid">${STARTS.map((s, i) => `<button class="cp-card sp-card" data-s="${s.id}" ${i === 0 ? 'autofocus' : ''}>
            <div class="cp-ico">${s.icon}</div><b>${esc(s.label)}</b><i>${esc(s.where)}</i><p>${esc(s.blurb)}</p></button>`).join('')}
          <button class="cp-card sp-card" data-s="random"><div class="cp-ico">🎲</div><b>Surprise us!</b><i>Anywhere in Aldermere</i><p>Let the dice pick where the adventure begins.</p></button>
        </div>
        <button class="btn ghost" data-s="">← Back</button></div>`);
      const m = modal(el, { locked: true });
      el.onclick = e => {
        const b = e.target.closest('[data-s]'); if (!b) return;
        let pick = b.dataset.s || null;
        if (pick === 'random') pick = STARTS[(Math.random() * STARTS.length) | 0].id;
        m.close(); resolve(pick);
      };
    });
  },
  openSettings() { return openSettings(this); },

  // ---------------- title ----------------
  toTitle() {
    this.play?.unmount(); this.play = null;
    this.voice.stop();
    this.stage.setLocation(TAVERN, { time: 'night' });
    this.audio.title();
    for (const [id, kind, at] of [['mabel', 'innkeeper', 'behind_bar'], ['bard', 'bard', 'stage'], ['cat', 'cat', { x: 1.9, y: 4.6 }], ['v1', 'villager_man', 'table_fire'], ['v2', 'dwarf_miner', 'table_mid'], ['stranger', 'hooded_stranger', 'balcony']]) this.stage.addEntity({ id, kind, at });
    this.stage.anim('cat', 'nod'); this.stage.get('cat').asleep = true;
    this.stage.effect('music', 'bard');
    this.stage.fade(0, 1);
    this.title?.remove();
    this.title = h(`<div id="title">
      <div class="logo">LANTERNFALL</div>
      <div class="sub">A family adventure for 1-4 brave heroes</div>
      <div class="menu">
        <button class="btn gold" data-t="new">New Adventure</button>
        <button class="btn" data-t="continue">Continue</button>
        <button class="btn" data-t="load">Load Game</button>
        <button class="btn" data-t="settings">Settings</button>
        <button class="btn ghost" data-t="quit">Quit</button>
      </div>
      <div class="foot">${this.footText()}</div></div>`);
    appEl.append(this.title);
    this.title.onclick = e => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      const t = b.dataset.t;
      if (t === 'new') this.newAdventure();
      if (t === 'continue') this.continueGame();
      if (t === 'load') this.openLoad();
      if (t === 'settings') this.openSettings();
      if (t === 'quit') this.quit();
    };
    listSaves().then(l => { if (!l.length) this.title?.querySelector('[data-t=continue]')?.setAttribute('disabled', ''); }).catch(() => {});
    setTimeout(() => this.title?.querySelector('[data-t=new]')?.focus(), 50);
  },

  /** Quit: stop the little helper server and close the game window. */
  async quit() {
    this.voice.stop();
    this.audio.setVolumes?.({ music: 0, amb: 0, sfx: 0 });
    await fetch('/api/quit', { method: 'POST', headers: { 'X-Lanternfall': '1' } }).catch(() => {});
    window.close();
    // if the browser won't let the page close itself, say goodbye instead
    setTimeout(() => {
      this.title?.remove(); this.title = null;
      appEl.append(h('<div id="title"><div class="logo">LANTERNFALL</div><div class="sub">Thanks for playing! You can close this window now.</div></div>'));
    }, 400);
  },

  newAdventure() {
    this.title?.remove(); this.title = null;
    openCreator(appEl, {
      onBack: () => this.toTitle(),
      chooseCampaign: () => this.chooseCampaign(),
      onStart: (specs, pick) => this.startGame(this.makeGame(specs, pick)),
    });
  },
  /** A fresh game for the chosen campaign: 'scripted', 'claude', or { campaign: 'claude', start }. */
  makeGame(specs, pick) {
    const campaign = typeof pick === 'string' ? pick : pick?.campaign || 'claude';
    const state = Object.assign(newGame(specs), { campaign });
    const start = campaign === 'claude' && START_BY_ID[pick?.start || 'hearthollow'];
    if (start) Object.assign(state, { start: start.id, location: start.loc, time: start.time, discovered: [...start.discovered] });
    return state;
  },
  async continueGame() {
    try {
      const list = await listSaves();
      if (!list.length) return toast('No saved games yet.');
      this.startGame(deserialize(await readSave(list[0].name)));
    } catch (e) { toast('Could not load: ' + e.message); }
  },
  async openLoad() {
    const list = await listSaves().catch(() => []);
    const el = h(`<div><h2>Load game</h2><div class="save-list">${list.map(x => `<div class="save-item"><span>${esc(x.name)}<small>${new Date(x.time).toLocaleString()}</small></span>
      <span class="row"><button class="btn small gold" data-load="${esc(x.name)}">Load</button><button class="btn small ghost" data-del="${esc(x.name)}" title="Delete">🗑</button></span></div>`).join('') || '<div class="muted" style="font-size:24px">No saved games yet.</div>'}</div></div>`);
    const m = modal(el);
    el.onclick = async e => {
      const l = e.target.closest('[data-load]'), d = e.target.closest('[data-del]');
      if (l) {
        try { const s = deserialize(await readSave(l.dataset.load)); m.close(); this.startGame(s); } catch (err) { toast('Could not load: ' + err.message); }
      }
      if (d) {
        if (d.dataset.confirm) { await deleteSave(d.dataset.del); d.closest('.save-item').remove(); toast('Deleted'); }
        else { d.dataset.confirm = '1'; d.textContent = 'Delete?'; d.classList.remove('ghost'); }
      }
    };
  },

  startGame(state) {
    state.campaign ||= 'claude';                     // saves from before the Storybook existed were Claude games
    this.dm = this.testDM || this.dmFor(state);
    this.title?.remove(); this.title = null;
    this.play?.unmount();
    this.stage.fade(1, 4);
    this.audio.setMood(state.mood || 'calm');
    this.play = new Play(this, state);
    this.play.mount();
    this.stage.fade(0, 1.2);
    this.play.begin();
    window.__lf = this;   // handy for debugging in the console
  },
};

(async function boot() {
  app.config = await loadConfig();
  app.stage = new Stage(document.getElementById('scene'), document.getElementById('overlay'));
  app.audio.init();
  app.voice.onSpeak = on => app.audio.speaking(on);
  app.applyConfig();
  await Promise.all([document.fonts.load('600 30px "Pixelify Sans"'), document.fonts.load('600 30px "LF Digits"', '0123456789')]).catch(() => {});
  app.stage.start();
  app.toTitle();
  // automated checks: index.html?test=creator | campaign | play | action | dice | roll | story  (the Storybook unless it says claude/sub)
  const params = new URLSearchParams(location.search), test = params.get('test');
  if (test) {
    const claude = test === 'claude' || test === 'sub';
    app.testDM = test === 'claude' ? new ClaudeDM({ ...app.config, dmBackend: 'api', apiKey: 'sk-ant-invalid-test-key' })
      : test === 'sub' ? new ClaudeDM({ ...app.config, dmBackend: 'subscription', model: 'claude-sonnet-5-5' })   // real turns through Claude Code
      : null;
    app.voice.enabled = false;
    if (test === 'creator') app.newAdventure();
    else if (test === 'campaign') { app.title?.remove(); app.chooseCampaign(); }
    else if (test === 'startpick') { app.title?.remove(); app.chooseStart(); }
    else if (test === 'continue') app.continueGame();
    else if (test === 'title') { /* just the title screen */ }
    else if (test === 'settings') app.openSettings();
    else if (test === 'musicroom') import('./ui/settings.js').then(m => m.openMusicRoom(app));
    else if (test === 'story') import('./game/campaign/autoplay.js').then(m => m.autoplay(app, params));
    else {
      app.startGame(app.makeGame([
        { name: 'Bram', race: 'human', cls: 'knight', hair: 'brown', hairStyle: 'short', color: '#eea43c', gender: 'm' },
        { name: 'Lyra', race: 'elf', cls: 'mage', hair: 'silver', hairStyle: 'long', color: '#89b3db', gender: 'f' },
        { name: 'Grub', race: 'orc', cls: 'rogue', hair: 'black', hairStyle: 'short', color: '#81a853', gender: 'm' },
      ], claude ? { campaign: 'claude', start: params.get('start') || 'hearthollow' } : 'scripted'));
      const wait = async () => { while (app.play.busy || !document.querySelector('#ask:not(.hidden)')) await new Promise(r => setTimeout(r, 100)); };
      const skipAll = async () => { while (app.play.busy || !document.querySelector('#ask:not(.hidden)')) { app.play.advance(); await new Promise(r => setTimeout(r, 50)); } };
      if (test === 'dicepanel') {   // the dice panel with a power, a racial knack and a bad status
        await skipAll(); app.play.state.heroes[2].status.push('hexed');
        app.play.dice({ needed: true, player: 'h3', stat: 'agility', target: 9, reason: 'to sneak past the guards and look for hidden clues', power: 'Sneak' });
      }
      if (test === 'map') {         // the world map with a walked route and some notes
        await skipAll(); app.play.hideAsk();
        const s = app.play.state;
        s.trail = ['hh_tavern', 'hh_square', 'hh_lane', 'gm_crossroads', 'gm_road', 'ss_bazaar', 'ss_dunes', 'ss_tomb'];
        s.location = 'ss_tomb'; s.shards = ['Wisdom'];
        s.discovered.push('gm_crossroads', 'gm_farm', 'ss_bazaar', 'ss_dunes', 'ss_tomb', 'wp_oak', 'sm_grotto', 'ff_caverns');
        s.marks = [{ at: 'wp_oak', kind: 'shard', text: 'Shard of Courage - inside the Oak', done: false }, { at: 'sm_grotto', kind: 'shard', text: 'Shard of Kindness - smugglers have it', done: false },
          { at: 'ff_caverns', kind: 'danger', text: 'Something big guards the caves', done: false }, { at: 'ss_tomb', kind: 'shard', text: 'Shard of Wisdom (found!)', done: true },
          { at: 'wp_cottage', kind: 'person', text: 'Old Nettle knows a cure', done: false }, { at: 'bs_throne', kind: 'quest', text: 'Bring the shards to the Queen', done: false }];
        s.heroes[1].hp = 2;
        app.play.renderParty();
        app.play.openMap();
        if (params.get('zoom')) setTimeout(() => document.querySelector(`#mapview [data-z="${params.get('zoom')}"]`)?.click(), 300);
      }
      if (test === 'speaker') {     // someone talking: flashing outline + name tags
        await skipAll(); app.play.hideAsk();
        const who = params.get('who') || 'h2';
        app.stage.setSpeaker(who); app.play.showText(app.play.speakerName(who), 'Psst! Over here - I think I saw something glowing under the stairs!', true, app.play.state.heroes.find(x => x.id === who)?.color);
      }
      if (test === 'sub') {   // opening scene + one action through Claude Code, reported on the console
        const t0 = performance.now(), log = s => console.log('AT| ' + s);
        await wait();
        log(`opening took ${((performance.now() - t0) / 1000).toFixed(1)}s, error shown: ${!!document.querySelector('.err, .error')}`);
        log(String(app.play.state.history.at(-1)?.content || '(no reply)').slice(0, 900));
        const t1 = performance.now();
        document.getElementById('act-in').value = 'Ask Mabel the innkeeper about the big warrior';
        app.play.submit();
        await new Promise(r => setTimeout(r, 600)); await wait();
        log(`action took ${((performance.now() - t1) / 1000).toFixed(1)}s`);
        log(String(app.play.state.history.at(-1)?.content || '(no reply)').slice(0, 900));
        log('DONE');
      }
      if (test === 'action' || test === 'dice' || test === 'roll') {
        await wait();
        document.getElementById('act-in').value = test === 'action' ? 'Ask Mabel about the big warrior' : 'I challenge Torvald to an arm-wrestle fight!';
        app.play.submit();
      }
      if (test === 'roll') {   // let the game roll, accept, and narrate the result
        const until = async sel => { while (!document.querySelector(sel)) await new Promise(r => setTimeout(r, 100)); return document.querySelector(sel); };
        (await until('#d-auto')).click();
        await new Promise(r => setTimeout(r, 1200));
        (await until('#d-ok:not([disabled])')).click();
        await new Promise(r => setTimeout(r, 1500));
        document.querySelector('#d-ok')?.click();
      }
    }
  }
  // global keys on the title screen
  addEventListener('keydown', e => {
    if (app.play) return;
    if (e.key === 'Escape') closeTopModal();
  });
})();
