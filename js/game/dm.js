// Lanternfall - the Claude Dungeon Master.
// Sends the story bible (cached) + recent conversation + a fresh snapshot of the game, and streams
// back a structured JSON reply. Each finished story beat is handed to the game the moment it
// arrives, so narration starts while Claude is still writing the rest.

import { buildSystemPrompt, buildTurnContext, DM_SCHEMA } from './prompt.js';
import { pushHistory } from './state.js';

const SDK_URL = 'https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.3.0/+esm';
export const MODELS = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 (best storyteller)' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (faster)' },
];

let SDK = null;
async function loadSDK() {
  if (!SDK) SDK = (await import(SDK_URL)).default;
  return SDK;
}

/**
 * Incrementally scans streamed JSON text and reports each complete element of the top-level
 * "beats" array as soon as its closing brace arrives.
 */
class BeatScanner {
  constructor(onBeat) {
    this.onBeat = onBeat; this.s = ''; this.i = 0; this.depth = 0;
    this.inStr = false; this.esc = false; this.strStart = 0; this.lastKey = '';
    this.inBeats = false; this.elStart = -1; this.count = 0;
  }
  push(d) {
    this.s += d;
    const s = this.s;
    for (; this.i < s.length; this.i++) {
      const c = s[this.i];
      if (this.inStr) {
        if (this.esc) this.esc = false;
        else if (c === '\\') this.esc = true;
        else if (c === '"') { this.inStr = false; if (this.depth === 1) this.lastKey = s.slice(this.strStart + 1, this.i); }
        continue;
      }
      if (c === '"') { this.inStr = true; this.strStart = this.i; }
      else if (c === '{' || c === '[') {
        this.depth++;
        if (c === '[' && this.depth === 2 && this.lastKey === 'beats') this.inBeats = true;
        if (c === '{' && this.inBeats && this.depth === 3) this.elStart = this.i;
      } else if (c === '}' || c === ']') {
        if (c === '}' && this.inBeats && this.depth === 3 && this.elStart >= 0) {
          try { this.onBeat(JSON.parse(s.slice(this.elStart, this.i + 1)), this.count++); } catch { /* malformed; final parse will catch it */ }
          this.elStart = -1;
        }
        this.depth--;
        if (c === ']' && this.inBeats && this.depth === 1) this.inBeats = false;
      }
    }
  }
}

export class ClaudeDM {
  constructor(config) {
    this.config = config;   // { apiKey, model, effort }
    this.system = buildSystemPrompt();
    this.client = null;
    this.busy = false;
  }
  async ensureClient() {
    const Anthropic = await loadSDK();
    if (!this.client || this.client._lfKey !== this.config.apiKey) {
      this.client = new Anthropic({ apiKey: this.config.apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 });
      this.client._lfKey = this.config.apiKey;
    }
    return this.client;
  }

