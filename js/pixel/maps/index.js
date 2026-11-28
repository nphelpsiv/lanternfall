// Lanternfall - which pixel map draws each location. Locations without their own map yet
// borrow a stand-in (and the game says so) until they're built.
import { TAVERN } from './tavern.js';
import { SQUARE } from './square.js';
import { CHAPEL } from './chapel.js';
import { SEWERS } from './sewers.js';
import { GLADE } from './glade.js';
import { OAK } from './oak.js';
import { COTTAGE } from './cottage.js';
import { FARM } from './farm.js';
import { STONES } from './stones.js';
import { CROSSROADS } from './crossroads.js';
import { DOCKS } from './docks.js';
import { LIGHTHOUSE } from './lighthouse.js';
import { GROTTO } from './grotto.js';
import { BAZAAR } from './bazaar.js';
import { DUNES } from './singing.js';
import { TOMB } from './tomb.js';
import { HOLD } from './hold.js';
import { PASS } from './pass.js';
import { CAVERNS } from './caverns.js';
import { COURTYARD } from './courtyard.js';
import { THRONE } from './throne.js';
import { DUNGEON } from './dungeon.js';
import { WASTES } from './wastes.js';
import { GATE } from './gate.js';
import { HEART } from './heart.js';
import { WILDS } from './wilds.js';

export const MAPS = {
  hh_tavern: TAVERN,
  hh_square: SQUARE,
  hh_chapel: CHAPEL,
  hh_sewers: SEWERS,
  wp_glade: GLADE,
  wp_oak: OAK,
  wp_cottage: COTTAGE,
  gm_farm: FARM,
  gm_stones: STONES,
  gm_crossroads: CROSSROADS,
  sm_docks: DOCKS,
  sm_lighthouse: LIGHTHOUSE,
  sm_grotto: GROTTO,
  ss_bazaar: BAZAAR,
  ss_dunes: DUNES,
  ss_tomb: TOMB,
  ff_hold: HOLD,
  ff_pass: PASS,
  ff_caverns: CAVERNS,
  bs_courtyard: COURTYARD,
  bs_throne: THRONE,
  bs_dungeon: DUNGEON,
  gr_wastes: WASTES,
  gr_gate: GATE,
  gr_heart: HEART,
  ...WILDS,          // the plain "on the road" stretch of every region
};

export function mapFor(locId) { return MAPS[locId] || null; }
export function hasMap(locId) { return !!MAPS[locId]; }
