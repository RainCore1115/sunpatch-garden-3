// Sunpatch Garden — deterministic screenshot scenes (?shot=start|play|end&seed=N).
// setupShot(world, search) returns { shot, pointerBed } or null when no shot param.
// shotPointer(layout) returns the pointer position main.js should use for the shot.
import { CROP_BY_ID } from './config.js';

export function setupShot(world, search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  if (!shot) return null;

  if (shot === 'start') {
    world.message = 'Welcome to Sunpatch Garden! Click a seed packet, then a bed to plant.';
    return { shot, pointerBed: -1 };
  }

  if (shot === 'play') {
    world.day = 6;
    world.seasonIndex = 0;
    world.seasonDay = 6;
    world.year = 1;
    world.coins = 64;
    world.seeds = { sunmelon: 1, moonberry: 2, starcarrot: 3 };
    world.produce = { sunmelon: 2, moonberry: 1, starcarrot: 0 };
    world.selectedTool = 'can';
    world.selectedSeed = 'sunmelon';
    world.message = 'Water the leafy beds before the day turns.';
    const set = (i, crop, growth, water, withered = false) => {
      const bed = world.beds[i];
      bed.crop = crop;
      bed.growth = growth;
      bed.water = water;
      bed.ripeDays = 0;
      bed.withered = withered;
    };
    const ripe = (id) => CROP_BY_ID[id].growthDays;
    set(0, 'sunmelon', ripe('sunmelon'), 1);
    set(1, 'moonberry', ripe('moonberry') * 0.7, 1);
    set(2, 'starcarrot', 0.5, 1);
    set(3, 'starcarrot', 0, 1);
    set(4, 'moonberry', ripe('moonberry'), 0);
    set(5, 'sunmelon', ripe('sunmelon'), 1);
    set(6, 'moonberry', ripe('moonberry') * 0.7, 0);
    set(7, 'starcarrot', 0.5, 0);
    set(8, 'sunmelon', ripe('sunmelon') * 0.7, 0);
    set(9, 'sunmelon', ripe('sunmelon'), 0, true);
    set(10, null, 0, 0);
    set(11, null, 0, 0);
    return { shot, pointerBed: 5 };
  }

  if (shot === 'end') {
    world.day = 9;
    world.seasonIndex = 1;
    world.seasonDay = 9;
    world.year = 1;
    world.coins = 172;
    world.seasonSummary = { earned: 132, harvested: 14, season: 'Autumn' };
    world.message = 'A fine Autumn harvest — 132 coins earned!';
    const ripe = (id) => CROP_BY_ID[id].growthDays;
    world.beds.forEach((bed, i) => {
      const crops = ['sunmelon', 'moonberry', 'starcarrot'];
      bed.crop = crops[i % 3];
      bed.growth = ripe(bed.crop);
      bed.water = i % 2;
      bed.ripeDays = 0;
      bed.withered = false;
    });
    return { shot, pointerBed: -1 };
  }

  return { shot, pointerBed: -1 };
}

export function shotPointer(layout, pointerBed) {
  if (pointerBed == null || pointerBed < 0 || !layout.beds[pointerBed]) return null;
  const r = layout.beds[pointerBed];
  return { x: r.x + r.w / 2, y: r.y + r.h / 2, inside: true };
}
