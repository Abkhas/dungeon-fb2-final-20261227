// Four staged frames, each a real run state pushed to a chamber and then drawn by the same
// renderer the player sees. ?shot=cover|bend|boss|end&seed=N is deterministic.

function own(state, name) {
  const relic = RELICS.find((r) => r.name === name);
  if (relic && !state.relics.some((r) => r.name === name)) state.relics.push(relic);
}

function seeUpTo(state, count) {
  for (let i = 0; i < Math.min(CHAMBERS, count); i += 1) state.visited[i] = 1;
}

function foeFrom(state, name, hp) {
  const kind = FOE_BY_DEPTH(state.depth).find((f) => f.name === name);
  if (!kind) return;
  state.foe = {
    kind,
    name: kind.name,
    hp,
    maxHp: kind.hp + (state.chamber > 8 ? 1 : 0),
    step: 0,
    guard: 0,
    stunned: 0,
    intent: kind.cycle[0],
  };
}

function stageShot(name, seed) {
  const state = createRun(seed);
  if (name === 'title') {
    jumpTo(state, 3, 6);
    seeUpTo(state, 30);
    state.light = 48;
    state.hp = 5;
    return state;
  }
  if (name === 'cover') {
    // depth 6 of 12, mid-decision: two priced doors, a foe that is about to drink, 31 light left
    jumpTo(state, 6, 5);
    seeUpTo(state, 65);
    state.light = 31;
    state.hp = 7;
    foeFrom(state, 'WAX SENTRY', 5);
    state.selected = 0;
    state.anim.toast = 0;
    return state;
  }
  if (name === 'bend') {
    // a relic has bent the flooded price from 3 to 2, and the run is down to 9 light
    jumpTo(state, 5, 3);
    seeUpTo(state, 51);
    own(state, 'FLOOD VALVE');
    state.light = 9;
    state.hp = 8;
    foeFrom(state, 'GLASS WASP', 4);
    state.foe.intent = { kind: 'drain', n: 3, text: 'DRINKS LIGHT · −3' };
    state.selected = 1;
    state.anim.toastText = 'RELIC · FLOOD VALVE · FLOODED DOORS COST 1 LESS';
    state.anim.toastColor = '#8ef0c0';
    state.anim.toast = 2.6;
    return state;
  }
  if (name === 'boss') {
    jumpTo(state, DEPTHS, 12);
    seeUpTo(state, CHAMBERS);
    state.phase = 'boss';
    state.foe = null;
    state.boss = { hp: 24, maxHp: BOSS.hp, step: 0, guard: 0, stunned: 0, intent: { kind: 'hit', n: 2, text: 'LASH · −2 HP' } };
    state.light = 14;
    state.hp = 4;
    state.anim.toastText = 'THE WARDEN WAKES';
    state.anim.toastColor = '#ff6a1f';
    state.anim.toast = 2.6;
    return state;
  }
  // end: the dark has spent the last of it
  jumpTo(state, 8, 4);
  seeUpTo(state, 92);
  own(state, 'ASH GLOVE');
  own(state, 'TIN LENS');
  own(state, 'CLOCK SAND');
  own(state, 'LAMP SHARD');
  own(state, 'BURNT STAR');
  state.phase = 'dead';
  state.cause = 'dark';
  state.light = 0;
  state.hp = 3;
  state.stats.doors = 79;
  state.stats.foes = 61;
  state.stats.relics = 5;
  state.stats.spent = 198;
  state.stats.drain = 63;
  state.stats.hpLost = 9;
  state.anim.toast = 0;
  return state;
}
