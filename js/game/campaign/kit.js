// Lanternfall storybook campaign - tiny helpers shared by the engine and the story files.
// Every helper makes one stage-direction event in the same shape Claude's Dungeon Master uses.

export const R0 = { needed: false, player: '', stat: '', target: 0, reason: '', power: '' };
export const ev = (type, o = {}) => ({ type, who: '', at: '', kind: '', amount: 0, text: '', ...o });

export const E = {
  move: (who, at, run = false) => ev('move', { who, at, kind: run ? 'run' : '' }),
  spawn: (who, kind, name, at, hp = 0) => ev('spawn', { who, kind, text: name, at, amount: hp }),
  despawn: (who, fx = '') => ev('despawn', { who, kind: fx }),
  face: (who, at) => ev('face', { who, at }),
  anim: (who, kind, at = '') => ev('anim', { who, kind, at }),
  fx: (kind, at, from = '') => ev('effect', { kind, at, who: from }),
  emote: (who, kind) => ev('emote', { who, kind }),
  energy: (who, n) => ev('energy', { who, amount: n }),
  power: (who, text) => ev('learn_power', { who, text }),
  status: (who, text) => ev('status_add', { who, text }),
  unstatus: (who, text) => ev('status_remove', { who, text }),
  rename: (who, text) => ev('npc_update', { who, text }),
  time: kind => ev('time', { kind }),
  weather: kind => ev('weather', { kind }),
  discover: at => ev('discover', { at }),
  shake: (n = 3) => ev('shake', { amount: n }),
  flash: (c = '#ffffff') => ev('flash', { kind: c }),
  sound: kind => ev('sound', { kind }),
  fanfare: () => ev('fanfare', { kind: 'full' }),
  xp: (n, who = 'party') => ev('xp', { who, amount: n }),
};

/** Pick one at random. */
export const any = list => list[(Math.random() * list.length) | 0];
