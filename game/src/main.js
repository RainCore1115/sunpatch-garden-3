// Sunpatch Garden — wiring: canvas sizing, render loop, day timer, click routing.
import { DAY_SECONDS } from './config.js';
import { applyTool, buySeed, createWorld, dismissSummary, nextDay, selectSeed, selectTool, sellAll } from './world.js';
import { draw, layout, LOGICAL_W, LOGICAL_H } from './render.js';
import { attachInput } from './input.js';
import { setupShot, shotPointer } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sr = document.getElementById('sr');

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed')) || 1;
const world = createWorld(seedParam);
const ui = {
  phase: 'title',
  pointer: { x: 0, y: 0, inside: false },
};

let currentLayout = layout(LOGICAL_W, LOGICAL_H);
let shot = null;
let shotFrozenTime = null;

const shotInfo = setupShot(world, window.location.search);
if (shotInfo) {
  shot = shotInfo.shot;
  shotFrozenTime = 1200;
  ui.phase = shot === 'start' ? 'title' : shot === 'end' ? 'summary' : 'play';
  const p = shotPointer(currentLayout, shotInfo.pointerBed);
  if (p) ui.pointer = p;
}

// Keep the backing store crisp on hidpi screens; logical coords stay 1280x800.
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width * dpr));
  const h = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}
window.addEventListener('resize', resize);
resize();

function announce() {
  if (sr) sr.textContent = world.message || '';
}

function advanceDay() {
  nextDay(world);
  if (world.seasonSummary) ui.phase = 'summary';
  announce();
}

let lastDayTick = performance.now();
function frame(now) {
  resize();
  const timeMs = shotFrozenTime !== null ? shotFrozenTime : now;
  // Real-time day timer: only while actually playing.
  if (!shot && ui.phase === 'play' && now - lastDayTick >= DAY_SECONDS * 1000) {
    lastDayTick = now;
    advanceDay();
  }
  if (ui.phase !== 'play') lastDayTick = now;
  ctx.setTransform(canvas.width / LOGICAL_W, 0, 0, canvas.height / LOGICAL_H, 0, 0);
  draw(ctx, world, ui, timeMs);
  requestAnimationFrame(frame);
}

attachInput(canvas, {
  pointer: ui.pointer,
  getLayout: () => currentLayout,
  onAnyClick: () => {
    if (ui.phase === 'title') {
      ui.phase = 'play';
      world.message = 'Pick a seed packet, then click a bed to plant.';
      announce();
      return true;
    }
    if (ui.phase === 'summary') {
      dismissSummary(world);
      ui.phase = 'play';
      announce();
      return true;
    }
    return false;
  },
  onBed: (i) => {
    if (ui.phase !== 'play') return;
    applyTool(world, i);
    announce();
  },
  onTool: (tool) => {
    if (ui.phase !== 'play') return;
    selectTool(world, tool);
    announce();
  },
  onSeed: (cropId) => {
    if (ui.phase !== 'play') return;
    selectSeed(world, cropId);
    announce();
  },
  onBuy: (cropId) => {
    if (ui.phase !== 'play') return;
    buySeed(world, cropId);
    announce();
  },
  onSellAll: () => {
    if (ui.phase !== 'play') return;
    sellAll(world);
    announce();
  },
  onNextDay: () => {
    if (ui.phase === 'title') {
      ui.phase = 'play';
      announce();
      return;
    }
    if (ui.phase === 'summary') {
      dismissSummary(world);
      ui.phase = 'play';
      announce();
      return;
    }
    advanceDay();
  },
});

announce();
requestAnimationFrame(frame);
