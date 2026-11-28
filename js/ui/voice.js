// Lanternfall - read-aloud narration (browser text-to-speech) and microphone dictation.
// The narrator gets one steady voice; every other character gets their own voice picked from
// whatever English voices the computer has, tweaked by the DM's chosen style (gruff, squeaky...).

const STYLE = {
  narrator: { pitch: 1.0, rate: 0.98 }, gruff: { pitch: 0.7, rate: 0.95, g: 'm' }, booming: { pitch: 0.55, rate: 0.9, g: 'm' },
  squeaky: { pitch: 1.7, rate: 1.12 }, old: { pitch: 0.8, rate: 0.85 }, young: { pitch: 1.4, rate: 1.08 },
  whisper: { pitch: 1.05, rate: 0.9, vol: 0.75 }, cheerful: { pitch: 1.25, rate: 1.06 }, sly: { pitch: 1.05, rate: 0.96 },
  regal: { pitch: 0.95, rate: 0.9 }, spooky: { pitch: 0.45, rate: 0.8 }, 'sing-song': { pitch: 1.45, rate: 1.0 },
};
// Voice names by gender (Edge "Natural" voices first, then the classic Windows desktop ones).
const FEMALE = /aria|jenny|sonia|libby|\bana\b|michelle|emma|\bava\b|natasha|clara|hazel|zira|susan|heather|linda|catherine|elizabeth|sara|nancy|jane|maisie|molly|emily|leah|luna|rosa|neerja|imani|ezinne|asilia|\byan\b|abbi|bella|hollie|olivia|\bada\b|amber|ashley|cora|monica|female/i;
const MALE = /\bguy\b|ryan|christopher|eric|thomas|roger|steffan|davis|tony|brian|andrew|william|liam|mark|david|george|james|richard|connor|luke|mitchell|prabhat|abeo|elimu|wayne|\bsam\b|alfie|elliot|ethan|noah|oliver|brandon|jacob|\bkai\b|steve|\bmale/i;
const isF = v => FEMALE.test(v.name), isM = v => !isF(v) && MALE.test(v.name);

function hash(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

export class Voice {
  constructor() {
    this.enabled = true; this.rate = 1; this.narratorName = '';
    this.list = [];
    this.ok = 'speechSynthesis' in window;
    if (this.ok) {
      const load = () => { this.list = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); };
      load(); speechSynthesis.addEventListener?.('voiceschanged', load);
    }
  }
  voices() { return this.list; }
  narrator() {
    const L = this.list;
    return L.find(v => v.name === this.narratorName)
      || L.find(v => /Natural/i.test(v.name) && /Ryan|Thomas|Guy|Christopher|Andrew|Davis/i.test(v.name))
      || L.find(v => /Natural/i.test(v.name)) || L.find(v => /en-GB/i.test(v.lang)) || L[0] || null;
  }
  /** Which gender a voice sounds like: 'm', 'f' or '' (can't tell from its name). */
  genderOf(v) { return !v ? '' : isF(v) ? 'f' : isM(v) ? 'm' : ''; }
  /**
   * A stable voice for a character. An explicit gender ('m' / 'f') always wins; otherwise guess from the
   * name/kind hint, then from the speaking style (gruff and booming lean male). 'n' (they) can use any voice.
   */
  voiceFor(speaker, style, hint = '', gender = '') {
    const narr = this.narrator();
    let pool = this.list.filter(v => v !== narr);
    if (!pool.length) pool = this.list;
    const want = gender === 'm' || gender === 'f' ? gender : gender === 'n' ? null
      : (FEMALE.test(hint) ? 'f' : MALE.test(hint) ? 'm' : STYLE[style]?.g || null);
    if (want) {
      const match = v => (want === 'f' ? isF(v) : isM(v));
      let g = pool.filter(match);
      if (!g.length) g = this.list.filter(match);   // even the narrator's voice beats the wrong gender
      if (g.length) pool = g;
    }
    const nat = pool.filter(v => /Natural/i.test(v.name));
    if (nat.length >= 2) pool = nat;
    return pool.length ? pool[hash(speaker) % pool.length] : narr;
  }
  /** Speak one line. Resolves when finished (or immediately if voice is off). gender: 'm' | 'f' | 'n' | ''. */
  speak(text, { speaker = 'narrator', style = 'narrator', hint = '', gender = '' } = {}) {
    if (!this.enabled || !this.ok || !text) return Promise.resolve();
    const clean = String(text).replace(/[*_#~`]/g, '').replace(/\s+/g, ' ').trim();
    if (!clean) return Promise.resolve();
    const u = new SpeechSynthesisUtterance(clean);
    const st = STYLE[style] || STYLE.narrator;
    const narrating = speaker === 'narrator' || (style === 'narrator' && !gender);
    u.voice = narrating ? this.narrator() : this.voiceFor(speaker, style, hint, gender);
    let pitch = speaker === 'narrator' ? 1 : st.pitch;
    // keep the style from fighting the voice: a gruff woman still sounds like a woman, a squeaky man like a man
    const vg = this.genderOf(u.voice);
    if (gender === 'f' && vg === 'f') pitch = Math.max(pitch, 0.85);
    if (gender === 'm' && vg === 'm') pitch = Math.min(pitch, 1.3);
    u.pitch = pitch;
    u.rate = Math.max(0.5, Math.min(2, st.rate * this.rate));
    u.volume = st.vol ?? 1;
    return new Promise(resolve => {
      let done = false;
      const fin = () => { if (!done) { done = true; clearTimeout(guard); this.onSpeak?.(false); resolve(); } };
      // safety net: some voices never fire 'end'
      const guard = setTimeout(fin, 2500 + clean.length * 110 / u.rate);
      u.onend = fin; u.onerror = fin;
      this.onSpeak?.(true);
      speechSynthesis.speak(u);
    });
  }
  stop() { if (this.ok) speechSynthesis.cancel(); this.onSpeak?.(false); }
}

/** Microphone dictation (Edge/Chrome). Returns null if not supported. */
export function makeDictation(onText, onState) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const rec = new SR();
  rec.lang = 'en-US'; rec.interimResults = true; rec.continuous = false;
  let active = false;
  rec.onresult = e => {
    let txt = '';
    for (let i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript;
    onText(txt, e.results[e.results.length - 1].isFinal);
  };
  rec.onstart = () => { active = true; onState(true); };
  rec.onend = () => { active = false; onState(false); };
  rec.onerror = () => { active = false; onState(false); };
  return {
    toggle() { if (active) rec.stop(); else { try { rec.start(); } catch { /* already started */ } } },
    stop() { if (active) rec.stop(); },
  };
}
