// Sunpatch Garden — all canvas drawing. Logical size 1280x800; main.js scales.
import { BED_COLS, BED_ROWS, CROPS, CROP_BY_ID, SEASONS, TOOLS } from './config.js';
import { STAGE, bedStage, gardenValue, score, season, seasonProgress } from './world.js';

export const LOGICAL_W = 1280;
export const LOGICAL_H = 800;

// One shared geometry for drawing AND hit-testing.
export function layout(w, h) {
  const beds = [];
  for (let r = 0; r < BED_ROWS; r++) {
    for (let c = 0; c < BED_COLS; c++) {
      beds.push({ x: 48 + c * 302, y: 168 + r * 140, w: 282, h: 128 });
    }
  }
  const seeds = {};
  CROPS.forEach((crop, i) => {
    seeds[crop.id] = { x: 48 + i * 190, y: 602, w: 178, h: 84 };
  });
  const buy = {};
  for (const crop of CROPS) {
    const s = seeds[crop.id];
    buy[crop.id] = { x: s.x + s.w - 34, y: s.y + 8, w: 26, h: 26 };
  }
  const tools = {};
  const toolX = { seed: 640, can: 792, harvest: 944, sell: 1096 };
  for (const t of TOOLS) tools[t] = { x: toolX[t], y: 602, w: 140, h: 44 };
  return {
    beds, tools, seeds, buy,
    nextDay: { x: 1096, y: 658, w: 140, h: 44 },
    message: { x: 40, y: 720, w: 1200, h: 60 },
    W: LOGICAL_W, H: LOGICAL_H,
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function inRect(p, r) {
  return p && p.inside && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

// Season icons, drawn with shapes only.
function drawSeasonIcon(ctx, icon, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  if (icon === 'blossom') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.45, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd94d';
    circle(ctx, 0, 0, r * 0.32);
    ctx.fill();
  } else if (icon === 'sun') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7);
      ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
      ctx.stroke();
    }
    circle(ctx, 0, 0, r * 0.55);
    ctx.fill();
  } else if (icon === 'leaf') {
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.9, r * 0.5, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f7d32';
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, r * 0.45);
    ctx.lineTo(r * 0.9, -r * 0.5);
    ctx.stroke();
  } else { // snow
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -r, Math.sin(a) * -r);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    circle(ctx, 0, 0, r * 0.25);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlant(ctx, bed, cx, baseY, t, swayPhase) {
  const crop = CROP_BY_ID[bed.crop];
  const stage = bedStage(bed);
  const sway = Math.sin(t / 900 + swayPhase) * 0.07;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(sway);
  if (stage === STAGE.SEED) {
    ctx.fillStyle = crop.colors.seed;
    for (let i = -1; i <= 1; i++) {
      circle(ctx, i * 16, -8, 4.5);
      ctx.fill();
    }
  } else if (stage === STAGE.WITHERED) {
    ctx.strokeStyle = '#8d8578';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 18, 0);
      ctx.quadraticCurveTo(i * 18 + 10, -18, i * 18 + 16, -26);
      ctx.stroke();
    }
    ctx.fillStyle = '#a89f8d';
    ctx.beginPath();
    ctx.ellipse(-22, -26, 9, 4, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(24, -24, 9, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const tall = stage === STAGE.SPROUT ? 22 : stage === STAGE.LEAFY ? 44 : 52;
    ctx.strokeStyle = crop.colors.leaf;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -tall / 2, 0, -tall);
    ctx.stroke();
    // leaves
    ctx.fillStyle = crop.colors.leaf;
    const leafN = stage === STAGE.SPROUT ? 2 : 4;
    for (let i = 0; i < leafN; i++) {
      const a = -0.7 + (i / Math.max(1, leafN - 1)) * 1.4;
      const ly = -tall * (0.35 + 0.45 * (i % 2));
      ctx.save();
      ctx.translate(0, ly);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(11, 0, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (stage === STAGE.LEAFY && bed.growth > crop.growthDays * 0.7) {
      ctx.fillStyle = crop.colors.flower;
      for (let i = -1; i <= 1; i += 2) {
        circle(ctx, i * 14, -tall - 4, 6);
        ctx.fill();
      }
    }
    if (stage === STAGE.RIPE) {
      for (let i = -1; i <= 1; i++) {
        const fx = i * 22;
        const fy = -tall * 0.55 + (i === 0 ? -8 : 0);
        ctx.fillStyle = crop.colors.ripe;
        circle(ctx, fx, fy, 12);
        ctx.fill();
        ctx.fillStyle = crop.colors.ripeAccent;
        circle(ctx, fx - 4, fy - 4, 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        circle(ctx, fx - 4, fy - 5, 2.5);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawCan(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.12);
  // spout
  ctx.strokeStyle = '#5b7d8a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26, -6);
  ctx.lineTo(-52, 14);
  ctx.stroke();
  // rose head
  ctx.fillStyle = '#7fa6b5';
  circle(ctx, -54, 16, 7);
  ctx.fill();
  // body
  ctx.fillStyle = '#6b9aa8';
  rr(ctx, -28, -26, 56, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#8fb8c4';
  rr(ctx, -28, -26, 56, 12, 10);
  ctx.fill();
  // handle
  ctx.strokeStyle = '#4a6b76';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(30, -4, 13, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  // droplets falling from the spout
  ctx.fillStyle = '#4db2e8';
  for (let i = 0; i < 4; i++) {
    const ph = ((t / 380 + i * 0.25) % 1);
    const dx = -54 + Math.sin(ph * 9 + i) * 3;
    const dy = 26 + ph * 46;
    ctx.globalAlpha = 1 - ph * 0.5;
    circle(ctx, dx, dy, 3.5);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawButterfly(ctx, x, y, t, color) {
  const flap = Math.sin(t / 160) * 0.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.save();
  ctx.rotate(-0.4 - flap * 0.4);
  ctx.beginPath();
  ctx.ellipse(-5, -4, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.rotate(0.4 + flap * 0.4);
  ctx.beginPath();
  ctx.ellipse(5, -4, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#3a2e22';
  ctx.fillRect(-1.5, -6, 3, 12);
  ctx.restore();
}

export function draw(ctx, world, ui, timeMs) {
  const t = timeMs || 0;
  const L = layout(LOGICAL_W, LOGICAL_H);
  const s = season(world);
  const phase = ui.phase || 'play';
  const pointer = ui.pointer || { x: 0, y: 0, inside: false };

  // --- sky ---
  const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
  sky.addColorStop(0, s.sky[0]);
  sky.addColorStop(1, s.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  // sun
  const sunX = 1000, sunY = 46;
  ctx.fillStyle = '#ffdf4d';
  circle(ctx, sunX, sunY, 30);
  ctx.fill();
  ctx.strokeStyle = '#f0a832';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(a) * 36, sunY + Math.sin(a) * 36);
    ctx.lineTo(sunX + Math.cos(a) * 48, sunY + Math.sin(a) * 48);
    ctx.stroke();
  }

  // drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((i * 430 + t * 0.012) % 1500) - 110;
    const cy = 108 + i * 14;
    circle(ctx, cx, cy, 18); ctx.fill();
    circle(ctx, cx + 20, cy + 4, 14); ctx.fill();
    circle(ctx, cx - 20, cy + 5, 13); ctx.fill();
  }

  // soft hills
  ctx.fillStyle = '#8fbf7f';
  ctx.beginPath();
  ctx.ellipse(300, 640, 520, 130, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#7fb06e';
  ctx.beginPath();
  ctx.ellipse(1020, 660, 560, 140, 0, Math.PI, 0);
  ctx.fill();
  // grass strip behind the beds
  ctx.fillStyle = '#69a854';
  ctx.fillRect(0, 150, LOGICAL_W, 442);

  // wooden fence
  ctx.fillStyle = '#a9804f';
  ctx.fillRect(0, 122, LOGICAL_W, 10);
  ctx.fillRect(0, 142, LOGICAL_W, 10);
  for (let x = 30; x < LOGICAL_W; x += 96) {
    ctx.fillStyle = '#8a6a3e';
    rr(ctx, x, 112, 16, 52, 4);
    ctx.fill();
  }

  // --- beds ---
  for (let i = 0; i < world.beds.length; i++) {
    const bed = world.beds[i];
    const r = L.beds[i];
    const wet = bed.water > 0;
    ctx.fillStyle = wet ? '#4e2f16' : '#6b4423';
    rr(ctx, r.x, r.y, r.w, r.h, 16);
    ctx.fill();
    ctx.fillStyle = wet ? '#5f3a1e' : '#7d5230';
    rr(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 12);
    ctx.fill();
    // furrows
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 2; f++) {
      const fy = r.y + (r.h / 3) * f;
      ctx.beginPath();
      ctx.moveTo(r.x + 14, fy);
      ctx.lineTo(r.x + r.w - 14, fy);
      ctx.stroke();
    }
    if (wet) {
      ctx.fillStyle = 'rgba(90,160,220,0.28)';
      rr(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 12);
      ctx.fill();
      // droplet badge
      ctx.fillStyle = '#4db2e8';
      circle(ctx, r.x + r.w - 22, r.y + 22, 11);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      circle(ctx, r.x + r.w - 25, r.y + 19, 3.5);
      ctx.fill();
    }
    if (bed.crop) drawPlant(ctx, bed, r.x + r.w / 2, r.y + r.h - 22, t, bed.sway);
    if (inRect(pointer, r)) {
      ctx.strokeStyle = 'rgba(255, 220, 90, 0.95)';
      ctx.lineWidth = 4;
      rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 18);
      ctx.stroke();
    }
  }

  // butterflies
  drawButterfly(ctx, 620 + Math.sin(t / 1400) * 60, 300 + Math.cos(t / 1100) * 24, t, '#ff9f1c');
  drawButterfly(ctx, 180 + Math.cos(t / 1700) * 50, 520 + Math.sin(t / 1300) * 18, t + 500, '#b388ff');

  // --- header bar ---
  ctx.fillStyle = 'rgba(255, 251, 235, 0.72)';
  rr(ctx, 0, 0, LOGICAL_W, 104, 0);
  ctx.fill();
  text(ctx, 'SUNPATCH GARDEN', 40, 42, 'bold 30px Georgia, serif', '#2d4a22');
  text(ctx, `Day ${world.day}  ·  ${s.name}  ·  Year ${world.year}`, 40, 80, '20px Georgia, serif', '#4a6b3a');

  // season chips + progress
  const chipW = 116, chipH = 46, chipGap = 10;
  const chipsW = 4 * chipW + 3 * chipGap;
  const chipX0 = (LOGICAL_W - chipsW) / 2;
  SEASONS.forEach((sn, i) => {
    const x = chipX0 + i * (chipW + chipGap);
    const cur = i === world.seasonIndex % 4;
    ctx.fillStyle = cur ? '#fff6d8' : 'rgba(255,255,255,0.55)';
    rr(ctx, x, 16, chipW, chipH, 12);
    ctx.fill();
    ctx.strokeStyle = cur ? '#2d4a22' : 'rgba(90,90,90,0.4)';
    ctx.lineWidth = cur ? 3 : 1.5;
    rr(ctx, x, 16, chipW, chipH, 12);
    ctx.stroke();
    drawSeasonIcon(ctx, sn.icon, x + 24, 39, 13, cur ? '#c98a2e' : '#8a8a7a');
    text(ctx, sn.name, x + 44, 40, (cur ? 'bold ' : '') + '19px Georgia, serif', cur ? '#2d4a22' : '#6a6a5a');
  });
  // season progress bar
  ctx.fillStyle = 'rgba(120,120,100,0.35)';
  rr(ctx, chipX0, 72, chipsW, 9, 5);
  ctx.fill();
  ctx.fillStyle = '#5aa843';
  rr(ctx, chipX0, 72, Math.max(9, chipsW * seasonProgress(world)), 9, 5);
  ctx.fill();

  // coins + score, top right
  ctx.fillStyle = '#f7b731';
  circle(ctx, 1096, 38, 17);
  ctx.fill();
  ctx.strokeStyle = '#c98a2e';
  ctx.lineWidth = 2.5;
  circle(ctx, 1096, 38, 17);
  ctx.stroke();
  text(ctx, 'C', 1096, 39, 'bold 19px Georgia, serif', '#8a5a00', 'center');
  text(ctx, `${world.coins} coins`, 1122, 40, 'bold 22px Georgia, serif', '#2d4a22');
  text(ctx, `Score ${score(world)}`, 1096, 80, '18px Georgia, serif', '#4a6b3a');

  // --- bottom panel ---
  ctx.fillStyle = '#f3e3bd';
  rr(ctx, 32, 590, 1216, 204, 18);
  ctx.fill();
  ctx.strokeStyle = '#b08954';
  ctx.lineWidth = 2;
  rr(ctx, 32, 590, 1216, 204, 18);
  ctx.stroke();

  // seed packets
  CROPS.forEach((crop) => {
    const r = L.seeds[crop.id];
    const sel = world.selectedTool === 'seed' && world.selectedSeed === crop.id;
    ctx.fillStyle = sel ? '#fff8dc' : '#fffdf4';
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = sel ? '#2d4a22' : '#c9a86a';
    ctx.lineWidth = sel ? 3 : 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.stroke();
    // packet color band
    ctx.fillStyle = crop.colors.ripe;
    rr(ctx, r.x, r.y, 14, r.h, 12);
    ctx.fill();
    ctx.fillStyle = crop.colors.ripe;
    ctx.fillRect(r.x, r.y + 8, 14, r.h - 16);
    text(ctx, crop.name, r.x + 24, r.y + 20, 'bold 19px Georgia, serif', '#2d4a22');
    text(ctx, `own ${world.seeds[crop.id]}  ·  ${crop.seedPrice}c each`, r.x + 24, r.y + 44, '16px Georgia, serif', '#6a5a3a');
    text(ctx, `sells ${crop.sellPrice}c  ·  ${crop.growthDays} days`, r.x + 24, r.y + 68, '15px Georgia, serif', '#8a7a5a');
    // buy button
    const b = L.buy[crop.id];
    ctx.fillStyle = '#5aa843';
    circle(ctx, b.x + 13, b.y + 13, 13);
    ctx.fill();
    text(ctx, '+', b.x + 13, b.y + 14, 'bold 20px Georgia, serif', '#ffffff', 'center');
  });

  // tool buttons
  const toolLabels = { seed: 'Seeds (V)', can: 'Water (C)', harvest: 'Harvest (H)', sell: 'Sell (S)' };
  for (const tool of TOOLS) {
    const r = L.tools[tool];
    const sel = world.selectedTool === tool;
    ctx.fillStyle = sel ? '#4a7d3a' : '#fffdf4';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = sel ? '#2d4a22' : '#c9a86a';
    ctx.lineWidth = sel ? 3 : 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    text(ctx, toolLabels[tool], r.x + r.w / 2, r.y + r.h / 2 + 1, 'bold 18px Georgia, serif', sel ? '#ffffff' : '#2d4a22', 'center');
  }

  // produce basket
  text(ctx, 'Basket:', 48, 700, 'bold 19px Georgia, serif', '#2d4a22');
  let bx = 130;
  for (const crop of CROPS) {
    ctx.fillStyle = crop.colors.ripe;
    circle(ctx, bx, 700, 9);
    ctx.fill();
    text(ctx, `${crop.name} × ${world.produce[crop.id]}`, bx + 14, 700, '17px Georgia, serif', '#4a3a22');
    bx += 170;
  }
  text(ctx, `Harvested ${world.stats.harvested}  ·  Earned ${world.stats.earned}c`, 640, 700, '17px Georgia, serif', '#6a5a3a');

  // next day button
  const nd = L.nextDay;
  ctx.fillStyle = '#e8862e';
  rr(ctx, nd.x, nd.y, nd.w, nd.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#b25e12';
  ctx.lineWidth = 2;
  rr(ctx, nd.x, nd.y, nd.w, nd.h, 10);
  ctx.stroke();
  text(ctx, 'Next Day (N)', nd.x + nd.w / 2, nd.y + nd.h / 2 + 1, 'bold 18px Georgia, serif', '#ffffff', 'center');

  // message strip
  const m = L.message;
  ctx.fillStyle = 'rgba(45, 74, 34, 0.92)';
  rr(ctx, m.x, m.y, m.w, m.h, 12);
  ctx.fill();
  text(ctx, world.message || '', m.x + 18, m.y + m.h / 2 + 1, '18px Georgia, serif', '#fdf6dd');

  // watering can in hand
  if (phase === 'play' && pointer.inside && world.selectedTool === 'can') {
    drawCan(ctx, pointer.x, pointer.y - 10, t);
  }

  // --- overlays ---
  if (phase === 'title') {
    ctx.fillStyle = 'rgba(24, 48, 24, 0.45)';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    ctx.fillStyle = '#fdf6dd';
    rr(ctx, 290, 130, 700, 520, 22);
    ctx.fill();
    ctx.strokeStyle = '#b08954';
    ctx.lineWidth = 3;
    rr(ctx, 290, 130, 700, 520, 22);
    ctx.stroke();
    text(ctx, 'SUNPATCH', 640, 215, 'bold 58px Georgia, serif', '#2d4a22', 'center');
    text(ctx, 'GARDEN', 640, 275, 'bold 58px Georgia, serif', '#4a7d3a', 'center');
    text(ctx, 'A cozy little garden game', 640, 325, 'italic 22px Georgia, serif', '#6a5a3a', 'center');
    let ly = 385;
    for (const crop of CROPS) {
      ctx.fillStyle = crop.colors.ripe;
      circle(ctx, 400, ly, 10);
      ctx.fill();
      text(ctx, `${crop.name} — ${crop.seedPrice}c a seed, sells for ${crop.sellPrice}c, ripe in ${crop.growthDays} days`, 420, ly, '18px Georgia, serif', '#4a3a22');
      ly += 34;
    }
    text(ctx, 'Click a seed packet, then a bed to plant. Water daily!', 640, 520, '18px Georgia, serif', '#4a6b3a', 'center');
    text(ctx, 'Ripe crops left 3 days wither — harvest in time!', 640, 550, '18px Georgia, serif', '#4a6b3a', 'center');
    const pulse = 0.6 + 0.4 * Math.abs(Math.sin(t / 300));
    ctx.globalAlpha = pulse;
    text(ctx, 'Click to start', 640, 610, 'bold 24px Georgia, serif', '#e8862e', 'center');
    ctx.globalAlpha = 1;
  }

  if (phase === 'summary' && world.seasonSummary) {
    ctx.fillStyle = 'rgba(24, 48, 24, 0.5)';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    ctx.fillStyle = '#fdf6dd';
    rr(ctx, 390, 220, 500, 330, 22);
    ctx.fill();
    ctx.strokeStyle = '#b08954';
    ctx.lineWidth = 3;
    rr(ctx, 390, 220, 500, 330, 22);
    ctx.stroke();
    text(ctx, `${world.seasonSummary.season || 'Season'} complete`, 640, 290, 'bold 38px Georgia, serif', '#2d4a22', 'center');
    text(ctx, `Earned this season: ${world.seasonSummary.earned} coins`, 640, 360, '22px Georgia, serif', '#4a3a22', 'center');
    text(ctx, `Harvested: ${world.seasonSummary.harvested} crops`, 640, 405, '22px Georgia, serif', '#4a3a22', 'center');
    text(ctx, `Coins now: ${world.coins}  ·  Score ${score(world)}`, 640, 450, '20px Georgia, serif', '#4a6b3a', 'center');
    const pulse = 0.6 + 0.4 * Math.abs(Math.sin(t / 300));
    ctx.globalAlpha = pulse;
    text(ctx, 'Click to continue', 640, 515, 'bold 22px Georgia, serif', '#e8862e', 'center');
    ctx.globalAlpha = 1;
  }
}
