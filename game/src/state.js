// The run: 12 depths of 12 chambers, a lantern that every door charges for, the dark that
// charges anyway, and one Warden at the bottom. Every price a door prints is computed here,
// so a relic that bends a price bends the number the player pays.

const has = (state, effect) => state.relics.some((r) => r.effect === effect);

/** What this chamber's doors will really charge, relics included. */
function priceOf(state, door) {
  const type = DOOR[door.type];
  let cost = type.cost;
  let hp = type.hp;
  if (door.type === 'iron' && has(state, 'ironFree')) cost = 0;
  if (door.type === 'flooded' && has(state, 'floodMinus')) cost = Math.max(1, cost - 1);
  if (door.type === 'cracked' && has(state, 'wallGrace')) hp = Math.max(0, hp - 1);
  return { cost, hp, base: { cost: type.cost, hp: type.hp } };
}

function lightRadiusShare(state) {
  let share = 0.4 + (has(state, 'radius') ? 0.08 : 0);
  if (state.phase === 'boss') {
    const frac = Math.max(0, Math.min(1, state.light / 60));
    share = 0.15 + 0.25 * Math.pow(frac, 0.7) + (has(state, 'radius') ? 0.05 : 0);
  }
  return share;
}

function makeDoors(state) {
  const rng = makeRandom(state.seed + state.depth * 977 + state.chamber * 131);
  // The three named routes are always the three nearest ways, so the fork is never hidden.
  const types = ['iron', 'flooded', 'cracked'];
  while (types.length < 12) {
    const roll = rng();
    types.push(roll < 0.34 ? 'iron' : roll < 0.7 ? 'cracked' : 'flooded');
  }
  return types.map((type, index) => {
    const t = DOOR[type];
    const price = priceOf(state, { type });
    return { index, type, label: t.label, cost: price.cost, hp: price.hp, water: t.water, relic: t.relic };
  });
}

function makeFoe(state) {
  const pool = FOE_BY_DEPTH(state.depth);
  const rng = makeRandom(state.seed + state.depth * 311 + state.chamber * 59);
  const kind = pool[Math.floor(rng() * pool.length) % pool.length];
  // depth decides how thick a foe is, so a flare always ends a fight in one or two turns
  const hp = Math.min(6, 3 + Math.floor(state.depth / 3)) + (state.chamber > 9 ? 1 : 0);
  return {
    kind,
    name: kind.name,
    hp,
    maxHp: hp,
    step: 0,
    guard: 0,
    stunned: 0,
    intent: kind.cycle[0],
  };
}

function nextIntent(state) {
  const cycle = state.foe.kind.cycle;
  state.foe.step = (state.foe.step + 1) % cycle.length;
  state.foe.intent = cycle[state.foe.step];
}

function createRun(seed) {
  const state = {
    seed: seed >>> 0,
    depth: 1,
    chamber: 1,
    light: START.light,
    maxLight: START.lightMax,
    hp: START.hp,
    maxHp: START.hpMax,
    relics: [],
    doors: [],
    foe: null,
    phase: 'fork',
    boss: null,
    visited: new Uint8Array(CHAMBERS),
    stats: { doors: 0, foes: 0, relics: 0, spent: 0, hpLost: 0, strikes: 0, flares: 0, drain: 0 },
    anim: { t: 0, lunge: 0, foeHit: 0, heroHit: 0, doorGlow: 0, toast: 0, toastText: '', toastColor: '' },
    drainTimer: 0,
    selected: 0,
    cause: '',
    seedLabel: seed >>> 0,
  };
  state.doors = makeDoors(state);
  state.foe = makeFoe(state);
  state.visited[0] = 1;
  return state;
}

const chamberNumber = (state) => (state.depth - 1) * CHAMBERS_PER_DEPTH + state.chamber;
const exploredCount = (state) => state.visited.reduce((sum, v) => sum + (v ? 1 : 0), 0);

/** Used by the screenshot staging and by nothing else: place a live run in a given chamber. */
function jumpTo(state, depth, chamber) {
  state.depth = depth;
  state.chamber = chamber;
  state.doors = makeDoors(state);
  state.foe = makeFoe(state);
  state.visited[chamberNumber(state) - 1] = 1;
  return state;
}

function toast(state, text, color) {
  state.anim.toastText = text;
  state.anim.toastColor = color;
  state.anim.toast = 2.6;
}

function takeLight(state, amount) {
  const taken = Math.min(state.light, amount);
  state.light -= taken;
  state.stats.spent += taken;
  return taken;
}

function hurt(state, amount) {
  const took = Math.min(state.hp, amount);
  state.hp -= took;
  state.stats.hpLost += took;
  state.anim.heroHit = 0.45;
  return took;
}

