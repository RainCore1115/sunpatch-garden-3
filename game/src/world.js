// Sunpatch Garden — pure game logic, no drawing, no DOM.
// A bed holds one crop: { crop, growth, water, ripeDays, withered, sway }.
// growth is in days (float); water is 0 or 1; sway is a per-bed phase for animation.
import { BED_COUNT, CROPS, CROP_BY_ID, SEASONS, STARTING_COINS, STARTING_SEEDS, WITHER_DAYS } from './config.js';
import { mulberry32 } from './random.js';

export const STAGE = { EMPTY: 0, SEED: 1, SPROUT: 2, LEAFY: 3, RIPE: 4, WITHERED: 5 };

export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) {
    beds.push({ crop: null, growth: 0, water: 0, ripeDays: 0, withered: false, sway: rng() * Math.PI * 2 });
  }
  return {
    beds,
    coins: STARTING_COINS,
    seeds: { ...STARTING_SEEDS },
    produce: { sunmelon: 0, moonberry: 0, starcarrot: 0 },
    day: 1,
    seasonIndex: 0,
    seasonDay: 1,
    year: 1,
    selectedTool: 'seed',
    selectedSeed: 'sunmelon',
    message: 'Welcome to Sunpatch Garden! Pick a seed packet, then click a bed to plant.',
    seasonSummary: null,
    seasonEarned: 0,
    seasonHarvested: 0,
    stats: { harvested: 0, earned: 0, planted: 0 },
  };
}

export function season(world) {
  return SEASONS[world.seasonIndex % SEASONS.length];
}

export function seasonProgress(world) {
  const s = season(world);
  return Math.min(1, Math.max(0, (world.seasonDay - 1) / s.days));
}

// Visual stage of one bed, from its growth state.
export function bedStage(bed) {
  if (bed.withered) return STAGE.WITHERED;
  if (!bed.crop) return STAGE.EMPTY;
  const crop = CROP_BY_ID[bed.crop];
  if (bed.growth <= 0) return STAGE.SEED;
  if (bed.growth < crop.growthDays * 0.4) return STAGE.SPROUT;
  if (bed.growth < crop.growthDays) return STAGE.LEAFY;
  return STAGE.RIPE;
}

export function gardenValue(world) {
  let value = 0;
  for (const bed of world.beds) {
    if (bed.crop && !bed.withered) {
      const crop = CROP_BY_ID[bed.crop];
      value += Math.round(crop.sellPrice * Math.min(1, bed.growth / crop.growthDays));
    }
  }
  for (const crop of CROPS) {
    value += world.produce[crop.id] * crop.sellPrice;
    value += world.seeds[crop.id] * crop.seedPrice;
  }
  return value;
}

export function score(world) {
  return world.coins + gardenValue(world);
}

export function selectTool(world, tool) {
  if (!['can', 'harvest', 'sell', 'seed'].includes(tool)) return;
  world.selectedTool = tool;
  if (tool === 'can') world.message = 'Watering can ready — click a bed to water it.';
  else if (tool === 'harvest') world.message = 'Harvest glove ready — click a ripe crop to pick it.';
  else if (tool === 'sell') world.message = 'Sell mode — click a ripe crop to sell it right from the bed.';
  else world.message = `Planting ${CROP_BY_ID[world.selectedSeed].name} — click an empty bed.`;
}

export function selectSeed(world, cropId) {
  if (!CROP_BY_ID[cropId]) return;
  world.selectedSeed = cropId;
  world.selectedTool = 'seed';
  world.message = `Planting ${CROP_BY_ID[cropId].name} — click an empty bed.`;
}

function clearBed(world, i) {
  world.beds[i] = { crop: null, growth: 0, water: 0, ripeDays: 0, withered: false, sway: world.beds[i].sway };
}

