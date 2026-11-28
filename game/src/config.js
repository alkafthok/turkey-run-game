// Gobble Dash — tuning and constants. One place for every number the world,
// the renderer and the screenshots agree on, so a tweak here retunes the game.

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const TURKEY_X = 220;
export const STEP = 1 / 60;
export const BEST_KEY = 'gobble-dash-best';

// The run is 1000 metres, in three stages: farmyard, cornfield, kitchen.
export const ESCAPE_METRES = 1000;
export const STAGES = [
  { name: 'FARMYARD', from: 0, to: 300, sky: ['#ffd9a0', '#ff9e5e'], ground: '#a9713f' },
  { name: 'CORNFIELD', from: 300, to: 650, sky: ['#ffe9b0', '#f7b733'], ground: '#8a6a2f' },
  { name: 'THE KITCHEN', from: 650, to: 1000, sky: ['#3a2b3f', '#7a3b2e'], ground: '#5d4030' },
];

export const TURKEY = {
  width: 64,
  height: 58,
  slideHeight: 30,
  jumpSpeed: 760,
  doubleJumpSpeed: 620,
  gravity: 2300,
};

export const FARMER = {
  startGap: 150,
  maxGap: 230,
  gainOnHit: 62,
  gainOnMud: 14,
  recoverPerSecond: 7,
  hideBonus: 38,
};

// Speed in px/s: the turkey runs faster the further it gets.
export const SPEED = { start: 265, perMetre: 0.28, max: 540 };
export const PX_PER_METRE = 10;

export const SCORE = { corn: 50, pie: 250, metre: 1, hide: 40, stageBonus: 500 };

// Spawn pacing: seconds between obstacle groups, shrinking as speed rises.
export const SPAWN = { firstGap: 1.1, minGap: 0.72, maxGap: 1.5 };

// Obstacle shapes (width, height, what clears them: 'jump' or 'slide').
export const OBSTACLES = {
  fence: { width: 26, height: 62, clear: 'jump' },
  bale: { width: 58, height: 64, clear: 'jump' },
  puddle: { width: 92, height: 14, clear: 'jump', slow: true },
  stalk: { width: 34, height: 84, clear: 'jump' },
  pumpkin: { width: 46, height: 44, clear: 'jump', rolls: true },
  line: { width: 20, height: 28, clear: 'slide', hangs: true, top: true },
  vent: { width: 74, height: 20, clear: 'jump', hot: true },
  pot: { width: 52, height: 50, clear: 'jump' },
  knife: { width: 14, height: 58, clear: 'jump', falls: true },
};

export const PICKUPS = {
  corn: { width: 30, height: 44, score: SCORE.corn },
  feather: { width: 30, height: 40, score: 0 },
  pie: { width: 34, height: 30, score: SCORE.pie },
};

export const KEYS = {
  jump: ['Space', 'ArrowUp', 'KeyW'],
  slide: ['ArrowDown', 'KeyS'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
  restart: ['KeyR', 'Enter'],
};