function checkDeath(state) {
  if (state.light <= 0) {
    state.light = 0;
    state.phase = 'dead';
    state.cause = 'dark';
    return true;
  }
  if (state.hp <= 0) {
    state.hp = 0;
    state.phase = 'dead';
    state.cause = 'wounds';
    return true;
  }
  return false;
}

/** The foe's telegraphed move lands. Every intent was on screen before the player acted. */
function resolveFoeIntent(state) {
  const foe = state.foe;
  if (!foe || foe.hp <= 0) return;
  const intent = foe.intent;
  if (foe.stunned > 0) {
    foe.stunned -= 1;
    return;
  }
  if (intent.kind === 'hit') {
    hurt(state, intent.n);
    toast(state, `${foe.name} ${intent.text}`, '#e0442f');
  } else if (intent.kind === 'drain') {
    const taken = takeLight(state, intent.n);
    toast(state, `${foe.name} DRINKS ${taken} LIGHT`, '#ff9f2e');
  } else if (intent.kind === 'guard') {
    foe.guard = 2;
  }
}

function strike(state) {
  if (state.phase !== 'fork' && state.phase !== 'boss') return;
  const target = state.phase === 'boss' ? state.boss : state.foe;
  if (!target || target.hp <= 0) return;
  let dmg = (state.phase === 'boss' ? BOSS.strike : 2) + (has(state, 'strikePower') ? 2 : 0);
  if (target.guard > 0) {
    dmg = Math.max(1, Math.floor(dmg / 2));
    target.guard -= 1;
  }
  target.hp = Math.max(0, target.hp - dmg);
  state.stats.strikes += 1;
  state.anim.lunge = 0.32;
  state.anim.foeHit = 0.35;
  toast(state, `STRIKE · −${dmg}`, '#ffd89b');
  if (target.hp <= 0) {
    if (state.phase === 'boss') {
      state.phase = 'won';
      return;
    }
    state.stats.foes += 1;
    toast(state, `${state.foe.name} FALLS`, '#8ef0c0');
    state.foe = null;
    return;
  }
  if (state.phase === 'boss') {
    bossResolve(state);
    return;
  }
  resolveFoeIntent(state);
  nextIntent(state);
  checkDeath(state);
}

function flare(state) {
  if (state.phase !== 'fork' && state.phase !== 'boss') return;
  const cost = has(state, 'flareCheap') ? 0 : 1;
  if (state.light <= cost) {
    toast(state, 'NO LIGHT TO FLARE', '#e0442f');
    return;
  }
  takeLight(state, cost);
  const target = state.phase === 'boss' ? state.boss : state.foe;
  let dmg = (state.phase === 'boss' ? BOSS.flare : 5) + (has(state, 'flarePower') ? 3 : 0);
  if (target.guard > 0) {
    dmg = Math.max(1, Math.floor(dmg / 2));
    target.guard -= 1;
  }
  target.hp = Math.max(0, target.hp - dmg);
  target.stunned = 1;
  state.stats.flares += 1;
  state.anim.lunge = 0.32;
  state.anim.foeHit = 0.4;
  toast(state, `FLARE · −${dmg} · −${cost} LIGHT`, '#ffd89b');
  if (target.hp <= 0) {
    if (state.phase === 'boss') {
      state.phase = 'won';
      return;
    }
    state.stats.foes += 1;
    state.foe = null;
    return;
  }
  if (state.phase === 'boss') {
    bossResolve(state);
    return;
  }
  nextIntent(state);
  checkDeath(state);
}

function enterChamber(state) {
  state.chamber += 1;
  if (state.chamber > CHAMBERS_PER_DEPTH) {
    state.chamber = 1;
    state.depth += 1;
    const oil = OIL_AT_DEPTH + (has(state, 'oil') ? 8 : 0);
    state.light = Math.min(state.maxLight, state.light + oil);
    state.hp = Math.min(state.maxHp, state.hp + OIL_HEAL);
    toast(state, `DEPTH ${state.depth} · OIL +${oil} · HP +${OIL_HEAL}`, '#ffd89b');
  }
  if (state.depth === DEPTHS && state.chamber === CHAMBERS_PER_DEPTH) {
    state.phase = 'boss';
    state.boss = {
      hp: BOSS.hp,
      maxHp: BOSS.hp,
      step: 0,
      guard: 0,
      stunned: 0,
      intent: { kind: 'hit', n: 2, text: 'LASH · −2 HP' },
    };
    state.foe = null;
    toast(state, 'THE WARDEN WAKES', '#ff6a1f');
    state.visited[chamberNumber(state) - 1] = 1;
    return;
  }
  state.doors = makeDoors(state);
  state.foe = makeFoe(state);
  state.visited[chamberNumber(state) - 1] = 1;
  state.anim.doorGlow = 0.5;
}

