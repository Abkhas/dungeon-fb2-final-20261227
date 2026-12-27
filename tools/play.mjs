// Drives the real page in headless Chrome over the DevTools protocol: keyboard and mouse, the
// WebGL pass, and the run state. Proves the loop is playable, not just renderable.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url = process.argv[2] || 'file:///C:/dungeon-fb2-final-20261227/game/index.html';
const profile = mkdtempSync(join(tmpdir(), 'lantern-'));
const port = 9333;

const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  '--enable-unsafe-swiftshader',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  '--window-size=1024,640',
  url,
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error('no devtools target');
}

const ws = new WebSocket(await target());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});

function send(method, params) {
  id += 1;
  const mine = id;
  ws.send(JSON.stringify({ id: mine, method, params }));
  return new Promise((resolve) => pending.set(mine, resolve));
}

async function evaluate(expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.result?.exceptionDetails) throw new Error(JSON.stringify(res.result.exceptionDetails));
  return res.result?.result?.value;
}

// wait for the game to boot
for (let i = 0; i < 40; i += 1) {
  const ready = await evaluate('!!window.__game');
  if (ready) break;
  await sleep(200);
}

const snap = () => evaluate(`(() => {
  const s = window.__game.state;
  return { screen: window.__game.screen, post: window.__game.post, depth: s.depth, chamber: s.chamber,
    light: s.light, hp: s.hp, phase: s.phase, foe: s.foe ? s.foe.hp : null, title: document.title };
})()`);

const key = (k) => evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(k)} })), 1`);
const click = (x, y) => evaluate(`(() => {
  const stage = document.getElementById('stage');
  const r = stage.getBoundingClientRect();
  stage.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + ${x} * r.width / 1024, clientY: r.top + ${y} * r.height / 640, bubbles: true }));
  return 1;
})()`);

const out = {};
out.boot = await snap();
await key(' '); // start
out.started = await snap();
const before = await snap();
await key('2'); // flare
out.flared = await snap();
await sleep(150);
await click(178, 400); // the iron door
out.doorClicked = await snap();
await key('ArrowRight');
await key('Enter');
out.doorKeyed = await snap();
await key('1'); // strike
out.struck = await snap();
await click(700, 500); // the foe itself
out.foeClicked = await snap();

const checks = [
  ['webgl pass active', out.boot.post === true],
  ['title carries the mechanic', /door costs light/i.test(out.boot.title)],
  ['space starts the run', out.started.screen === 'play'],
  ['flare spends light and hurts the foe', out.flared.light < before.light && out.flared.foe < before.foe],
  ['mouse opens a door', out.doorClicked.chamber === before.chamber + 1],
  ['keyboard opens a door', out.doorKeyed.chamber === before.chamber + 2],
];
for (const [name, ok] of checks) console.log(`${ok ? 'pass' : 'FAIL'}  ${name}`);
console.log(JSON.stringify(out, null, 1));
ws.close();
chrome.kill();
if (checks.some(([, ok]) => !ok)) process.exitCode = 1;
