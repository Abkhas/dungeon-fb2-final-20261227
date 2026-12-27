// The HUD lives on its own 2D canvas above the shader pass, so no grade, vignette or grain ever
// touches a number. Every figure printed here comes from config.js or from the run state.
const MAP_CELL = 8;
const MAP_GAP = 2;

function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(6,7,10,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,90,0.2)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function label(ctx, text, x, y, size, color = PALETTE.muted, weight = 700, font = FONT.sans) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawMinimap(ctx, state) {
  const w = CHAMBERS_PER_DEPTH * (MAP_CELL + MAP_GAP) - MAP_GAP;
  const h = DEPTHS * (MAP_CELL + MAP_GAP) - MAP_GAP;
  const x = WIDTH - w - 26;
  const y = 34;
  panel(ctx, x - 9, y - 22, w + 18, h + 48, 0.55);
  label(ctx, 'MAP', x, y - 7, 10, PALETTE.muted);
  for (let d = 0; d < DEPTHS; d += 1) {
    for (let c = 0; c < CHAMBERS_PER_DEPTH; c += 1) {
      const i = d * CHAMBERS_PER_DEPTH + c;
      const cx = x + c * (MAP_CELL + MAP_GAP);
      const cy = y + d * (MAP_CELL + MAP_GAP);
      const current = i === (state.depth - 1) * CHAMBERS_PER_DEPTH + state.chamber - 1;
      ctx.fillStyle = current ? '#ffd89b' : state.visited[i] ? 'rgba(255,159,46,0.42)' : 'rgba(70,60,48,0.28)';
      ctx.fillRect(cx, cy, MAP_CELL, MAP_CELL);
      if (current) {
        ctx.strokeStyle = '#ff6a1f';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 2, cy - 2, MAP_CELL + 4, MAP_CELL + 4);
      }
    }
  }
  label(ctx, `${exploredCount(state)} / ${CHAMBERS} SEEN`, x, y + h + 18, 12, 'rgba(244,234,214,0.9)');
}

function drawLight(ctx, state) {
  const x = WIDTH - 40;
  panel(ctx, WIDTH - 232, 512, 208, 104, 0.55);
  ctx.textAlign = 'right';
  label(ctx, 'LIGHT LEFT', x, 534, 12, PALETTE.muted);
  const low = state.light <= 12;
  const flick = low ? 0.82 + Math.sin(state.anim.t * 9) * 0.18 : 1;
  ctx.save();
  ctx.shadowColor = 'rgba(255,159,46,0.6)';
  ctx.shadowBlur = 24;
  ctx.font = `800 70px ${FONT.sans}`;
  ctx.fillStyle = low ? `rgba(255,${Math.round(110 + 70 * flick)},60,1)` : '#ffd89b';
  ctx.fillText(String(state.light), x, 594);
  ctx.restore();
  // the dark is spending it while you stand here
  const bw = 168;
  const t = state.drainTimer / (state.phase === 'boss' ? BOSS_DRAIN_SECONDS : DRAIN_SECONDS);
  ctx.fillStyle = 'rgba(255,159,46,0.22)';
  ctx.fillRect(x - bw, 602, bw, 6);
  ctx.fillStyle = '#ff9f2e';
  ctx.fillRect(x - bw, 602, bw * (1 - t), 6);
  label(ctx, 'THE DARK SPENDS 1 EACH', x, 612, 9, PALETTE.muted);
  ctx.textAlign = 'left';
}

