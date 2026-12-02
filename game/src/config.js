// Sunpatch Garden — static configuration: crops, seasons, tools, starting state.
export const DAY_SECONDS = 20;
export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;
export const TOOLS = ['can', 'harvest', 'sell', 'seed'];
export const WITHER_DAYS = 3; // ripe crops left this long wither
export const STARTING_COINS = 40;
export const STARTING_SEEDS = { sunmelon: 2, moonberry: 1, starcarrot: 2 };

// Each crop: id, display name, seed price, sell price, days to ripen,
// and the palette used to draw it at every growth stage.
export const CROPS = [
  {
    id: 'sunmelon',
    name: 'Sunmelon',
    seedPrice: 6,
    sellPrice: 18,
    growthDays: 4,
    colors: {
      seed: '#8a5a2b', sprout: '#7ec850', leafy: '#4da34a', flower: '#ffd94d',
      ripe: '#ff9f1c', ripeAccent: '#e36414', leaf: '#2f7d32',
    },
  },
  {
    id: 'moonberry',
    name: 'Moonberry',
    seedPrice: 9,
    sellPrice: 26,
    growthDays: 5,
    colors: {
      seed: '#5b3a75', sprout: '#9b7ede', leafy: '#7b5fc7', flower: '#cdb4f6',
      ripe: '#8e6fd8', ripeAccent: '#5b3a9e', leaf: '#4a7c59',
    },
  },
  {
    id: 'starcarrot',
    name: 'Starcarrot',
    seedPrice: 4,
    sellPrice: 12,
    growthDays: 3,
    colors: {
      seed: '#7a4a21', sprout: '#8fce62', leafy: '#5aa843', flower: '#fff3b0',
      ripe: '#ff6b35', ripeAccent: '#c1440e', leaf: '#3e8e41',
    },
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Four seasons, each lasting the same number of days. The sky pair is the
// gradient used for the background; tint is a soft wash over the garden.
export const SEASONS = [
  { id: 'spring', name: 'Spring', icon: 'blossom', days: 10, sky: ['#aee3f5', '#fdf3d0'], tint: '#fff6d8' },
  { id: 'summer', name: 'Summer', icon: 'sun', days: 10, sky: ['#7ecbf2', '#fff0a8'], tint: '#fffbe0' },
  { id: 'autumn', name: 'Autumn', icon: 'leaf', days: 10, sky: ['#f7c98b', '#fdeecf'], tint: '#ffe9c4' },
  { id: 'winter', name: 'Winter', icon: 'snow', days: 10, sky: ['#c9d9e8', '#eef3f7'], tint: '#e8f0f8' },
];