/** Commit to one of the twelve routes. Its price was printed on it before the click. */
function openDoor(state, index) {
  if (state.phase !== 'fork') return;
  const door = state.doors[index];
  if (!door) return;
  const price = priceOf(state, door);
  if (price.cost > state.light) {
    toast(state, 'NOT ENOUGH LIGHT', '#e0442f');
    return;
  }
  if (price.hp >= state.hp) {
    toast(state, 'THAT WALL WOULD KILL YOU', '#e0442f');
    return;
  }
  takeLight(state, price.cost);
  if (price.hp > 0) hurt(state, price.hp);
  state.stats.doors += 1;
  state.anim.doorGlow = 0.6;
  const paid = `${price.cost > 0 ? `−${price.cost} LIGHT` : ''}${price.cost > 0 && price.hp > 0 ? ' · ' : ''}${price.hp > 0 ? `−${price.hp} HP` : ''}`;
  toast(state, `${door.label} ${paid || 'FREE'}`, price.hp > 0 ? '#e0442f' : '#ffd89b');
  if (state.foe) resolveFoeIntent(state);
  if (checkDeath(state)) return;
  // Relics are the flooded route's pay-off: the light you spent can come back as a rule change.
  let chance = door.relic + (has(state, 'luck') ? 0.25 : 0);
  const unowned = RELIC_BY_DEPTH(state.depth).filter((r) => !state.relics.some((o) => o.name === r.name));
  if (unowned.length > 0 && Math.random() < chance) {
    const relic = unowned[Math.floor(Math.random() * unowned.length)];
    state.relics.push(relic);
    state.stats.relics += 1;
    if (relic.effect === 'tinder') state.light = Math.min(state.maxLight, state.light + 6);
    toast(state, `RELIC · ${relic.name} · ${relic.text}`, '#8ef0c0');
  }
  if (has(state, 'mend') && state.stats.doors % 3 === 0) {
    state.hp = Math.min(state.maxHp, state.hp + 1);
  }
  enterChamber(state);
}

function bossIntent(state) {
  const boss = state.boss;
  if (!boss) return;
  const cycle = [
    { kind: 'hit', n: 2, text: 'LASH · −2 HP' },
    { kind: 'drain', n: 3, text: 'DARK PULL · −3 LIGHT' },
    { kind: 'guard', n: 0, text: 'GUARDS · HALVES' },
    { kind: 'hit', n: 2, text: 'CRUSH · −2 HP' },
  ];
  boss.step = (boss.step + 1) % cycle.length;
  boss.intent = cycle[boss.step];
}

/** Called by the boss turn after the player's action. */
function bossResolve(state) {
  const boss = state.boss;
  if (!boss || boss.hp <= 0 || boss.stunned > 0) {
    if (boss) boss.stunned = Math.max(0, boss.stunned - 1);
    return;
  }
  const intent = boss.intent;
  if (intent.kind === 'hit') {
    hurt(state, intent.n);
    toast(state, `WARDEN ${intent.text}`, '#e0442f');
  } else if (intent.kind === 'drain') {
    const taken = takeLight(state, intent.n);
    toast(state, `WARDEN PULLS ${taken} LIGHT`, '#ff9f2e');
  } else if (intent.kind === 'guard') {
    boss.guard = 2;
  }
  bossIntent(state);
  checkDeath(state);
}

/** Time in the dark costs light, and the dark never stops. */
function tick(state, dt) {
  state.anim.t += dt;
  state.anim.lunge = Math.max(0, state.anim.lunge - dt);
  state.anim.foeHit = Math.max(0, state.anim.foeHit - dt);
  state.anim.heroHit = Math.max(0, state.anim.heroHit - dt);
  state.anim.doorGlow = Math.max(0, state.anim.doorGlow - dt);
  state.anim.toast = Math.max(0, state.anim.toast - dt);
  if (state.phase !== 'fork' && state.phase !== 'boss') return;
  const interval = (state.phase === 'boss' ? BOSS_DRAIN_SECONDS : DRAIN_SECONDS) * (has(state, 'drainSlow') ? 2 : 1);
  state.drainTimer += dt;
  while (state.drainTimer >= interval) {
    state.drainTimer -= interval;
    takeLight(state, 1);
    state.stats.drain += 1;
    checkDeath(state);
  }
}

const doorTypesFor = () => DOOR_TYPES;
