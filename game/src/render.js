// The chamber as a lit depth stack: a cold vaulted hall, a corridor of ten archways hazing
// toward the vanishing point, a warm floor pool under the lantern, two near doors whose price
// hangs on their own lintel, and near-black silhouette occluders in front. Lighting is a multiply
// pass with a radial cutout at the lantern, so the light is the world, not a gradient on top.
const VP = { x: 512, y: 300 };
const HORIZON = 300;

function layoutFor(state) {
  const boss = state.phase === 'boss';
  const hero = boss ? { x: 372, y: 612, h: 190 } : { x: 480, y: 592, h: 188 };
  const doors = [
    { index: 0, x: 178, y: 512, w: 196, h: 300, scale: 1, near: true },
    { index: 1, x: 846, y: 512, w: 196, h: 300, scale: 1, near: true },
  ];
  for (let k = 0; k < 10; k += 1) {
    const s = 1 - k * 0.078;
    doors.push({ index: 2 + k, x: 512, y: VP.y + 152 * s, w: 244 * s, h: 302 * s, scale: s, near: false, tunnel: k });
  }
  const foe = state.foe ? { x: 706, y: 548, h: 142 } : null;
  const bossBox = boss ? { x: 660, y: 534, h: 306 } : null;
  const lantern = { x: hero.x + 52, y: hero.y - 108 };
  return { hero, doors, foe, bossBox, lantern, boss };
}

const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const shade = (hex, f, warm = 0) => {
  const [r, g, b] = rgb(hex);
  return rgba([
    Math.min(255, Math.round(r * f + 60 * warm)),
    Math.min(255, Math.round(g * f + 38 * warm)),
    Math.min(255, Math.round(b * f + 12 * warm)),
  ], 1);
};

function archPath(ctx, x, yBase, w, h, widen = 1) {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x - r * widen, yBase);
  ctx.lineTo(x - r, yBase - h + r);
  ctx.arc(x, yBase - h + r, r, Math.PI, 0);
  ctx.lineTo(x + r * widen, yBase);
  ctx.closePath();
}

