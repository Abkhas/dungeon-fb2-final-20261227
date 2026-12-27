// Boot, input and the one loop. The scene is drawn to a 2D canvas, graded by one WebGL pass into
// the canvas the player sees, and the HUD is painted on a third canvas above both. If WebGL is
// unavailable the scene canvas is shown directly: same game, same frames, no shader.

// the page title is the same sentence the dossier carries: mechanic, price and scale in one line
document.title = TITLE_LINE;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);

const stage = document.getElementById('stage');
const scene = document.getElementById('scene');
const glCanvas = document.getElementById('gl');
const hud = document.getElementById('hud');
const sctx = scene.getContext('2d');
const hctx = hud.getContext('2d');
const status = document.getElementById('status');

const post = createPostPass(glCanvas, scene);
if (!post.ok) {
  glCanvas.style.display = 'none';
  scene.style.visibility = 'visible';
  document.documentElement.dataset.post = 'fallback';
} else {
  document.documentElement.dataset.post = 'webgl';
}

const bad = [...auditCounts(), ...auditContent()];
if (bad.length > 0) console.error('count audit failed:', bad.join(', '));

function fit() {
  const scale = Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener('resize', fit);
fit();

let state = createRun(Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296));
let screen = 'title';
let lastLayout = null;
let clock = 0;

function newRun() {
  state = createRun(Math.floor(Math.random() * 4294967296));
  screen = 'play';
  announce('You descend. 72 light in the lantern.');
}

function announce(text) {
  status.textContent = text;
}

function paint(time) {
  lastLayout = drawScene(sctx, state, time);
  if (post.ok) post.render({ x: lastLayout.lantern.x / WIDTH, y: 1 - lastLayout.lantern.y / HEIGHT }, time);
  drawHud(hctx, state, screen);
}

function doorAt(x, y) {
  if (!lastLayout) return -1;
  for (const d of lastLayout.doors) {
    if (d.tunnel !== undefined) continue;
    if (x >= d.x - d.w / 2 - 16 && x <= d.x + d.w / 2 + 16 && y >= d.y - d.h - 66 && y <= d.y + 18) return d.index;
  }
  const tunnel = lastLayout.doors.filter((d) => d.tunnel !== undefined).sort((a, b) => b.tunnel - a.tunnel);
  for (const d of tunnel) {
    if (x >= d.x - d.w / 2 - 10 && x <= d.x + d.w / 2 + 10 && y >= d.y - d.h - 30 && y <= d.y + 10) return d.index;
  }
  return -1;
}

function localPoint(event) {
  const rect = stage.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
  };
}

function act(action) {
  if (screen === 'title') {
    newRun();
    return;
  }
  if (screen === 'dead' || screen === 'won') {
    newRun();
    return;
  }
  if (action === 'strike') strike(state);
  else if (action === 'flare') flare(state);
  else if (action === 'left') state.selected = (state.selected + 11) % 12;
  else if (action === 'right') state.selected = (state.selected + 1) % 12;
  else if (action === 'open') openDoor(state, state.selected);
}

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === ' ' || key === 'Enter') {
    event.preventDefault();
    if (screen === 'title') newRun();
    else if (screen === 'dead' || screen === 'won') newRun();
    else if (key === 'Enter') act('open');
    else act('strike');
    return;
  }
  if (key === '1' || key === 'a') act('strike');
  else if (key === '2' || key === 'f') act('flare');
  else if (key === 'ArrowLeft') act('left');
  else if (key === 'ArrowRight') act('right');
  else if (key === 'r' || key === 'R') newRun();
});

stage.addEventListener('pointermove', (event) => {
  const p = localPoint(event);
  const index = doorAt(p.x, p.y);
  if (index >= 0) state.selected = index;
});

stage.addEventListener('pointerdown', (event) => {
  const p = localPoint(event);
  if (screen !== 'play') {
    act('start');
    return;
  }
  const index = doorAt(p.x, p.y);
  if (index >= 0) {
    state.selected = index;
    act('open');
    return;
  }
  const layout = lastLayout;
  if (layout && layout.foe) {
    const f = layout.foe;
    if (p.x > f.x - f.h * 0.6 && p.x < f.x + f.h * 0.6 && p.y > f.y - f.h - 60 && p.y < f.y + 10) {
      act('strike');
      return;
    }
  }
  act('strike');
});

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - clock) / 1000 || 0.016);
  clock = now;
  if (screen === 'play') {
    tick(state, dt);
    if (state.phase === 'dead') {
      screen = 'dead';
      announce(state.cause === 'wounds' ? 'You fall. The dark keeps you.' : 'Zero light. The run ends.');
    } else if (state.phase === 'won') {
      screen = 'won';
      announce('The Warden falls. The lantern still burns.');
    }
  }
  paint(clock / 1000);
}

if (shotName) {
  state = stageShot(shotName, Number.isInteger(seedParam) ? seedParam : 7);
  screen = shotName === 'title' ? 'title' : state.phase === 'dead' ? 'dead' : state.phase === 'won' ? 'won' : 'play';
  if (state.phase === 'boss') state.anim.t = 0.6;
  let painted = 0;
  const staged = () => {
    paint(1.4 + painted * 0.02);
    painted += 1;
    if (painted < 3) requestAnimationFrame(staged);
    else window.__shotReady = true;
  };
  requestAnimationFrame(staged);
} else {
  requestAnimationFrame((now) => {
    clock = now;
    requestAnimationFrame(frame);
  });
}

window.addEventListener('blur', () => {
  if (screen === 'play') announce('Paused.');
});

window.__game = {
  get state() {
    return state;
  },
  get screen() {
    return screen;
  },
  post: post.ok,
};