  /**
   * One DM turn.
   *   kind: 'action' (a player typed something), 'roll' (dice result), 'system' (arrival, defeat, start...)
   *   onBeat(beat, index) is called for every finished beat while streaming.
   * Resolves with the full reply object.
   */
  async turn(state, stageInfo, kind, text, { onBeat = () => {}, signal } = {}) {
    const label = kind === 'roll' ? 'DICE RESULT' : kind === 'system' ? 'GAME' : `PLAYER ACTION (${state.heroes[state.current]?.name} [${state.heroes[state.current]?.id}])`;
    const short = `${label}: ${text}`;
    const userContent = `${buildTurnContext(state, stageInfo)}\n\n${short}`;
    if (this.config.dmBackend === 'subscription') return this.turnViaClaudeCode(state, short, userContent, onBeat, signal);
    if (!this.config.apiKey) throw Object.assign(new Error('No Claude API key set. Add one in Settings.'), { code: 'nokey' });
    const client = await this.ensureClient();

    const history = state.history.map(m => ({ role: m.role, content: m.content }));
    // cache the conversation prefix too (the system prompt is cached separately)
    if (history.length) {
      const last = history[history.length - 1];
      history[history.length - 1] = { role: last.role, content: [{ type: 'text', text: last.content, cache_control: { type: 'ephemeral' } }] };
    }

    let sent = 0;
    const scanner = new BeatScanner((beat, i) => { sent = i + 1; onBeat(beat, i); });
    const stream = client.messages.stream({
      model: this.config.model || 'claude-opus-5-5',
      max_tokens: 8000,
      system: [{ type: 'text', text: this.system, cache_control: { type: 'ephemeral' } }],
      messages: [...history, { role: 'user', content: userContent }],
      output_config: { effort: this.config.effort || 'low', format: { type: 'json_schema', schema: DM_SCHEMA } },
    }, { signal });
    stream.on('text', d => scanner.push(d));
    const msg = await stream.finalMessage();

    if (msg.stop_reason === 'refusal') {
      const reply = fallbackReply(state, 'The Dungeon Master pauses, shuffles their notes, and smiles. "Hmm, let\'s try that a different way. What else could you do?"');
      reply.beats.forEach((b, i) => onBeat(b, i));
      return reply;
    }
    const raw = msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
    let reply;
    try { reply = JSON.parse(raw); } catch (e) {
      if (msg.stop_reason === 'max_tokens') throw new Error('The Dungeon Master got carried away (reply too long). Try again.');
      throw new Error('The Dungeon Master mumbled something unreadable. Try again.');
    }
    reply.beats ||= [];
    for (let i = sent; i < reply.beats.length; i++) onBeat(reply.beats[i], i);
    pushHistory(state, short, raw);
    reply.usage = msg.usage;
    return reply;
  }

  /**
   * The same turn, but run by Claude Code on this laptop (signed in with the player's Claude plan).
   * The local server starts `claude -p` and streams its output back; the reply JSON arrives as
   * partial structured-output chunks, which the beat scanner reads exactly like the API stream.
   */
  async turnViaClaudeCode(state, short, userContent, onBeat, signal) {
    const earlier = state.history.map(m => `${m.role === 'user' ? 'PLAYERS / GAME' : 'YOU (your earlier reply)'}:\n${m.content}`).join('\n\n');
    const prompt = (earlier ? `THE STORY SO FAR (most recent exchanges, oldest first):\n\n${earlier}\n\n=====\n\nNOW:\n` : '') + userContent;
    let res;
    try {
      res = await fetch('/api/dm', {
        method: 'POST', signal,
        headers: { 'Content-Type': 'application/json', 'X-Lanternfall': '1' },
        body: JSON.stringify({ system: this.system, prompt, schema: JSON.stringify(DM_SCHEMA), model: this.config.model || 'claude-opus-5-5', effort: this.config.effort || 'low' }),
      });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      throw Object.assign(new Error('bridge'), { code: 'nobridge' });
    }
    if (res.status === 404) throw Object.assign(new Error('notinstalled'), { code: 'nocode' });
    if (!res.ok || !res.body) throw Object.assign(new Error('bridge'), { code: 'nobridge' });

    let sent = 0, result = null, bridgeError = '';
    const scanner = new BeatScanner((beat, i) => { sent = i + 1; onBeat(beat, i); });
    const reader = res.body.getReader(), dec = new TextDecoder();
    let buf = '';
    const handle = line => {
      if (!line.trim()) return;
      let o; try { o = JSON.parse(line); } catch { return; }
      const d = o.type === 'stream_event' ? o.event?.delta : null;
      if (d?.type === 'input_json_delta') scanner.push(d.partial_json || '');
      else if (o.type === 'result') result = o;
      else if (o.type === 'rate_limit_event') this.rateLimit = o;
      else if (o.type === 'bridge_error') bridgeError = o.message || '';
    };
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) { handle(buf.slice(0, nl)); buf = buf.slice(nl + 1); }
    }
    handle(buf);

    if (!result) throw Object.assign(new Error(bridgeError || 'Claude Code stopped before it finished.'), { code: 'codefail' });
    const reply = result.structured_output;
    if (result.is_error || !reply) {
      const why = String(result.result || result.errors?.join(' ') || bridgeError || '');
      if (/limit|quota|usage/i.test(why)) throw Object.assign(new Error(why), { code: 'planlimit' });
      if (/not logged in|log ?in|\/login|authenticat|credential/i.test(why)) throw Object.assign(new Error(why), { code: 'nologin' });
      if (!result.is_error) {                             // finished without a reply: treat like a refusal
        const fb = fallbackReply(state, 'The Dungeon Master pauses, shuffles their notes, and smiles. "Hmm, let\'s try that a different way. What else could you do?"');
        fb.beats.forEach((b, i) => onBeat(b, i));
        return fb;
      }
      throw Object.assign(new Error(why || 'Claude Code reported an error.'), { code: 'codefail' });
    }
    reply.beats ||= [];
    for (let i = sent; i < reply.beats.length; i++) onBeat(reply.beats[i], i);
    pushHistory(state, short, JSON.stringify(reply));
    reply.usage = result.usage;
    return reply;
  }
}