function glow(ctx, x, y, r, inner, outer) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function contactShadow(ctx, x, y, rx, ry, offset = -16) {
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.ellipse(x + offset, y + 2, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ---------- the room ---------- */

function drawWall(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, '#0a0e16');
  g.addColorStop(0.55, '#131923');
  g.addColorStop(1, '#22232a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WIDTH, HORIZON + 4);

  // vaulted ribs converging on the vanishing point
  for (let i = -5; i <= 5; i += 1) {
    ctx.strokeStyle = i % 2 ? 'rgba(34,41,55,0.95)' : 'rgba(22,28,38,0.95)';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(VP.x + i * 40, VP.y);
    ctx.lineTo(VP.x + i * 250, -50);
    ctx.stroke();
  }
  // stone courses on the lower wall, cooler as they recede
  for (let row = 0; row < 4; row += 1) {
    const y = 158 + row * 34;
    ctx.fillStyle = `rgba(34,38,46,${0.3 + row * 0.06})`;
    for (let col = 0; col < 12; col += 1) {
      const bw = 96;
      const x = col * bw + (row % 2 ? 48 : 0) - 30;
      ctx.fillRect(x + 3, y + 3, bw - 6, 28);
    }
  }
  ctx.fillStyle = 'rgba(120,150,190,0.14)';
  ctx.fillRect(0, 140, WIDTH, 2);

  // torn banners, catching only the cold
  for (const bx of [312, 712]) {
    ctx.fillStyle = 'rgba(104,34,28,0.75)';
    ctx.beginPath();
    ctx.moveTo(bx - 28, 142);
    ctx.lineTo(bx + 28, 142);
    ctx.lineTo(bx + 24, 264);
    ctx.lineTo(bx + 4, 246);
    ctx.lineTo(bx - 10, 272);
    ctx.lineTo(bx - 26, 252);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,150,190,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // a chain, swaying a little
  const sway = Math.sin(t * 0.9) * 6;
  ctx.strokeStyle = 'rgba(78,86,102,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(236, 0);
  for (let i = 0; i < 7; i += 1) ctx.lineTo(236 + (i % 2 ? 6 : -6) + sway * (i / 7), 12 + i * 17);
  ctx.stroke();
}

function drawFloor(ctx, layout, light) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, HEIGHT);
  g.addColorStop(0, '#1a1a1e');
  g.addColorStop(0.3, '#2a2724');
  g.addColorStop(1, '#3a2e22');
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON, WIDTH, HEIGHT - HORIZON);

  // perspective slabs pulled toward the vanishing point
  for (let i = 0; i <= 10; i += 1) {
    const z = i / 10;
    const y = HORIZON + (HEIGHT - HORIZON) * (z * z * 0.94 + z * 0.06);
    ctx.strokeStyle = `rgba(0,0,0,${0.5 - z * 0.26})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
    ctx.strokeStyle = `rgba(150,116,80,${0.08 + z * 0.14})`;
    ctx.beginPath();
    ctx.moveTo(0, y + 2);
    ctx.lineTo(WIDTH, y + 2);
    ctx.stroke();
  }
  for (let k = -8; k <= 8; k += 1) {
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(VP.x + k * 22, HORIZON);
    ctx.lineTo(VP.x + k * 180, HEIGHT + 30);
    ctx.stroke();
  }
  // the warm pool the lantern throws on the stone
  const pool = ctx.createRadialGradient(layout.lantern.x, layout.hero.y - 50, 10, layout.lantern.x, layout.hero.y - 50, 430 * light + 80);
  pool.addColorStop(0, 'rgba(255,206,140,0.5)');
  pool.addColorStop(0.42, 'rgba(206,138,74,0.24)');
  pool.addColorStop(1, 'rgba(70,46,26,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, HORIZON, WIDTH, HEIGHT - HORIZON);
}

function archSub(ctx, x, yBase, w, h) {
  const r = w / 2;
  ctx.moveTo(x - r, yBase);
  ctx.lineTo(x - r, yBase - h + r);
  ctx.arc(x, yBase - h + r, r, Math.PI, 0);
  ctx.lineTo(x + r, yBase);
  ctx.closePath();
}

function drawTunnel(ctx, state, layout, t) {
  const D = layout.doors;
  // the corridor: each arch is the near face of a stone bay, the next one smaller and higher
  for (let k = 9; k >= 0; k -= 1) {
    const a = D[2 + k];
    const b = D[2 + k + 1];
    if (!a) continue;
    const near = 1 - k / 10;
    ctx.beginPath();
    archSub(ctx, a.x, a.y, a.w, a.h);
    if (b) archSub(ctx, b.x, b.y, b.w, b.h);
    const g = ctx.createLinearGradient(a.x - a.w / 2, a.y - a.h, a.x + a.w / 2, a.y);
    g.addColorStop(0, `rgb(${Math.round(20 + 26 * near)},${Math.round(18 + 20 * near)},${Math.round(17 + 14 * near)})`);
    g.addColorStop(1, `rgb(${Math.round(34 + 44 * near)},${Math.round(27 + 32 * near)},${Math.round(23 + 18 * near)})`);
    ctx.fillStyle = g;
    ctx.fill('evenodd');
    ctx.strokeStyle = `rgba(${Math.round(120 + 40 * near)},${Math.round(100 + 30 * near)},${Math.round(84 + 20 * near)},${0.16 + near * 0.3})`;
    ctx.lineWidth = Math.max(2, 6 * a.scale);
    ctx.stroke();
  }
  // the passage floor: a strip between each bay, warm near, black deep
  for (let k = 9; k >= 0; k -= 1) {
    const a = D[2 + k];
    const b = D[2 + k + 1];
    if (!a || !b) continue;
    const door = state.doors[a.index];
    const near = 1 - k / 10;
    ctx.beginPath();
    ctx.moveTo(a.x - a.w / 2 + 6, a.y);
    ctx.lineTo(a.x + a.w / 2 - 6, a.y);
    ctx.lineTo(b.x + b.w / 2 - 3, b.y);
    ctx.lineTo(b.x - b.w / 2 + 3, b.y);
    ctx.closePath();
    ctx.fillStyle = door && door.water
      ? `rgba(${Math.round(20 + 30 * near)},${Math.round(56 + 60 * near)},${Math.round(64 + 60 * near)},1)`
      : `rgb(${Math.round(26 + 52 * near)},${Math.round(22 + 40 * near)},${Math.round(19 + 28 * near)})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(0,0,0,${0.5 - near * 0.2})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // the far end: black, with one pinprick of light to walk toward
  const deep = D[2 + 9];
  archPath(ctx, deep.x, deep.y, deep.w, deep.h);
  ctx.fillStyle = '#04050a';
  ctx.fill();
  const pin = 0.6 + Math.sin(t * 2.2) * 0.25;
  glow(ctx, deep.x, deep.y - deep.h * 0.42, 13, `rgba(255,214,150,${0.5 * pin})`, 'rgba(255,159,46,0)');
  // water glints in the flooded bays
  for (let k = 0; k <= 9; k += 1) {
    const d = D[2 + k];
    const door = state.doors[d.index];
    if (!door || !door.water) continue;
    ctx.fillStyle = `rgba(70,180,196,${0.4 - k * 0.03})`;
    ctx.beginPath();
    ctx.ellipse(d.x, d.y - 3, d.w * 0.4, 3 * d.scale + 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function voussoirs(ctx, x, yBase, w, h, band, count) {
  const r = w / 2;
  const cy = yBase - h + r;
  for (let i = 0; i < count; i += 1) {
    const a0 = Math.PI + (i / count) * Math.PI;
    const a1 = Math.PI + ((i + 1) / count) * Math.PI;
    ctx.beginPath();
    ctx.arc(x, cy, r, a0, a1);
    ctx.arc(x, cy, r - band, a1, a0, true);
    ctx.closePath();
    const t0 = i / count;
    const shadeA = 0.42 + Math.sin(t0 * Math.PI) * 0.5;
    ctx.fillStyle = `rgb(${Math.round(70 + 80 * shadeA)},${Math.round(54 + 58 * shadeA)},${Math.round(40 + 40 * shadeA)})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawDoorFrame(ctx, d, door, lit, t) {
  const { x, y, w, h } = d;
  contactShadow(ctx, x, y + 2, w * 0.62, 12, -24);

  // stone surround with a bevel: warm on the lantern side, cold on the far side
  archPath(ctx, x, y, w + 40, h + 32, 1.06);
  const sg = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  sg.addColorStop(0, '#2e251c');
  sg.addColorStop(0.45, '#6b5238');
  sg.addColorStop(1, '#8a6a44');
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.strokeStyle = lit ? 'rgba(255,214,150,0.95)' : 'rgba(255,176,90,0.35)';
  ctx.lineWidth = lit ? 4 : 2;
  ctx.stroke();

  voussoirs(ctx, x, y, w + 40, h + 32, 20, 11);

  // opening
  archPath(ctx, x, y, w, h);
  const ig = ctx.createLinearGradient(0, y - h, 0, y);
  ig.addColorStop(0, '#04060a');
  ig.addColorStop(1, door.water ? '#12414c' : '#2c1f16');
  ctx.fillStyle = ig;
  ctx.fill();
  // the passage behind the door: a smaller arch, so the doorway has thickness
  archPath(ctx, x, y - 6, w * 0.72, h * 0.78);
  ctx.fillStyle = '#020304';
  ctx.fill();

  if (door.water) {
    ctx.save();
    archPath(ctx, x, y, w, h);
    ctx.clip();
    ctx.fillStyle = 'rgba(31,110,122,0.55)';
    ctx.fillRect(x - w, y - 52, w * 2, 60);
    ctx.fillStyle = 'rgba(140,226,236,0.45)';
    for (let i = 0; i < 6; i += 1) {
      ctx.fillRect(x - w / 2, y - 48 + i * 9 + Math.sin(t * 2 + i) * 2, w, 2);
    }
    ctx.fillStyle = 'rgba(140,226,236,0.2)';
    ctx.fillRect(x - w / 2, y - h, 6, h);
    ctx.restore();
  } else if (door.type === 'iron') {
    ctx.save();
    archPath(ctx, x, y, w, h);
    ctx.clip();
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = i % 2 ? 'rgba(84,62,44,1)' : 'rgba(62,46,34,1)';
      ctx.fillRect(x - w / 2 + i * (w / 5) + 2, y - h, w / 5 - 4, h);
    }
    ctx.fillStyle = 'rgba(12,10,8,0.95)';
    for (const by of [-0.8, -0.52]) ctx.fillRect(x - w / 2, y + h * by, w, 12);
    // the gap under the leaf, and the bar of light that escapes it
    const gap = y - 26;
    const gg = ctx.createLinearGradient(0, gap - 18, 0, y);
    gg.addColorStop(0, 'rgba(2,3,4,0)');
    gg.addColorStop(1, 'rgba(2,3,4,0.95)');
    ctx.fillStyle = gg;
    ctx.fillRect(x - w / 2, gap - 18, w, 18);
    ctx.fillStyle = 'rgba(255,196,126,0.75)';
    ctx.fillRect(x - w / 2 + 8, gap + 2, w - 16, 3);
    ctx.fillStyle = 'rgba(255,190,116,0.55)';
    ctx.fillRect(x + w / 2 - 14, y - h, 4, h);
    ctx.fillStyle = 'rgba(255,190,116,0.25)';
    ctx.fillRect(x - w / 2, y - h, 5, h);
    ctx.restore();
  } else {
    ctx.save();
    archPath(ctx, x, y, w, h);
    ctx.clip();
    ctx.fillStyle = '#070605';
    ctx.fillRect(x - w, y - h, w * 2, h);
    ctx.strokeStyle = 'rgba(150,128,104,0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - w * 0.34 + i * 15, y - h);
      ctx.lineTo(x - w * 0.1 + i * 11, y - h * 0.6);
      ctx.lineTo(x - w * 0.26 + i * 16, y - h * 0.16);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(132,112,92,0.55)';
    for (let i = 0; i < 7; i += 1) {
      const rx = x - w / 2 + i * (w / 7);
      ctx.fillRect(rx, y - 10 - (i % 3) * 7, w / 7 - 3, 10 + (i % 3) * 7);
    }
    ctx.restore();
  }

  // jambs: warm on the lantern side, cool on the far side
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,200,136,0.7)';
  ctx.beginPath();
  ctx.moveTo(x + w / 2 + 3, y - 4);
  ctx.lineTo(x + w / 2 + 3, y - h + w / 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(110,146,190,0.7)';
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 3, y - 4);
  ctx.lineTo(x - w / 2 - 3, y - h + w / 2);
  ctx.stroke();

  // keystone the price plate is bolted to
  ctx.fillStyle = '#8a6a44';
  ctx.beginPath();
  ctx.moveTo(x - 26, y - h - 26);
  ctx.lineTo(x + 26, y - h - 26);
  ctx.lineTo(x + 18, y - h + 22);
  ctx.lineTo(x - 18, y - h + 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // light spilling out of the doorway onto the floor
  const spill = ctx.createRadialGradient(x, y, 4, x, y, w * 1.1);
  spill.addColorStop(0, door.water ? 'rgba(70,170,186,0.28)' : 'rgba(255,190,116,0.24)');
  spill.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spill;
  ctx.beginPath();
  ctx.ellipse(x, y + 4, w * 1.05, 30, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Grit on the stone: a few hundred specks and blotches, seeded so a frame is repeatable. */
function drawStoneTexture(ctx) {
  const rng = makeRandom(0x5eed);
  for (let i = 0; i < 520; i += 1) {
    const x = rng() * WIDTH;
    const y = rng() * HEIGHT;
    const s = 1 + rng() * 2.4;
    const light = rng() > 0.5;
    ctx.fillStyle = light ? `rgba(160,140,110,${0.03 + rng() * 0.06})` : `rgba(0,0,0,${0.06 + rng() * 0.12})`;
    ctx.fillRect(x, y, s, s);
  }
  for (let i = 0; i < 26; i += 1) {
    const x = rng() * WIDTH;
    const y = HORIZON + rng() * (HEIGHT - HORIZON);
    ctx.fillStyle = `rgba(0,0,0,${0.05 + rng() * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 20 + rng() * 60, 6 + rng() * 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ---------- actors ---------- */

function drawHero(ctx, layout, state, t) {
  const { x, y, h } = layout.hero;
  const s = h / 188;
  const bob = Math.sin(t * 1.7) * 2;
  const lunge = state.anim.lunge > 0 ? Math.sin((1 - state.anim.lunge / 0.32) * Math.PI) : 0;
  const hx = x + lunge * 22 * s;
  const hy = y + bob;
  // the lantern hangs clear of the cloak, at the end of the held-out arm
  const lx = hx + 78 * s;
  const ly = hy - 96 * s;
  contactShadow(ctx, hx, hy, 54 * s, 12 * s, -22 * s);

  // legs mid-stride: the back foot planted, the front foot reaching for the next door
  const stride = Math.sin(t * 1.7) * 3 * s;
  ctx.fillStyle = '#1e1610';
  ctx.beginPath();
  ctx.moveTo(hx - 26 * s, hy - 80 * s);
  ctx.lineTo(hx - 8 * s, hy - 80 * s);
  ctx.lineTo(hx - 22 * s, hy);
  ctx.lineTo(hx - 38 * s, hy);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx + 2 * s, hy - 80 * s);
  ctx.lineTo(hx + 20 * s, hy - 80 * s);
  ctx.lineTo(hx + 34 * s + stride, hy - 2);
  ctx.lineTo(hx + 16 * s + stride, hy - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0e0a07';
  ctx.fillRect(hx - 42 * s, hy - 11 * s, 26 * s, 11 * s);
  ctx.fillRect(hx + 14 * s + stride, hy - 13 * s, 26 * s, 13 * s);

  // cloak: dark wool, lit only along the lantern side
  const cloak = ctx.createLinearGradient(hx - 56 * s, hy - 150 * s, hx + 56 * s, hy);
  cloak.addColorStop(0, '#120c07');
  cloak.addColorStop(0.45, '#2b1d12');
  cloak.addColorStop(0.74, '#6a4526');
  cloak.addColorStop(1, '#1e130c');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(hx - 28 * s, hy - 142 * s);
  ctx.quadraticCurveTo(hx - 44 * s, hy - 74 * s, hx - 38 * s, hy - 2);
  ctx.lineTo(hx + 38 * s, hy - 2);
  ctx.lineTo(hx + 6 * s, hy - 10);
  ctx.lineTo(hx - 20 * s, hy - 2);
  ctx.quadraticCurveTo(hx - 44 * s, hy - 74 * s, hx - 28 * s, hy - 142 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.moveTo(hx - 10 * s, hy - 132 * s);
  ctx.lineTo(hx - 20 * s, hy - 6);
  ctx.moveTo(hx + 16 * s, hy - 130 * s);
  ctx.lineTo(hx + 26 * s, hy - 6);
  ctx.stroke();

  // chest harness catching the light
  ctx.fillStyle = '#7a5634';
  ctx.beginPath();
  ctx.moveTo(hx - 18 * s, hy - 140 * s);
  ctx.lineTo(hx + 20 * s, hy - 140 * s);
  ctx.lineTo(hx + 14 * s, hy - 70 * s);
  ctx.lineTo(hx - 14 * s, hy - 70 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#241810';
  ctx.fillRect(hx - 16 * s, hy - 80 * s, 32 * s, 9 * s);

  // the arm that holds the lantern out to the side
  ctx.strokeStyle = '#7a5634';
  ctx.lineWidth = 13 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx + 18 * s, hy - 134 * s);
  ctx.lineTo(hx + 44 * s, hy - 126 * s);
  ctx.lineTo(lx - 6 * s, ly - 22 * s);
  ctx.stroke();
  ctx.strokeStyle = '#3c2a18';
  ctx.beginPath();
  ctx.moveTo(hx - 18 * s, hy - 132 * s);
  ctx.lineTo(hx - 36 * s, hy - 92 * s);
  ctx.stroke();

  // shoulder cape, so the silhouette has a shoulder line and not just a cone
  ctx.fillStyle = '#3a2818';
  ctx.beginPath();
  ctx.moveTo(hx - 34 * s, hy - 150 * s);
  ctx.lineTo(hx + 34 * s, hy - 150 * s);
  ctx.lineTo(hx + 44 * s, hy - 106 * s);
  ctx.lineTo(hx - 44 * s, hy - 106 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,136,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hx + 34 * s, hy - 150 * s);
  ctx.lineTo(hx + 44 * s, hy - 106 * s);
  ctx.stroke();

  // hood: a pointed cowl, face turned toward the lantern it carries
  ctx.fillStyle = '#170f08';
  ctx.beginPath();
  ctx.moveTo(hx - 30 * s, hy - 140 * s);
  ctx.quadraticCurveTo(hx - 28 * s, hy - 184 * s, hx + 2 * s, hy - 190 * s);
  ctx.quadraticCurveTo(hx + 32 * s, hy - 182 * s, hx + 31 * s, hy - 146 * s);
  ctx.lineTo(hx + 26 * s, hy - 124 * s);
  ctx.lineTo(hx - 26 * s, hy - 124 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,204,138,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hx + 2 * s, hy - 190 * s);
  ctx.quadraticCurveTo(hx + 32 * s, hy - 182 * s, hx + 31 * s, hy - 146 * s);
  ctx.stroke();
  // the face inside the cowl
  ctx.fillStyle = '#0a0705';
  ctx.beginPath();
  ctx.ellipse(hx + 9 * s, hy - 155 * s, 13 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7e5430';
  ctx.beginPath();
  ctx.ellipse(hx + 11 * s, hy - 154 * s, 6 * s, 8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241409';
  ctx.beginPath();
  ctx.ellipse(hx + 14 * s, hy - 155 * s, 2.4 * s, 3.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // scarf tail
  ctx.fillStyle = 'rgba(150,44,32,0.95)';
  ctx.beginPath();
  ctx.moveTo(hx - 6 * s, hy - 136 * s);
  ctx.quadraticCurveTo(hx - 34 * s, hy - 122 * s + Math.sin(t * 3) * 4, hx - 28 * s, hy - 98 * s);
  ctx.lineTo(hx - 14 * s, hy - 110 * s);
  ctx.closePath();
  ctx.fill();

  // rim light: warm from the lantern, cold from the dark behind
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,204,138,0.8)';
  ctx.beginPath();
  ctx.moveTo(hx + 28 * s, hy - 140 * s);
  ctx.quadraticCurveTo(hx + 46 * s, hy - 72 * s, hx + 38 * s, hy - 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(124,160,204,0.7)';
  ctx.beginPath();
  ctx.moveTo(hx - 28 * s, hy - 140 * s);
  ctx.quadraticCurveTo(hx - 44 * s, hy - 74 * s, hx - 38 * s, hy - 2);
  ctx.stroke();

  ctx.strokeStyle = '#7a5634';
  ctx.lineWidth = 12 * s;
  ctx.beginPath();
  ctx.moveTo(hx + 44 * s, hy - 126 * s);
  ctx.lineTo(lx - 4 * s, ly - 22 * s);
  ctx.stroke();
  ctx.strokeStyle = '#d8a866';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(lx, ly - 16 * s, 10 * s, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#241a10';
  ctx.beginPath();
  ctx.moveTo(lx - 15 * s, ly - 8 * s);
  ctx.lineTo(lx + 15 * s, ly - 8 * s);
  ctx.lineTo(lx + 12 * s, ly + 30 * s);
  ctx.lineTo(lx - 12 * s, ly + 30 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff6dc';
  ctx.beginPath();
  ctx.moveTo(lx - 10 * s, ly - 4 * s);
  ctx.lineTo(lx + 10 * s, ly - 4 * s);
  ctx.lineTo(lx + 8 * s, ly + 26 * s);
  ctx.lineTo(lx - 8 * s, ly + 26 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d8a866';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(lx, ly - 7 * s);
  ctx.lineTo(lx, ly + 26 * s);
  ctx.stroke();
}

function drawFoe(ctx, layout, state, t) {
  const foe = layout.foe;
  if (!foe) return;
  const kind = state.foe.kind;
  const { x, y } = foe;
  const h = foe.h;
  const tint = kind.tint;
  const pulse = Math.sin(t * 2.6) * 2;
  contactShadow(ctx, x, y, h * 0.46, h * 0.1, -16);

  ctx.save();
  if (state.anim.foeHit > 0) ctx.translate(Math.sin(t * 60) * 3, 0);
  const body = shade(tint, 0.52, 0.03);
  const rim = 'rgba(255,196,130,0.8)';
  const coolRim = 'rgba(110,146,190,0.65)';
  const outline = 'rgba(0,0,0,0.6)';

  const shape = kind.shape;
  if (shape === 'blob') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.42, h * 0.46, h * 0.42 + pulse * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = rim;
    ctx.beginPath();
    ctx.arc(x, y - h * 0.44, h * 0.44, -0.9, 0.9);
    ctx.stroke();
    ctx.fillStyle = '#0a0806';
    ctx.beginPath();
    ctx.arc(x + h * 0.16, y - h * 0.54, h * 0.06, 0, Math.PI * 2);
    ctx.arc(x - h * 0.04, y - h * 0.54, h * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd89b';
    ctx.beginPath();
    ctx.arc(x + h * 0.17, y - h * 0.55, 1.8, 0, Math.PI * 2);
    ctx.arc(x - h * 0.03, y - h * 0.55, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'quad') {
    ctx.strokeStyle = '#0b0908';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i += 1) {
      const lx = x - h * 0.3 + i * h * 0.2;
      ctx.beginPath();
      ctx.moveTo(lx, y - h * 0.36);
      ctx.lineTo(lx + (i % 2 ? 6 : -6), y);
      ctx.stroke();
    }
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.44, h * 0.42, h * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + h * 0.34, y - h * 0.5, h * 0.18, h * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - h * 0.4, y - h * 0.56);
    ctx.quadraticCurveTo(x, y - h * 0.74, x + h * 0.46, y - h * 0.56);
    ctx.stroke();
    ctx.fillStyle = '#ffd89b';
    ctx.beginPath();
    ctx.arc(x + h * 0.4, y - h * 0.54, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'insect' || shape === 'crab') {
    ctx.strokeStyle = '#0b0908';
    ctx.lineWidth = 4;
    const legs = shape === 'crab' ? 4 : 6;
    for (let i = 0; i < legs; i += 1) {
      const side = i % 2 ? 1 : -1;
      const lx = x + side * h * 0.22;
      const spread = h * (0.3 + i * 0.07);
      ctx.beginPath();
      ctx.moveTo(lx, y - h * 0.44);
      ctx.lineTo(lx + side * spread * 0.7, y - h * 0.22);
      ctx.lineTo(lx + side * spread, y);
      ctx.stroke();
    }
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.5, h * 0.4, h * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = rim;
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.54, h * 0.38, h * 0.26, 0, -2.6, -0.4);
    ctx.stroke();
    if (shape === 'crab') {
      for (const side of [-1, 1]) {
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.ellipse(x + side * h * 0.46, y - h * 0.62, h * 0.16, h * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = outline;
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = 'rgba(255,214,150,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 6, y - h * 0.78);
      ctx.lineTo(x - 18, y - h);
      ctx.moveTo(x + 6, y - h * 0.78);
      ctx.lineTo(x + 18, y - h);
      ctx.stroke();
      ctx.fillStyle = '#ffd89b';
      ctx.beginPath();
      ctx.arc(x - 5, y - h * 0.6, 2, 0, Math.PI * 2);
      ctx.arc(x + 5, y - h * 0.6, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (shape === 'hood') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.quadraticCurveTo(x + h * 0.42, y - h * 0.6, x + h * 0.36, y);
    ctx.lineTo(x - h * 0.36, y);
    ctx.quadraticCurveTo(x - h * 0.42, y - h * 0.6, x, y - h);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
    const robeFall = ctx.createLinearGradient(0, y - h * 0.7, 0, y);
    robeFall.addColorStop(0, 'rgba(0,0,0,0)');
    robeFall.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = robeFall;
    ctx.fill();
    ctx.fillStyle = '#04050a';
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.72, h * 0.15, h * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + h * 0.1, y - h * 0.98);
    ctx.quadraticCurveTo(x + h * 0.4, y - h * 0.55, x + h * 0.34, y);
    ctx.stroke();
  } else if (shape === 'wing') {
    const flap = Math.sin(t * 9) * 0.12;
    ctx.fillStyle = rgba(rgb(tint).map((c) => Math.round(c * 0.7)), 1);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + side * h * 0.1, y - h * 0.66);
      ctx.lineTo(x + side * h * (0.66 + flap), y - h * 0.94);
      ctx.lineTo(x + side * h * 0.52, y - h * 0.46);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,196,130,0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.54, h * 0.2, h * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.fillStyle = '#ffd89b';
    ctx.beginPath();
    ctx.arc(x - 5, y - h * 0.64, 2, 0, Math.PI * 2);
    ctx.arc(x + 5, y - h * 0.64, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'serp') {
    ctx.strokeStyle = body;
    ctx.lineWidth = h * 0.22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - h * 0.36, y);
    ctx.bezierCurveTo(x - h * 0.2, y - h * 0.5, x + h * 0.3, y - h * 0.2, x + h * 0.2, y - h * 0.72);
    ctx.stroke();
    ctx.strokeStyle = coolRim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - h * 0.36, y - h * 0.04);
    ctx.bezierCurveTo(x - h * 0.2, y - h * 0.54, x + h * 0.3, y - h * 0.24, x + h * 0.2, y - h * 0.76);
    ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(x + h * 0.2, y - h * 0.8, h * 0.2, h * 0.13, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffd89b';
    ctx.beginPath();
    ctx.arc(x + h * 0.3, y - h * 0.84, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // tall: hunched, heavy, head on a thick neck, warm rim on the lantern side
    ctx.strokeStyle = '#0b0908';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - h * 0.26, y - h * 0.56);
    ctx.lineTo(x - h * 0.54, y - h * 0.2);
    ctx.moveTo(x + h * 0.26, y - h * 0.56);
    ctx.lineTo(x + h * 0.54, y - h * 0.24);
    ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(x - h * 0.3, y);
    ctx.lineTo(x - h * 0.26, y - h * 0.58);
    ctx.lineTo(x - h * 0.4, y - h * 0.72);
    ctx.quadraticCurveTo(x, y - h * 0.82, x + h * 0.4, y - h * 0.72);
    ctx.lineTo(x + h * 0.26, y - h * 0.58);
    ctx.lineTo(x + h * 0.3, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
    // a dark fall from chest to hem, so the body is not one flat fill
    const bodyFall = ctx.createLinearGradient(0, y - h * 0.8, 0, y);
    bodyFall.addColorStop(0, 'rgba(0,0,0,0)');
    bodyFall.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = bodyFall;
    ctx.fill();
    // head
    ctx.beginPath();
    ctx.ellipse(x + h * 0.02, y - h * 0.84, h * 0.16, h * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + h * 0.16, y - h * 0.86);
    ctx.lineTo(x + h * 0.3, y - h * 0.7);
    ctx.lineTo(x + h * 0.26, y);
    ctx.stroke();
    ctx.strokeStyle = coolRim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - h * 0.14, y - h * 0.88);
    ctx.lineTo(x - h * 0.3, y - h * 0.68);
    ctx.stroke();
    ctx.fillStyle = '#ffd89b';
    ctx.beginPath();
    ctx.arc(x - h * 0.03, y - h * 0.85, 3.4, 0, Math.PI * 2);
    ctx.arc(x + h * 0.08, y - h * 0.85, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // a jaw of teeth and the cleaver it drags
    ctx.fillStyle = '#d8cbb2';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - h * 0.08 + i * h * 0.05, y - h * 0.8);
      ctx.lineTo(x - h * 0.06 + i * h * 0.05, y - h * 0.75);
      ctx.lineTo(x - h * 0.1 + i * h * 0.05, y - h * 0.75);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#120d0a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + h * 0.26, y - h * 0.52);
    ctx.lineTo(x + h * 0.56, y - h * 0.12);
    ctx.stroke();
    ctx.fillStyle = '#2a2a32';
    ctx.beginPath();
    ctx.moveTo(x + h * 0.52, y - h * 0.16);
    ctx.lineTo(x + h * 0.74, y - h * 0.2);
    ctx.lineTo(x + h * 0.68, y + h * 0.06);
    ctx.lineTo(x + h * 0.46, y + h * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,176,90,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (state.anim.foeHit > 0) {
    ctx.fillStyle = `rgba(255,240,210,${state.anim.foeHit})`;
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.5, h * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ---------- darkness and light ---------- */

function applyDarkness(ctx, layout, light) {
  const { x, y } = layout.lantern;
  const r = WIDTH * light;
  const g = ctx.createRadialGradient(x, y, r * 0.06, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(222,214,204,1)');
  g.addColorStop(0.68, 'rgba(142,140,146,1)');
  g.addColorStop(0.88, 'rgba(52,58,74,1)');
  g.addColorStop(1, 'rgba(14,18,28,1)');
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.restore();
}

/** The lantern's shaft on the floor: the cone that makes the light a body, not a glow. */
function drawLanternShaft(ctx, layout, t) {
  const { x, y } = layout.lantern;
  const breathe = 0.85 + Math.sin(t * 1.3) * 0.1;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(x, y, x, HEIGHT + 40);
  g.addColorStop(0, `rgba(255,198,120,${0.2 * breathe})`);
  g.addColorStop(0.55, `rgba(255,166,80,${0.1 * breathe})`);
  g.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 14, y);
  ctx.lineTo(x + 14, y);
  ctx.lineTo(x + 230, HEIGHT + 40);
  ctx.lineTo(x - 230, HEIGHT + 40);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLanternLight(ctx, layout, t) {
  const { x, y } = layout.lantern;
  const flick = 0.94 + Math.sin(t * 7.3) * 0.03 + Math.sin(t * 3.1) * 0.03;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, x, y, 76 * flick, 'rgba(255,214,150,0.42)', 'rgba(255,159,46,0)');
  glow(ctx, x, y, 360 * flick, 'rgba(255,170,80,0.12)', 'rgba(255,120,40,0)');
  ctx.restore();
}

/** A local wash on each near door: the sconce it keeps lights its own leaf and frame. */
function drawDoorLight(ctx, state, layout) {
  for (const d of layout.doors) {
    if (!d.near) continue;
    const door = state.doors[d.index];
    if (!door) continue;
    const warm = door.water ? 'rgba(64,168,186,' : 'rgba(255,172,92,';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(d.x, d.y - d.h * 0.5, 24, d.x, d.y - d.h * 0.5, d.w * 1.5);
    g.addColorStop(0, `${warm}0.26)`);
    g.addColorStop(0.6, `${warm}0.09)`);
    g.addColorStop(1, `${warm}0)`);
    ctx.fillStyle = g;
    ctx.fillRect(d.x - d.w * 1.5, d.y - d.h - 60, d.w * 3, d.h + 120);
    ctx.restore();
  }
}

/** Each door keeps its own sconce, so a price can always be read in the dark it charges for. */
function drawSconces(ctx, state, layout, t) {
  for (const d of layout.doors) {
    if (!d.near) continue;
    const door = state.doors[d.index];
    if (!door) continue;
    const fx = d.x - d.w / 2 - 6;
    const fy = d.y - d.h + 30;
    const flick = 0.9 + Math.sin(t * 5 + d.index) * 0.08;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, fx, fy, 150 * flick, door.water ? 'rgba(70,170,190,0.24)' : 'rgba(255,176,90,0.24)', 'rgba(0,0,0,0)');
    glow(ctx, fx, fy, 34 * flick, 'rgba(255,226,170,0.85)', 'rgba(255,150,60,0)');
    ctx.restore();
    // iron bracket
    ctx.fillStyle = '#241c14';
    ctx.fillRect(fx - 5, fy - 2, 10, 16);
    ctx.fillStyle = '#ffe6b0';
    ctx.beginPath();
    ctx.ellipse(fx, fy - 4, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ---------- in-world signage, drawn after the darkness so it stays legible ---------- */

function pricePlaque(ctx, x, y, w, h, main, sub, opts = {}) {
  const { hot = false, struck = false, small = false } = opts;
  ctx.save();
  ctx.fillStyle = hot ? 'rgba(40,24,12,0.96)' : 'rgba(14,11,9,0.92)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = hot ? 'rgba(255,214,150,1)' : 'rgba(255,176,90,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // bolts, so the plate reads as bolted to the stone
  ctx.fillStyle = 'rgba(180,150,110,0.7)';
  ctx.fillRect(x - w / 2 + 5, y + 5, 4, 4);
  ctx.fillRect(x + w / 2 - 9, y + 5, 4, 4);
  ctx.textAlign = 'center';
  ctx.font = `700 ${small ? 13 : 12}px ${FONT.sans}`;
  ctx.fillStyle = 'rgba(255,206,140,0.9)';
  ctx.fillText(sub, x, y + (small ? 17 : 17));
  ctx.font = `800 ${small ? 26 : 46}px ${FONT.sans}`;
  ctx.fillStyle = '#ffd89b';
  ctx.fillText(main, x, y + (small ? 41 : 58));
  if (struck) {
    ctx.strokeStyle = 'rgba(224,68,47,1)';
    ctx.lineWidth = 4;
    const tw = ctx.measureText(main).width;
    ctx.beginPath();
    ctx.moveTo(x - tw / 2 - 6, y + h / 2 + 2);
    ctx.lineTo(x + tw / 2 + 6, y + h / 2 + 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDoorSigns(ctx, state, layout) {
  for (const d of layout.doors) {
    const door = state.doors[d.index];
    if (!door) continue;
    const price = priceOf(state, door);
    const base = DOOR[door.type];
    if (d.near) {
      const main = price.hp > 0 ? `−${price.hp} HP` : `−${price.cost}`;
      const sub = base.label;
      pricePlaque(ctx, d.x, d.y - d.h - 30, 164, 74, main, sub, { hot: state.selected === d.index });
      if (price.cost !== base.cost || price.hp !== base.hp) {
        // a relic bent this price: the old number is still bolted inside the arch, struck through
        const was = base.hp > 0 ? `−${base.hp} HP` : `−${base.cost}`;
        pricePlaque(ctx, d.x, d.y - d.h + 56, 96, 44, was, 'WAS', { struck: true, small: true });
      }
    } else if (d.tunnel === 0) {
      const main = price.hp > 0 ? `−${price.hp} HP` : `−${price.cost}`;
      pricePlaque(ctx, d.x + 54, d.y - d.h + 58, 92, 46, main, base.short, { small: true, hot: state.selected === d.index });
    }
  }
}

function drawFoeTag(ctx, layout, state) {
  const foe = layout.foe;
  if (!foe) return;
  const { x, y } = foe;
  const tagY = y - foe.h - 6;
  const intent = state.foe.intent;
  const isDrain = intent.kind === 'drain';
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `800 16px ${FONT.sans}`;
  const name = state.foe.name;
  const w = Math.max(158, ctx.measureText(name).width + 32);
  ctx.fillStyle = 'rgba(10,9,10,0.94)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, tagY - 48, w, 50, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(224,68,47,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#f4ead6';
  ctx.fillText(name, x, tagY - 29);
  const pipW = 12;
  const total = state.foe.maxHp * pipW + (state.foe.maxHp - 1) * 3;
  for (let i = 0; i < state.foe.maxHp; i += 1) {
    const px = x - total / 2 + i * (pipW + 3);
    ctx.fillStyle = i < state.foe.hp ? '#e0442f' : 'rgba(224,68,47,0.2)';
    ctx.fillRect(px, tagY - 19, pipW, 8);
  }
  // intent band: the move is telegraphed before the player commits
  ctx.font = `800 14px ${FONT.sans}`;
  const iw = ctx.measureText(intent.text).width + 36;
  ctx.fillStyle = isDrain ? 'rgba(66,38,8,0.96)' : 'rgba(64,14,10,0.96)';
  ctx.beginPath();
  ctx.roundRect(x - iw / 2, tagY + 6, iw, 30, 4);
  ctx.fill();
  ctx.strokeStyle = isDrain ? '#ff9f2e' : '#e0442f';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = isDrain ? '#ffc478' : '#ffb3a4';
  ctx.textAlign = 'left';
  const ix = x - iw / 2 + 13;
  ctx.beginPath();
  if (isDrain) {
    ctx.arc(ix, tagY + 20, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.moveTo(ix - 5, tagY + 13);
    ctx.lineTo(ix + 6, tagY + 21);
    ctx.lineTo(ix - 5, tagY + 28);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillText(intent.text, ix + 12, tagY + 25);
  ctx.restore();
}

/** The Warden carries its own fire, so it is visible in the small world your saved light buys. */
function drawWardenEmber(ctx, layout, t) {
  const b = layout.bossBox;
  if (!b) return;
  const flick = 0.88 + Math.sin(t * 8.1) * 0.06 + Math.sin(t * 3.3) * 0.05;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, b.x - 36, b.y - 176, 200 * flick, 'rgba(255,110,36,0.24)', 'rgba(255,50,20,0)');
  glow(ctx, b.x - 106, b.y - 132, 96 * flick, 'rgba(255,140,50,0.4)', 'rgba(255,60,20,0)');
  glow(ctx, b.x, b.y - 296, 52 * flick, 'rgba(255,120,40,0.5)', 'rgba(255,50,20,0)');
  ctx.restore();
  // a brand burning in the off hand
  ctx.fillStyle = '#1a120c';
  ctx.fillRect(b.x - 112, b.y - 150, 10, 40);
  ctx.fillStyle = '#ffd89b';
  ctx.beginPath();
  ctx.ellipse(b.x - 107, b.y - 154, 7, 13 + Math.sin(t * 9) * 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBossSigns(ctx, state, layout) {
  const boss = state.boss;
  if (!boss || !layout.bossBox) return;
  const { x } = layout.bossBox;
  const y = 26;
  const w = 560;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,6,6,0.92)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y, w, 76, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,106,31,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = `800 28px ${FONT.serif}`;
  ctx.fillStyle = '#ffd89b';
  ctx.fillText('THE WARDEN', x, y + 32);
  const bw = w - 44;
  ctx.fillStyle = 'rgba(224,68,47,0.16)';
  ctx.fillRect(x - bw / 2, y + 42, bw, 16);
  ctx.fillStyle = '#e0442f';
  ctx.fillRect(x - bw / 2, y + 42, bw * (boss.hp / boss.maxHp), 16);
  ctx.strokeStyle = 'rgba(255,176,90,0.9)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - bw / 2, y + 42, bw, 16);
  ctx.font = `700 13px ${FONT.sans}`;
  ctx.fillStyle = '#f4ead6';
  ctx.fillText(`${boss.hp} / ${boss.maxHp} HP  ·  ${boss.intent.text}`, x, y + 72);
  ctx.restore();
}

/* ---------- foreground ---------- */

function drawForeground(ctx, t) {
  ctx.fillStyle = '#04050a';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(64, 0);
  ctx.lineTo(44, 130);
  ctx.lineTo(72, 268);
  ctx.lineTo(50, 430);
  ctx.lineTo(84, HEIGHT);
  ctx.lineTo(0, HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(WIDTH, 0);
  ctx.lineTo(WIDTH - 60, 0);
  ctx.lineTo(WIDTH - 40, 150);
  ctx.lineTo(WIDTH - 68, 310);
  ctx.lineTo(WIDTH - 46, 470);
  ctx.lineTo(WIDTH - 78, HEIGHT);
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,156,200,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(44, 130);
  ctx.lineTo(72, 268);
  ctx.lineTo(50, 430);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(WIDTH - 40, 150);
  ctx.lineTo(WIDTH - 68, 310);
  ctx.lineTo(WIDTH - 46, 470);
  ctx.stroke();

  ctx.fillStyle = '#06070a';
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT);
  for (let i = 0; i <= 24; i += 1) {
    const x = i * (WIDTH / 24);
    const h = 12 + Math.sin(i * 2.3) * 10 + (i % 3) * 4;
    ctx.lineTo(x, HEIGHT - h);
  }
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(255,176,90,${0.1 + Math.sin(t * 1.6) * 0.02})`;
  ctx.fillRect(0, HEIGHT - 3, WIDTH, 2);
}

function drawDust(ctx, layout, t, count = 14) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i += 1) {
    const seed = i * 12.9898;
    const px = layout.lantern.x + Math.sin(t * 0.5 + seed) * (60 + (i % 5) * 26);
    const py = layout.lantern.y - 40 + Math.cos(t * 0.4 + seed * 1.3) * (40 + (i % 4) * 18);
    const a = 0.25 + 0.2 * Math.sin(t * 3 + i);
    ctx.fillStyle = `rgba(255,214,150,${Math.max(0.05, a)})`;
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.restore();
}

/* ---------- entry ---------- */

function drawScene(ctx, state, t) {
  const layout = layoutFor(state);
  const light = state.phase === 'dead'
    ? 0.07
    : state.phase === 'boss'
      ? 0.15 + 0.25 * Math.pow(Math.max(0, Math.min(1, state.light / 60)), 0.7)
      : 0.42 + (state.relics.some((r) => r.effect === 'radius') ? 0.08 : 0);
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = PALETTE.void;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  drawWall(ctx, t);
  drawTunnel(ctx, state, layout, t);
  drawFloor(ctx, layout, light);
  drawStoneTexture(ctx);

  if (state.phase === 'boss') {
    drawBossArenaBack(ctx, layout, t);
    drawHero(ctx, layout, state, t);
  } else {
    for (const d of layout.doors) {
      if (d.near) drawDoorFrame(ctx, d, state.doors[d.index], state.selected === d.index, t);
    }
    drawFoe(ctx, layout, state, t);
    drawHero(ctx, layout, state, t);
  }

  applyDarkness(ctx, layout, light);
  if (state.phase !== 'boss') {
    drawSconces(ctx, state, layout, t);
    drawDoorLight(ctx, state, layout);
  }
  drawLanternLight(ctx, layout, t);
  drawLanternShaft(ctx, layout, t);
  if (state.phase === 'boss') {
    // the Warden carries its own fire: it stays visible in the small world your saved light buys
    drawWarden(ctx, state, layout, t);
    drawWardenEmber(ctx, layout, t);
  }

  if (state.phase === 'boss') {
    drawBossSigns(ctx, state, layout);
  } else {
    drawDoorSigns(ctx, state, layout);
    drawFoeTag(ctx, layout, state);
  }
  drawDust(ctx, layout, t);
  drawForeground(ctx, t);
  return layout;
}

function drawBossArenaBack(ctx, layout, t) {
  // the vault behind the Warden: pillars, a brazier and its smoke, all out of the lantern's reach
  for (const px of [470, 790, 900]) {
    ctx.fillStyle = 'rgba(34,32,38,0.9)';
    ctx.fillRect(px, 120, 46, HORIZON + 60);
    ctx.fillStyle = 'rgba(18,18,22,0.9)';
    ctx.fillRect(px + 8, 120, 8, HORIZON + 60);
  }
  ctx.fillStyle = 'rgba(60,44,30,0.8)';
  ctx.fillRect(556, 292, 70, 30);
  ctx.fillStyle = 'rgba(140,70,26,0.7)';
  ctx.fillRect(566, 284, 50, 12);
  ctx.fillStyle = 'rgba(255,140,50,0.35)';
  ctx.beginPath();
  ctx.ellipse(591, 284, 18, 8 + Math.sin(t * 6) * 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawWarden(ctx, state, layout, t) {
  const b = layout.bossBox;
  contactShadow(ctx, b.x, b.y, 150, 30, -30);
  const bob = Math.sin(t * 1.1) * 4;
  ctx.save();
  if (state.anim.foeHit > 0) ctx.translate(Math.sin(t * 70) * 5, 0);
  // legs under the robe
  ctx.fillStyle = '#1a120d';
  ctx.fillRect(b.x - 66, b.y - 150, 42, 150);
  ctx.fillRect(b.x + 24, b.y - 150, 42, 150);
  // robe: heavy, torn at the hem, lit by the brand it carries
  const robe = ctx.createLinearGradient(b.x - 110, 0, b.x + 110, 0);
  robe.addColorStop(0, '#6e4220');
  robe.addColorStop(0.42, '#3a2211');
  robe.addColorStop(1, '#120a06');
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(b.x - 74, b.y - 6);
  ctx.lineTo(b.x - 62, b.y - 216 + bob);
  ctx.lineTo(b.x - 40, b.y - 258 + bob);
  ctx.lineTo(b.x + 40, b.y - 258 + bob);
  ctx.lineTo(b.x + 62, b.y - 216 + bob);
  ctx.lineTo(b.x + 74, b.y - 6);
  ctx.lineTo(b.x + 44, b.y - 16);
  ctx.lineTo(b.x + 18, b.y - 2);
  ctx.lineTo(b.x - 12, b.y - 14);
  ctx.lineTo(b.x - 42, b.y - 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // iron mantle across the shoulders
  ctx.fillStyle = '#1e1e26';
  ctx.beginPath();
  ctx.moveTo(b.x - 78, b.y - 214 + bob);
  ctx.lineTo(b.x - 52, b.y - 268 + bob);
  ctx.lineTo(b.x + 52, b.y - 268 + bob);
  ctx.lineTo(b.x + 78, b.y - 214 + bob);
  ctx.lineTo(b.x + 52, b.y - 236 + bob);
  ctx.lineTo(b.x - 52, b.y - 236 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.stroke();
  ctx.fillStyle = '#2c2c36';
  ctx.beginPath();
  ctx.moveTo(b.x - 52, b.y - 268 + bob);
  ctx.lineTo(b.x + 52, b.y - 268 + bob);
  ctx.lineTo(b.x + 44, b.y - 250 + bob);
  ctx.lineTo(b.x - 44, b.y - 250 + bob);
  ctx.closePath();
  ctx.fill();
  // neck and horned helm
  ctx.fillStyle = '#3a2a1e';
  ctx.fillRect(b.x - 18, b.y - 296 + bob, 36, 30);
  ctx.beginPath();
  ctx.moveTo(b.x - 34, b.y - 300 + bob);
  ctx.quadraticCurveTo(b.x, b.y - 366 + bob, b.x + 34, b.y - 300 + bob);
  ctx.lineTo(b.x + 30, b.y - 288 + bob);
  ctx.lineTo(b.x - 30, b.y - 288 + bob);
  ctx.closePath();
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(b.x + side * 30, b.y - 316 + bob);
    ctx.lineTo(b.x + side * 76, b.y - 378 + bob);
    ctx.lineTo(b.x + side * 40, b.y - 322 + bob);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,106,31,1)';
  ctx.fillRect(b.x - 22, b.y - 312 + bob, 16, 6);
  ctx.fillRect(b.x + 6, b.y - 312 + bob, 16, 6);
  // arms and the raised cleaver
  ctx.strokeStyle = '#4a2e1c';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(b.x - 62, b.y - 226 + bob);
  ctx.lineTo(b.x - 120, b.y - 140 + bob);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(b.x + 62, b.y - 226 + bob);
  ctx.lineTo(b.x + 118, b.y - 196 + bob);
  ctx.stroke();
  ctx.fillStyle = '#26262e';
  ctx.beginPath();
  ctx.moveTo(b.x + 118, b.y - 262 + bob);
  ctx.lineTo(b.x + 186, b.y - 226 + bob);
  ctx.lineTo(b.x + 158, b.y - 112 + bob);
  ctx.lineTo(b.x + 106, b.y - 146 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,90,0.95)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,120,50,0.5)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(b.x + 186, b.y - 226 + bob);
  ctx.lineTo(b.x + 158, b.y - 112 + bob);
  ctx.stroke();
  // the chain of embers it wears down its front
  for (let i = 0; i < 5; i += 1) {
    const ey = b.y - 200 + i * 32 + bob;
    const flick2 = 0.6 + Math.sin(t * 4 + i) * 0.3;
    ctx.fillStyle = `rgba(255,140,50,${0.5 + flick2 * 0.4})`;
    ctx.beginPath();
    ctx.moveTo(b.x - 10, ey);
    ctx.lineTo(b.x, ey - 10);
    ctx.lineTo(b.x + 10, ey);
    ctx.lineTo(b.x, ey + 10);
    ctx.closePath();
    ctx.fill();
  }
  // rims: warm from its own brand, cold from the dark behind
  ctx.strokeStyle = 'rgba(255,196,130,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(b.x + 52, b.y - 258 + bob);
  ctx.lineTo(b.x + 62, b.y - 216 + bob);
  ctx.lineTo(b.x + 74, b.y - 6);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,156,200,0.6)';
  ctx.beginPath();
  ctx.moveTo(b.x - 52, b.y - 258 + bob);
  ctx.lineTo(b.x - 62, b.y - 216 + bob);
  ctx.lineTo(b.x - 74, b.y - 6);
  ctx.stroke();
  ctx.restore();
}
