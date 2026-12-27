// Headless proof that the run is complete: no browser, just the game's own rules.
// Loads config/content/random/state into one VM script (they are classic scripts in the page too)
// and plays two full runs: one to the end of the light, one to the Warden and a win.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = ['config', 'content', 'random', 'state'].map((f) => readFileSync(`game/src/${f}.js`, 'utf8')).join('\n');
const ctx = vm.createContext({ Math, console, Uint8Array, Object });
// const bindings stay lexical in a vm script, so hand the few the harness needs to the context
vm.runInContext(`${src}\nglobalThis.__game = { createRun, openDoor, strike, flare, tick, priceOf, jumpTo, exploredCount, BOSS, START, DOORS: DOOR_TYPES.length };`, ctx);

const { createRun, openDoor, strike, flare, tick, priceOf, jumpTo, exploredCount, BOSS } = ctx.__game;

function cheapestDoor(state) {
  let best = -1;
  let bestScore = Infinity;
  state.doors.forEach((door, i) => {
    const p = priceOf(state, door);
    if (p.cost > state.light) return;
    if (p.hp >= state.hp) return;
    // light is the scoreboard; HP is paid only when the light is not there
    const score = p.cost * 10 + p.hp * 22 - (door.relic || 0) * 6;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

function play(label, seed, policy) {
  const state = createRun(seed);
  let guard = 0;
  while (state.phase !== 'dead' && state.phase !== 'won' && guard < 20000) {
    guard += 1;
    tick(state, 2.5);
    if (state.phase === 'boss') {
      policy(state);
      continue;
    }
    const foe = state.foe;
    if (foe && state.hp <= 3 && foe.hp > 2) {
      // too hurt to trade: take the cheapest way out
      const i = cheapestDoor(state);
      if (i >= 0) openDoor(state, i);
      continue;
    }
    policy(state);
  }
  const out = {
    label,
    seed,
    phase: state.phase,
    cause: state.cause,
    depth: state.depth,
    chamber: state.chamber,
    light: state.light,
    hp: state.hp,
    doors: state.stats.doors,
    foes: state.stats.foes,
    relics: state.relics.length,
    explored: exploredCount(state),
    bossHp: state.boss ? state.boss.hp : null,
    turns: guard,
  };
  console.log(JSON.stringify(out));
  return out;
}

// a careful player: cheapest door, flare only when the foe is nearly dead
const careful = (state) => {
  if (state.phase === 'boss') {
    if (state.light >= 2) flare(state);
    else strike(state);
    return;
  }
  const foe = state.foe;
  if (foe) {
    if (foe.hp <= 2) { strike(state); return; }
    if (state.light >= 4) { flare(state); return; }
  }
  const i = cheapestDoor(state);
  if (i >= 0) openDoor(state, i);
  else strike(state);
};

const reckless = (state) => {
  // never fights, always takes the cheapest door: the dark should take this one
  const i = cheapestDoor(state);
  if (i >= 0) openDoor(state, i);
  else strike(state);
};

const win = play('careful', 4242, careful);
play('second seed', 999, careful);
const lose = play('reckless', 4242, reckless);
if (win.phase !== 'won') throw new Error(`careful run did not win: ${win.phase} at ${win.depth}`);
if (win.doors !== 143 || win.explored !== 144) throw new Error('run did not walk all 144 chambers');
if (lose.phase !== 'dead') throw new Error('reckless run did not end');

// the boss on its own, from a full lantern
const boss = createRun(77);
jumpTo(boss, 12, 12);
boss.phase = 'boss';
boss.boss = { hp: BOSS.hp, maxHp: BOSS.hp, step: 0, guard: 0, stunned: 0, intent: { kind: 'hit', n: 2, text: 'LASH · −2 HP' } };
boss.foe = null;
boss.hp = 10;
boss.light = 40;
let turns = 0;
while (boss.phase === 'boss' && turns < 200) {
  turns += 1;
  if (boss.light >= 2) flare(boss);
  else strike(boss);
}
console.log(JSON.stringify({ label: 'boss', phase: boss.phase, cause: boss.cause, hp: boss.hp, light: boss.light, turns, bossHp: boss.boss ? boss.boss.hp : 0 }));

console.log('sim ok');
