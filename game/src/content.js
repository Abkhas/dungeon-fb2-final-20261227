// The 36 foe kinds (3 per depth) and the 24 relics (2 per depth). All names, numbers and
// silhouettes are written here; nothing is loaded from disk or the network.

const F = (name, shape, tint, hp, cycle) => ({ name, shape, tint, hp, cycle });

/** Intent steps: kind 'hit' takes HP, 'drain' takes light, 'guard' halves your next strike, 'howl' raises its damage. */
const cycleHit = (n) => [{ kind: 'hit', n, text: `RAKES · −${n} HP` }];
const cycleDrain = (n) => [{ kind: 'drain', n, text: `DRINKS LIGHT · −${n}` }];
const cycleMix = (h, d) => [
  { kind: 'hit', n: h, text: `LUNGES · −${h} HP` },
  { kind: 'drain', n: d, text: `SIPS · −${d} LIGHT` },
];
const cycleGuard = (h) => [{ kind: 'hit', n: h, text: `BITES · −${h} HP` }, { kind: 'guard', n: 0, text: 'GUARDS · HALVES' }];

const FOES = [
  // depth 1
  F('ASH MITE', 'blob', '#9a8570', 4, cycleHit(1)),
  F('WET RAT', 'quad', '#7b6f63', 3, cycleDrain(1)),
  F('GATE TOAD', 'blob', '#6f7d52', 5, cycleGuard(2)),
  // depth 2
  F('CHALK BEETLE', 'insect', '#b6ab98', 4, cycleGuard(2)),
  F('DRIP CRAB', 'crab', '#6b8296', 5, cycleHit(2)),
  F('WICK THIEF', 'hood', '#8a6a4a', 4, cycleDrain(2)),
  // depth 3
  F('COIL EEL', 'serp', '#4f8f8a', 5, cycleMix(2, 2)),
  F('SALT HOUND', 'quad', '#a09a8c', 5, cycleHit(2)),
  F('LANTERN MOTH', 'wing', '#d9b06a', 4, cycleDrain(3)),
  // depth 4
  F('BOG KNIGHT', 'tall', '#5d6b4a', 7, cycleHit(3)),
  F('ROOT SNARE', 'blob', '#6a5a3a', 6, cycleGuard(3)),
  F('BLIND GULL', 'wing', '#8d9099', 5, cycleMix(2, 2)),
  // depth 5
  F('RUST SQUIRE', 'tall', '#8a5230', 7, cycleHit(3)),
  F('GLASS WASP', 'wing', '#7fa8b8', 5, cycleDrain(3)),
  F('GLOOM NEWT', 'quad', '#4a6a5a', 5, cycleGuard(3)),
  // depth 6
  F('CHAIN HOUND', 'quad', '#7a4a3a', 7, cycleMix(3, 2)),
  F('WAX SENTRY', 'tall', '#c9a878', 6, cycleDrain(2)),
  F('HOLLOW MONK', 'hood', '#7d7468', 8, cycleGuard(3)),
  // depth 7
  F('EMBER TICK', 'insect', '#c06a3a', 6, cycleDrain(3)),
  F('PALE DIGGER', 'quad', '#a89c8a', 7, cycleHit(3)),
  F('VAULT LEECH', 'serp', '#8a4a5a', 6, cycleMix(2, 3)),
  // depth 8
  F('IRON WIDOW', 'insect', '#5a5a6a', 8, cycleHit(4)),
  F('CRACK SPIDER', 'insect', '#6a5a4a', 7, cycleDrain(3)),
  F('SUMP PIPER', 'hood', '#6a7a8a', 7, cycleGuard(4)),
  // depth 9
  F('BONE CHOIR', 'hood', '#cfc3ad', 9, cycleMix(3, 3)),
  F('SLAG OGRE', 'tall', '#a04a2a', 10, cycleHit(4)),
  F('DROWNED CLERK', 'hood', '#4a6a7a', 8, cycleDrain(4)),
  // depth 10
  F('GEAR STALKER', 'tall', '#7a7a86', 9, cycleHit(4)),
  F('BLACK ADDER', 'serp', '#3a3a48', 8, cycleMix(3, 3)),
  F('TALLOW PRIEST', 'hood', '#d0b070', 9, cycleDrain(4)),
  // depth 11
  F('RUST COLOSSUS', 'tall', '#8a4a2a', 12, cycleHit(5)),
  F('VEIN MOTH', 'wing', '#a08ac0', 9, cycleDrain(4)),
  F('QUIET MASON', 'tall', '#8a8a92', 10, cycleGuard(5)),
  // depth 12
  F('GILDED HUSK', 'tall', '#d8b04a', 11, cycleHit(5)),
  F('VOID BEGGAR', 'hood', '#4a4a5a', 10, cycleDrain(5)),
  F("WARDEN'S HAND", 'tall', '#b06a3a', 12, cycleMix(4, 4)),
];