/** Ask the local server whether Claude Code is installed and signed in (for Settings). */
export async function claudeCodeStatus() {
  try {
    const r = await fetch('/api/dm/status', { headers: { 'X-Lanternfall': '1' } });
    if (!r.ok) return { ok: false, why: 'server' };
    const s = await r.json();
    if (!s.installed) return { ok: false, why: 'notinstalled' };
    if (!s.auth?.loggedIn) return { ok: false, why: 'nologin' };
    return { ok: true, method: s.auth.authMethod, sub: s.auth.authMethod === 'claude.ai' };
  } catch { return { ok: false, why: 'server' }; }
}

/** A minimal reply object in the DM's format (used for errors / refusals / offline). */
export function fallbackReply(state, text, speaker = 'narrator') {
  return {
    beats: [{ speaker, voice: 'narrator', text, events: [] }],
    roll: { needed: false, player: '', stat: '', target: 0, reason: '', power: '' },
    next_player: state.heroes[state.current]?.id || 'h1',
    suggestions: state.suggestions || [],
    objective: state.objective || '',
    journal: '',
    mode: state.mode || 'explore',
    mood: state.mood || 'calm',
  };
}

/** Friendly explanation for API errors. */
export function explainError(e) {
  const status = e?.status;
  if (e?.code === 'nokey') return e.message;
  if (e?.code === 'nobridge') return 'To use your Claude subscription, start the game with "Play Lanternfall.bat" (it runs the small helper that talks to Claude Code).';
  if (e?.code === 'nocode') return 'Claude Code isn\'t installed on this laptop, so the game can\'t use your Claude subscription. Install Claude Code, or switch to an API key in Settings.';
  if (e?.code === 'nologin') return 'Claude Code isn\'t signed in. Open a terminal, run "claude", and sign in with your Claude account, then try again.';
  if (e?.code === 'planlimit') return 'You\'ve reached your Claude plan\'s usage limit for now. Take a break and try again when it resets (Claude shows the reset time), or switch to an API key in Settings. ' + (e.message ? `(${e.message.slice(0, 160)})` : '');
  if (e?.code === 'codefail') return 'Claude Code had a problem: ' + (e.message || 'unknown error').slice(0, 240);
  if (status === 401) return 'Claude rejected the API key. Check it in Settings.';
  if (status === 403) return 'This API key is not allowed to use that model. Try another model in Settings.';
  if (status === 429) return 'Claude is getting too many requests right now. Wait a moment and try again.';
  if (status === 529 || status === 503) return 'Claude is very busy right now. Wait a moment and try again.';
  if (status === 400) return `Claude didn't like that request: ${e?.error?.error?.message || e.message}`;
  if (e?.name === 'AbortError') return 'Cancelled.';
  if (/fetch|network|Failed to load|import/i.test(e?.message || '')) return 'Could not reach Claude. Is the internet connected?';
  return e?.message || String(e);
}