// Apply the currently selected tool to one bed.
export function applyTool(world, i) {
  const bed = world.beds[i];
  if (!bed) return;
  if (bed.withered) {
    clearBed(world, i);
    world.message = 'Cleared the withered plant. The bed is ready again.';
    return;
  }
  if (world.selectedTool === 'seed') {
    if (bed.crop) { world.message = 'That bed is already planted.'; return; }
    const cropId = world.selectedSeed;
    if (world.seeds[cropId] <= 0) {
      world.message = `No ${CROP_BY_ID[cropId].name} seeds left — buy more below.`;
      return;
    }
    world.seeds[cropId] -= 1;
    bed.crop = cropId;
    bed.growth = 0;
    bed.water = 0;
    bed.ripeDays = 0;
    world.stats.planted += 1;
    world.message = `Planted ${CROP_BY_ID[cropId].name}. Water it so it grows!`;
  } else if (world.selectedTool === 'can') {
    if (!bed.crop) { world.message = 'Nothing to water here — plant a seed first.'; return; }
    if (bed.water > 0) { world.message = 'This bed is already watered.'; return; }
    bed.water = 1;
    world.message = 'Splish splash! Watered — it will grow at daybreak.';
  } else if (world.selectedTool === 'harvest') {
    if (!bed.crop) { world.message = 'Nothing to harvest here.'; return; }
    if (bedStage(bed) !== STAGE.RIPE) { world.message = 'Not ripe yet — keep watering and wait.'; return; }
    harvestBed(world, i);
  } else if (world.selectedTool === 'sell') {
    if (!bed.crop) { world.message = 'Nothing to sell here.'; return; }
    if (bedStage(bed) !== STAGE.RIPE) { world.message = 'Not ripe yet — it sells for nothing unripe.'; return; }
    const crop = CROP_BY_ID[bed.crop];
    world.coins += crop.sellPrice;
    world.stats.earned += crop.sellPrice;
    world.seasonEarned += crop.sellPrice;
    clearBed(world, i);
    world.message = `Sold a ${crop.name} for ${crop.sellPrice} coins.`;
  }
}

function harvestBed(world, i) {
  const bed = world.beds[i];
  const crop = CROP_BY_ID[bed.crop];
  world.produce[bed.crop] += 1;
  world.stats.harvested += 1;
  world.seasonHarvested += 1;
  clearBed(world, i);
  world.message = `Harvested a ${crop.name}! It is in your basket.`;
}

export function buySeed(world, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return false;
  if (world.coins < crop.seedPrice) {
    world.message = `Not enough coins for ${crop.name} seeds (${crop.seedPrice} coins).`;
    return false;
  }
  world.coins -= crop.seedPrice;
  world.seeds[cropId] += 1;
  world.message = `Bought a ${crop.name} seed for ${crop.seedPrice} coins.`;
  return true;
}

export function sellAll(world) {
  let total = 0;
  let count = 0;
  for (const crop of CROPS) {
    total += world.produce[crop.id] * crop.sellPrice;
    count += world.produce[crop.id];
    world.produce[crop.id] = 0;
  }
  if (count === 0) {
    world.message = 'Your basket is empty — harvest something first.';
    return 0;
  }
  world.coins += total;
  world.stats.earned += total;
  world.seasonEarned += total;
  world.message = `Sold ${count} harvest${count > 1 ? 's' : ''} for ${total} coins. Lovely!`;
  return total;
}

// Advance one day: watered crops grow, ripe crops age toward withering,
// seasons roll over and produce a friendly summary panel.
export function nextDay(world) {
  world.day += 1;
  world.seasonDay += 1;
  for (const bed of world.beds) {
    if (!bed.crop || bed.withered) continue;
    if (bed.water > 0) {
      bed.growth += 1;
      bed.water = 0;
    }
    const crop = CROP_BY_ID[bed.crop];
    if (bed.growth >= crop.growthDays) {
      bed.ripeDays += 1;
      if (bed.ripeDays >= WITHER_DAYS) {
        bed.withered = true;
        bed.ripeDays = 0;
      }
    }
  }
  const s = season(world);
  if (world.seasonDay > s.days) {
    world.seasonSummary = { earned: world.seasonEarned, harvested: world.seasonHarvested, season: s.name };
    world.seasonEarned = 0;
    world.seasonHarvested = 0;
    world.seasonIndex = (world.seasonIndex + 1) % SEASONS.length;
    if (world.seasonIndex === 0) world.year += 1;
    world.seasonDay = 1;
    const next = season(world);
    world.message = `${s.name} is over — welcome to ${next.name}!`;
  } else {
    world.message = `Day ${world.day} — ${season(world).name}, day ${world.seasonDay}. Water your crops!`;
  }
}

export function dismissSummary(world) {
  world.seasonSummary = null;
}