const FOE_BY_DEPTH = (depth) => {
  const start = (depth - 1) * FOES_PER_DEPTH;
  return FOES.slice(start, start + FOES_PER_DEPTH);
};

/**
 * Relics bend a price rather than hand out light: every effect below is read by the economy in
 * state.js, so the price printed on a door is the price you pay.
 */
const RELIC_EFFECTS = {
  ironFree: { text: 'iron doors cost 0', icon: 'key' },
  floodMinus: { text: 'flooded doors cost 1 less', icon: 'drop' },
  wallGrace: { text: 'cracked walls cost 1 HP less', icon: 'brick' },
  tinder: { text: 'take 6 light now', icon: 'flame' },
  oil: { text: '+8 light at each depth', icon: 'jug' },
  radius: { text: 'lantern reaches 8% wider', icon: 'lens' },
  drainSlow: { text: 'the dark drains half as fast', icon: 'sand' },
  flareCheap: { text: 'flare costs 0 light', icon: 'star' },
  flarePower: { text: 'flare deals 3 more', icon: 'burst' },
  strikePower: { text: 'strike deals 2 more', icon: 'blade' },
  luck: { text: 'relic chance +25%', icon: 'clover' },
  mend: { text: '+1 HP every 3 doors', icon: 'heart' },
};

const R = (name, depth, effect) => ({ name, depth, effect, ...RELIC_EFFECTS[effect] });

const RELICS = [
  R('WICK OF THRIFT', 1, 'ironFree'),
  R('SALT CRUMB', 1, 'tinder'),
  R('TALLOW SPOOL', 2, 'radius'),
  R('FLOOD VALVE', 2, 'floodMinus'),
  R('ASH GLOVE', 3, 'wallGrace'),
  R('TIN LENS', 3, 'radius'),
  R('CLOCK SAND', 4, 'drainSlow'),
  R('LAMP SHARD', 4, 'flareCheap'),
  R('BURNT STAR', 5, 'flarePower'),
  R('GREASE POT', 5, 'oil'),
  R('BRICK TALLY', 6, 'wallGrace'),
  R('CLOVER NAIL', 6, 'luck'),
  R('WHET STONE', 7, 'strikePower'),
  R('DRAIN CORK', 7, 'drainSlow'),
  R('SPLIT WICK', 8, 'flarePower'),
  R('OIL JUG', 8, 'oil'),
  R('BONE KEY', 9, 'ironFree'),
  R('HEART SEED', 9, 'mend'),
  R('GLASS CLAW', 10, 'strikePower'),
  R('FLARE RING', 10, 'flareCheap'),
  R('WIDE SHADE', 11, 'radius'),
  R('SILENT BELL', 11, 'luck'),
  R('KEEP EMBER', 12, 'tinder'),
  R('WARDEN TOOTH', 12, 'mend'),
];

const RELIC_BY_DEPTH = (depth) => RELICS.filter((r) => r.depth === depth);

const RELIC_COUNT = RELICS.length;
const FOE_COUNT = FOES.length;
const auditContent = () => {
  const bad = [];
  if (FOES.length !== DEPTHS * FOES_PER_DEPTH) bad.push(`foes ${FOES.length}`);
  if (RELICS.length !== DEPTHS * RELICS_PER_DEPTH) bad.push(`relics ${RELICS.length}`);
  return bad;
};
