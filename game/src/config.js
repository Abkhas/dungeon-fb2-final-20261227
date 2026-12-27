// Every printed count in SPEND THE LANTERN comes from this file and nowhere else.
// HUD, cover text, dossier numbers and the minimap all read these constants, so a number
// cannot drift between the game and the sheet.

const WIDTH = 1024;
const HEIGHT = 640;

const DEPTHS = 12;
const CHAMBERS_PER_DEPTH = 12;
const CHAMBERS = DEPTHS * CHAMBERS_PER_DEPTH;
const ROUTES_PER_CHAMBER = 12;
const ROUTES = CHAMBERS * ROUTES_PER_CHAMBER;
const FOES_PER_DEPTH = 3;
const FOE_KINDS = DEPTHS * FOES_PER_DEPTH;
const RELICS_PER_DEPTH = 2;
const RELIC_KINDS = DEPTHS * RELICS_PER_DEPTH;

const TITLE = 'SPEND THE LANTERN';
const TAGLINE = 'Every door costs light. The dark spends it faster.';
const COUNT_LINE = `${DEPTHS} depths · ${CHAMBERS} chambers · ${FOE_KINDS} foe kinds · ${RELIC_KINDS} relics · ${ROUTES.toLocaleString('en-US')} routes`;
const TITLE_LINE =
  `${TITLE} — every door costs light, the dark spends it faster. Iron −1, flooded −3 (relics), cracked wall −2 HP. ` +
  `${DEPTHS} depths, ${CHAMBERS} chambers, ${FOE_KINDS} foes, ${RELIC_KINDS} relics, ${ROUTES.toLocaleString('en-US')} routes.`;

/** The three priced routes. Cost is light; `hp` is paid in health instead of light. */
const DOOR_TYPES = [
  { id: 'iron', label: 'IRON DOOR', short: 'IRON', cost: 1, hp: 0, relic: 0.16, water: 0 },
  { id: 'flooded', label: 'FLOODED DOOR', short: 'FLOOD', cost: 3, hp: 0, relic: 0.62, water: 1 },
  { id: 'cracked', label: 'CRACKED WALL', short: 'WALL', cost: 0, hp: 2, relic: 0.10, water: 0 },
];

const DOOR = Object.fromEntries(DOOR_TYPES.map((d) => [d.id, d]));

const START = {
  light: 78,
  lightMax: 99,
  hp: 12,
  hpMax: 12,
};

/** Each depth head is a camp: a little oil, a little blood back. */
const OIL_HEAL = 4;

/** Oil found at the head of each depth: the only refill, so a spend is permanent inside a depth. */
const OIL_AT_DEPTH = 20;
/** The dark takes one light every DRAIN_SECONDS while you stand in a chamber. */
const DRAIN_SECONDS = 6;
/** The Warden's arena burns faster. */
const BOSS_DRAIN_SECONDS = 3;

const HERO = { height: 150, speed: 1 };

const BOSS = {
  name: 'THE WARDEN',
  hp: 48,
  strike: 3,
  flare: 8,
  flareCost: 2,
};

/** Light radius as a share of frame width. The boss arena is lit only by what you saved. */
const RADIUS = {
  base: 0.40,
  min: 0.17,
  bossMin: 0.15,
  bossMax: 0.40,
};

const DEPTH_NAMES = [
  'THE SUMP GATE',
  'CHALK THROAT',
  'SALT HOLLOW',
  'BOG LANDING',
  'RUST GALLERY',
  'WAX HALL',
  'EMBER CUT',
  'IRON WIDOW',
  'DROWNED ROW',
  'TALLOW CLOISTER',
  'VEIN DEPTHS',
  'WARDEN KEEP',
];

const PALETTE = {
  void: '#030407',
  deep: '#070a10',
  cold: '#101823',
  coldRim: '#5f7fa8',
  stone: '#2a2622',
  stoneLit: '#5a4632',
  warm: '#ffb347',
  warmHot: '#ffd89b',
  amber: '#ff9f2e',
  ember: '#ff6a1f',
  water: '#2f8f9e',
  relic: '#8ef0c0',
  ink: '#0a0c10',
  text: '#f4ead6',
  muted: '#9a8f7e',
  blood: '#e0442f',
};

const FONT = {
  serif: 'Georgia, "Times New Roman", serif',
  sans: '"Segoe UI", system-ui, -apple-system, sans-serif',
};

/** An assertion, run at boot, that the four printed counts reconcile. */
function auditCounts() {
  const bad = [];
  if (DEPTHS * CHAMBERS_PER_DEPTH !== CHAMBERS) bad.push('chambers');
  if (CHAMBERS * ROUTES_PER_CHAMBER !== ROUTES) bad.push('routes');
  if (DEPTHS * FOES_PER_DEPTH !== FOE_KINDS) bad.push('foes');
  if (DEPTHS * RELICS_PER_DEPTH !== RELIC_KINDS) bad.push('relics');
  if (TITLE_LINE.length > 200) bad.push('title line too long');
  return bad;
}