function drawVitals(ctx, state) {
  const x = 30;
  const y = 570;
  panel(ctx, x - 12, 538, 300, 78, 0.58);
  label(ctx, 'HP', x, 556, 10, PALETTE.muted);
  for (let i = 0; i < state.maxHp; i += 1) {
    const px = x + i * 30;
    ctx.fillStyle = i < state.hp ? '#e0442f' : 'rgba(224,68,47,0.18)';
    ctx.beginPath();
    ctx.roundRect(px, 563, 24, 12, 3);
    ctx.fill();
  }
  label(ctx, 'RELICS', x, 604, 10, PALETTE.muted);
  if (state.relics.length === 0) {
    label(ctx, 'NONE YET', x + 52, 604, 10, 'rgba(154,143,126,0.6)');
  }
  state.relics.slice(-6).forEach((r, i) => {
    const cx = x + 52 + i * 26;
    ctx.fillStyle = 'rgba(142,240,192,0.16)';
    ctx.beginPath();
    ctx.roundRect(cx, 590, 20, 20, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(142,240,192,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = `800 12px ${FONT.sans}`;
    ctx.fillStyle = '#8ef0c0';
    ctx.fillText(r.effect.slice(0, 1).toUpperCase(), cx + 6, 605);
  });
  if (state.relics.length > 6) label(ctx, `+${state.relics.length - 6}`, x + 52 + 6 * 26, 605, 12, '#8ef0c0');
}

function drawDepth(ctx, state) {
  panel(ctx, 20, 20, 210, 58, 0.58);
  label(ctx, 'DEPTH', 34, 40, 10, PALETTE.muted);
  ctx.font = `800 22px ${FONT.sans}`;
  ctx.fillStyle = '#f4ead6';
  ctx.fillText(`${state.depth} / ${DEPTHS}`, 34, 67);
  label(ctx, 'CHAMBER', 128, 40, 10, PALETTE.muted);
  ctx.font = `800 22px ${FONT.sans}`;
  ctx.fillStyle = '#f4ead6';
  ctx.fillText(`${state.chamber} / ${CHAMBERS_PER_DEPTH}`, 128, 67);
}

function drawFooter(ctx) {
  ctx.fillStyle = 'rgba(6,7,10,0.72)';
  ctx.fillRect(0, HEIGHT - 20, WIDTH, 20);
  ctx.textAlign = 'center';
  label(ctx, COUNT_LINE.toUpperCase(), WIDTH / 2, HEIGHT - 6, 11, 'rgba(244,234,214,0.72)');
  ctx.textAlign = 'left';
}

function drawHints(ctx, state) {
  const x = 336;
  const y = 566;
  const hints = state.phase === 'boss' ? ['1  STRIKE', '2  FLARE −2 LIGHT'] : ['1  STRIKE', '2  FLARE −1', '← →  PICK A DOOR', 'ENTER  GO'];
  hints.forEach((h, i) => {
    label(ctx, h, x + (i % 2) * 146, y + Math.floor(i / 2) * 16, 10, 'rgba(244,234,214,0.5)');
  });
}

function drawToast(ctx, state) {
  if (state.anim.toast <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.anim.toast / 0.4);
  ctx.textAlign = 'center';
  ctx.font = `800 18px ${FONT.sans}`;
  const w = ctx.measureText(state.anim.toastText).width + 44;
  ctx.fillStyle = 'rgba(6,7,10,0.86)';
  ctx.beginPath();
  ctx.roundRect(WIDTH / 2 - w / 2, 114, w, 40, 4);
  ctx.fill();
  ctx.strokeStyle = state.anim.toastColor || PALETTE.warm;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = state.anim.toastColor || PALETTE.warm;
  ctx.fillText(state.anim.toastText, WIDTH / 2, 141);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawHud(ctx, state, screen) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  if (screen === 'title') {
    drawTitle(ctx, state);
    return;
  }
  drawDepth(ctx, state);
  drawMinimap(ctx, state);
  drawVitals(ctx, state);
  drawLight(ctx, state);
  drawFooter(ctx);
  drawHints(ctx, state);
  drawToast(ctx, state);
  if (screen === 'dead' || screen === 'won') drawEnd(ctx, state, screen);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(3,4,7,0.55)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = 'rgba(6,7,10,0.88)';
  ctx.beginPath();
  ctx.roundRect(78, 170, 868, 306, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,90,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  label(ctx, TITLE, 108, 238, 58, '#ffd89b', 800, FONT.serif);
  label(ctx, TAGLINE, 110, 278, 18, '#f4ead6', 700);
  label(ctx, COUNT_LINE.toUpperCase(), 110, 316, 14, '#ff9f2e', 700);
  label(ctx, 'IRON −1 LIGHT   ·   FLOODED −3, RELIC CHANCE   ·   CRACKED WALL −2 HP', 110, 350, 14, '#f4ead6', 700);
  label(ctx, `THE WARDEN WAITS AT DEPTH ${DEPTHS}, IN LIGHT YOU CANNOT REPLACE`, 110, 382, 13, 'rgba(244,234,214,0.72)', 600);
  label(ctx, 'PRESS SPACE OR CLICK TO DESCEND', 110, 434, 15, '#8ef0c0', 800);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state, screen) {
  ctx.fillStyle = 'rgba(3,4,7,0.72)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const x = 214;
  const w = 596;
  const y = 118;
  const h = 392;
  ctx.fillStyle = 'rgba(6,7,10,0.9)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = screen === 'won' ? 'rgba(142,240,192,0.6)' : 'rgba(255,106,31,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  if (screen === 'won') {
    label(ctx, 'THE WARDEN FALLS', WIDTH / 2, y + 62, 46, '#ffd89b', 800, FONT.serif);
    label(ctx, 'the lantern still burns', WIDTH / 2, y + 94, 15, '#8ef0c0', 700);
  } else {
    label(ctx, '0 LIGHT', WIDTH / 2, y + 66, 60, '#ff6a1f', 800, FONT.serif);
    label(ctx, state.cause === 'wounds' ? 'THE DARK KEEPS YOU' : 'THE LANTERN GUTTERS OUT', WIDTH / 2, y + 98, 15, '#f4ead6', 700);
  }
  const rows = [
    ['DEPTH REACHED', `${state.depth} / ${DEPTHS}`],
    ['CHAMBERS SEEN', `${exploredCount(state)} / ${CHAMBERS}`],
    ['DOORS OPENED', `${state.stats.doors} · ${state.stats.spent} LIGHT SPENT`],
    ['FOES FELLED', `${state.stats.foes}`],
    ['RELICS KEPT', `${state.relics.length} / ${RELIC_KINDS}`],
    ['ROUTES TAKEN', `${state.stats.doors} OF ${ROUTES.toLocaleString('en-US')}`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 142 + i * 32;
    ctx.textAlign = 'left';
    label(ctx, k, x + 52, ry, 13, 'rgba(154,143,126,0.9)');
    ctx.textAlign = 'right';
    label(ctx, v, x + w - 52, ry, 17, '#f4ead6', 800);
  });
  ctx.textAlign = 'center';
  label(ctx, 'PRESS R OR CLICK TO DESCEND AGAIN', WIDTH / 2, y + h - 26, 14, '#8ef0c0', 800);
  ctx.textAlign = 'left';
}

/** The cover must show the price on the doors it is about to charge for. */
const priceText = (state, door) => {
  const p = priceOf(state, door);
  return p.hp > 0 ? `−${p.hp} HP` : `−${p.cost}`;
};
