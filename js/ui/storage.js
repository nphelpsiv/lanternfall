// Lanternfall - settings + save games. Uses the local server (saves\ folder next to the game)
// and falls back to the browser's own storage if the page was opened without the server.

const LS_CFG = 'lanternfall.config', LS_SAVE = 'lanternfall.save.';
let serverOK = null;

async function api(path, opts = {}) {
  const r = await fetch(path, { cache: 'no-store', ...opts });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}
async function hasServer() {
  if (serverOK !== null) return serverOK;
  if (location.protocol === 'file:') return (serverOK = false);
  try { await api('/api/saves'); serverOK = true; } catch { serverOK = false; }
  return serverOK;
}

export const DEFAULT_CONFIG = {
  apiKey: '', model: 'claude-opus-5-5', effort: 'low',
  voiceOn: true, narrator: '', voiceRate: 1.0, textSpeed: 1.0, autoAdvance: true,
  musicVolume: 0.7, ambVolume: 0.7, sfxVolume: 0.8,
  dmBackend: 'subscription',   // 'subscription' = Claude Code on this laptop (your Claude plan) | 'api' = API key
};

export async function loadConfig() {
  let cfg = {};
  try { cfg = (await hasServer()) ? await api('/api/config') : JSON.parse(localStorage.getItem(LS_CFG) || '{}'); } catch { cfg = {}; }
  return { ...DEFAULT_CONFIG, ...cfg };
}
export async function saveConfig(cfg) {
  const text = JSON.stringify(cfg);
  if (await hasServer()) await api('/api/config', { method: 'PUT', body: text, headers: { 'Content-Type': 'application/json' } });
  else localStorage.setItem(LS_CFG, text);
}

export async function listSaves() {
  if (await hasServer()) return api('/api/saves');
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k.startsWith(LS_SAVE)) continue;
    try { const s = JSON.parse(localStorage.getItem(k)); out.push({ name: k.slice(LS_SAVE.length), time: s.savedAt || 0 }); } catch { /* skip */ }
  }
  return out.sort((a, b) => b.time - a.time);
}
export const cleanName = n => String(n).replace(/[^A-Za-z0-9 _-]/g, '').trim().slice(0, 60) || 'Adventure';
export async function writeSave(name, text) {
  name = cleanName(name);
  if (await hasServer()) await api(`/api/saves/${encodeURIComponent(name)}`, { method: 'PUT', body: text, headers: { 'Content-Type': 'application/json' } });
  else localStorage.setItem(LS_SAVE + name, text);
  return name;
}
export async function readSave(name) {
  if (await hasServer()) { const r = await fetch(`/api/saves/${encodeURIComponent(name)}`, { cache: 'no-store' }); if (!r.ok) throw new Error('Save not found'); return r.text(); }
  const t = localStorage.getItem(LS_SAVE + name);
  if (!t) throw new Error('Save not found');
  return t;
}
export async function deleteSave(name) {
  if (await hasServer()) await api(`/api/saves/${encodeURIComponent(name)}`, { method: 'DELETE' });
  else localStorage.removeItem(LS_SAVE + name);
}
