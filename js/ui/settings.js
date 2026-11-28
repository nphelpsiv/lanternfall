// Lanternfall - settings screen: Claude API key, model, speed, narration voice, sound volumes, music room.
import { modal, h, esc, toast } from './dom.js';
import { MODELS, claudeCodeStatus } from '../game/dm.js';
import { saveConfig } from './storage.js';
import { REGIONS } from '../data/world.js';

export function openSettings(app, onDone) {
  const c = app.config;
  const voices = app.voice.voices();
  const el = h(`<div style="width:1300px">
    <h2>Settings</h2>
    <div class="field">
      <label>How should the game reach Claude, your Dungeon Master?</label>
      <select id="s-backend">
        <option value="subscription" ${c.dmBackend !== 'api' ? 'selected' : ''}>My Claude subscription (Pro / Max), through Claude Code on this laptop</option>
        <option value="api" ${c.dmBackend === 'api' ? 'selected' : ''}>A Claude API key (pay as you go)</option>
      </select>
    </div>
    <div class="field" id="s-subbox">
      <div class="hint" id="s-status">Checking Claude Code...</div>
      <div class="hint">Each turn uses your plan's normal usage limits (the same ones as chatting with Claude). Long sessions can hit the limit; if that happens the game tells you, and you can carry on once it resets.</div>
    </div>
    <div class="field" id="s-keybox">
      <label>Claude API key (this is what lets Claude be your Dungeon Master)</label>
      <div class="row"><input type="password" id="s-key" placeholder="sk-ant-..." value="${esc(c.apiKey)}" autocomplete="off" spellcheck="false">
      <button class="btn small ghost" id="s-show">Show</button></div>
      <div class="warn">⚠ Keep this key secret. It's saved only on this laptop (in the game's <b>saves</b> folder). Never share it, post it, or leave it showing on the TV - anyone who has it can use your Claude account and run up charges.</div>
      <div class="hint">Get a key at console.anthropic.com → API Keys. Leave this empty to play the Storybook campaign instead.</div>
    </div>
    <div class="row" style="gap:30px">
      <div class="field" style="flex:1"><label>Dungeon Master</label>
        <select id="s-model">${MODELS.map(m => `<option value="${m.id}" ${m.id === c.model ? 'selected' : ''}>${m.label}</option>`).join('')}</select></div>
      <div class="field" style="flex:1"><label>Thinking time</label>
        <select id="s-effort">
          <option value="low" ${c.effort === 'low' ? 'selected' : ''}>Quick replies (recommended)</option>
          <option value="medium" ${c.effort === 'medium' ? 'selected' : ''}>Thoughtful (slower, richer)</option>
        </select></div>
    </div>
    <div class="row" style="gap:30px">
      <div class="field" style="flex:1"><label>Read the story aloud</label>
        <select id="s-voiceon"><option value="1" ${c.voiceOn ? 'selected' : ''}>On</option><option value="0" ${!c.voiceOn ? 'selected' : ''}>Off</option></select></div>
      <div class="field" style="flex:2"><label>Narrator voice</label>
        <select id="s-narr"><option value="">Automatic</option>${voices.map(v => `<option value="${esc(v.name)}" ${v.name === c.narrator ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div>
    </div>
    <div class="row" style="gap:40px">
      <div class="field"><label>Voice speed: <span id="s-rate-v">${c.voiceRate.toFixed(2)}</span></label><input type="range" id="s-rate" min="0.7" max="1.4" step="0.05" value="${c.voiceRate}"></div>
      <div class="field"><label>Text speed: <span id="s-text-v">${c.textSpeed.toFixed(2)}</span></label><input type="range" id="s-text" min="0.5" max="3" step="0.25" value="${c.textSpeed}"></div>
      <button class="btn small" id="s-test">🔊 Test voice</button>
    </div>
    <div class="hint">"Natural" voices sound best; they use Microsoft's online speech service, so the story text is sent there to be spoken.</div>
    <div class="row" style="gap:44px; align-items:flex-end; margin-top:-6px">
      ${[['music', 'Music', c.musicVolume ?? 0.7], ['amb', 'Ambience', c.ambVolume ?? 0.7], ['sfx', 'Sound effects', c.sfxVolume ?? 0.8]].map(([k, l, v]) =>
        `<div class="field"><label>${l}: <span id="s-${k}-v">${Math.round(v * 100)}%</span></label><input type="range" id="s-${k}" min="0" max="1" step="0.05" value="${v}" style="width:300px"></div>`).join('')}
      <button class="btn small" id="s-room">🎵 Music Room</button>
    </div>
    <div class="row" style="justify-content:flex-end; margin-top:6px"><button class="btn gold" id="s-save">Save settings</button></div>
  </div>`);
  const m = modal(el);
  const q = s => el.querySelector(s);
  q('#s-show').onclick = () => { const i = q('#s-key'); i.type = i.type === 'password' ? 'text' : 'password'; q('#s-show').textContent = i.type === 'password' ? 'Show' : 'Hide'; };
  const showBackend = () => {
    const sub = q('#s-backend').value === 'subscription';
    q('#s-subbox').hidden = !sub; q('#s-keybox').hidden = sub;
  };
  q('#s-backend').onchange = showBackend; showBackend();
  claudeCodeStatus().then(s => {
    const el = q('#s-status');
    if (s.ok && s.sub) { el.innerHTML = '✅ Claude Code is installed and signed in with your Claude account. You\'re all set.'; return; }
    el.classList.add('warn');
    el.innerHTML = s.ok ? '⚠ Claude Code is signed in with an API key rather than your Claude subscription, so turns will be billed to that key. To use your plan, run <b>claude</b> in a terminal and log in with your Claude account.'
      : s.why === 'notinstalled' ? '⚠ Claude Code isn\'t installed on this laptop. Install it from claude.com/code, sign in with your Claude account, then reopen Settings.'
      : s.why === 'nologin' ? '⚠ Claude Code is installed but not signed in. Open a terminal, run <b>claude</b>, and log in with your Claude account.'
      : '⚠ Start the game with <b>Play Lanternfall.bat</b> to use your subscription (it runs the small helper that talks to Claude Code).';
  });
  q('#s-rate').oninput = e => { q('#s-rate-v').textContent = (+e.target.value).toFixed(2); };
  q('#s-text').oninput = e => { q('#s-text-v').textContent = (+e.target.value).toFixed(2); };
  q('#s-test').onclick = () => {
    app.voice.stop(); app.voice.enabled = true; app.voice.narratorName = q('#s-narr').value; app.voice.rate = +q('#s-rate').value;
    app.voice.speak('Welcome, brave heroes, to the realm of Aldermere. Your adventure begins tonight.');
  };
  const vols = () => ({ music: +q('#s-music').value, amb: +q('#s-amb').value, sfx: +q('#s-sfx').value });
  for (const k of ['music', 'amb', 'sfx']) q(`#s-${k}`).oninput = e => {
    q(`#s-${k}-v`).textContent = Math.round(e.target.value * 100) + '%';
    app.audio.setVolumes(vols());                                         // hear it change right away
    if (k === 'sfx') app.audio.sfx('item', { gap: 120 });
  };
  q('#s-room').onclick = () => openMusicRoom(app);
  q('#s-save').onclick = async () => {
    const v = vols();
    Object.assign(c, {
      dmBackend: q('#s-backend').value, apiKey: q('#s-key').value.trim(), model: q('#s-model').value, effort: q('#s-effort').value,
      voiceOn: q('#s-voiceon').value === '1', narrator: q('#s-narr').value, voiceRate: +q('#s-rate').value, textSpeed: +q('#s-text').value,
      musicVolume: v.music, ambVolume: v.amb, sfxVolume: v.sfx,
    });
    try { await saveConfig(c); toast('Settings saved'); } catch (e) { toast('Could not save settings: ' + e.message); }
    app.applyConfig();
    m.close();
    onDone?.();
  };
  return m;
}

/** A jukebox: audition every piece of music and every sound effect. */
export function openMusicRoom(app) {
  const songs = [['title', 'Main Theme'], ['fanfare', 'Fanfare'], ['fanfare_short', 'Double Sixes'], ['battle', 'Battle']];
  const regions = REGIONS.map(r => `<div class="mr-region"><h3>${esc(r.name)}</h3>${r.locations.map(l => `<button class="btn small" data-song="${l.id}">${esc(l.name)}</button>`).join('')}</div>`).join('');
  const fx = ['fire', 'ice', 'lightning', 'heal', 'holy', 'shadow', 'slash', 'arrow', 'explosion', 'shield', 'teleport', 'brew', 'poison', 'fizzle', 'sparkle', 'levelup', 'coins', 'item', 'shard',
    'hit', 'faint', 'revive', 'dice_roll', 'sting_success', 'sting_partial', 'sting_failure', 'sting_critfail', 'door', 'knock', 'roar', 'howl', 'gong', 'horn', 'thunder'];
  const el = h(`<div style="width:1500px">
    <h2>🎵 Music Room</h2>
    <div class="row" style="gap:12px; flex-wrap:wrap">${songs.map(([k, l]) => `<button class="btn small gold" data-song="${k}">${l}</button>`).join('')}
      <button class="btn small ghost" data-stop="1">■ Stop</button></div>
    <div class="mr-grid">${regions}</div>
    <h3 style="margin-top:20px">Sound effects</h3>
    <div class="row" style="gap:8px; flex-wrap:wrap">${fx.map(k => `<button class="btn small ghost" data-fx="${k}">${k.replace(/_/g, ' ')}</button>`).join('')}</div>
    <div class="hint" id="mr-now">Pick a track. Each location's music loops forever without a gap.</div>
  </div>`);
  const restore = () => {
    const p = app.play;
    app.audio.musicKey = null;
    if (p) app.audio.location(p.state.location, { time: p.state.time, weather: p.state.weather });
    else app.audio.title();
  };
  const m = modal(el, { onClose: restore });
  el.onclick = e => {
    const s = e.target.closest('[data-song]'), f = e.target.closest('[data-fx]'), st = e.target.closest('[data-stop]');
    if (s) { app.audio.preview(s.dataset.song); el.querySelector('#mr-now').textContent = 'Playing: ' + s.textContent; }
    if (f) app.audio.sfx(f.dataset.fx, { gap: 0 });
    if (st) { app.audio.music?.stop(0.8); app.audio.music = null; app.audio.musicKey = null; el.querySelector('#mr-now').textContent = 'Stopped.'; }
  };
  return m;
}
