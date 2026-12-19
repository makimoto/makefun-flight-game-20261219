// KITE HARBOUR — Dawn Ring Post: shared tuning constants.
// One place for every number the flight model, renderer and missions agree on,
// so a balance change never has to be hunted through five files.

export const VIEW = { width: 1280, height: 720, horizonBase: 300, fov: 1.05 };

export const PLANE = {
  // Speeds are metres/second unless a name says otherwise.
  stallSpeed: 21,
  cruiseSpeed: 38,
  maxSpeed: 72,
  minThrottle: 0,
  maxThrottle: 1,
  throttleRate: 0.55, // per second toward the pilot's target
  idleDrag: 0.055,
  parasiteDrag: 0.0016,
  flapDrag: 0.0035,
  gearDrag: 0.0012,
  liftSlope: 0.115, // climb metres per second of excess speed over stall
  maxClimb: 11,
  maxSink: -16,
  rollRate: 2.4, // radians per second at full stick
  maxBank: 1.05, // radians, about 60 degrees
  turnPerBank: 0.62, // heading radians per second at 45 degrees of bank
  pitchRate: 1.15,
  maxPitch: 0.42,
  groundEffectHeight: 14, // metres above the surface where sink softens
  fuelBurnFull: 0.055, // tank fraction per minute at full throttle
  tankLitres: 92,
};

export const WORLD = {
  size: 5200, // the archipelago chart is a square this many metres across
  seaLevel: 0,
  runway: { x: 3560, y: 1180, heading: -0.62, length: 780, width: 34 },
  lighthouse: { x: 3980, y: 760 },
  town: { x: 3150, y: 1650 },
};

export const SCORE = {
  ring: 120,
  ringTimeBonusMax: 40,
  dropPerfect: 150,
  dropGood: 80,
  landingSmooth: 200,
  landingFirm: 110,
  landingHard: 30,
  fuelPerLitre: 2,
  damagePerPoint: -3,
};

export const PALETTE = {
  skyTop: '#2e4a7a',
  skyMid: '#7fa6c9',
  dawn: '#f7b267',
  dawnHot: '#ffd9a0',
  sea: '#2f6f8f',
  seaDeep: '#256180',
  sand: '#d9c08a',
  fieldA: '#7fae56',
  fieldB: '#a9bd62',
  fieldC: '#c2a15c',
  forest: '#3f7046',
  rock: '#8d8578',
  town: '#cbb9a0',
  roof: '#a8574a',
  runway: '#4c4f55',
  white: '#f4f1e8',
  ink: '#101820',
  panel: '#1b2531',
  gaugeFace: '#f2ecd9',
  amber: '#ffb43a',
  ring: '#ffd23f',
  ringGlow: 'rgba(255,210,63,0.35)',
  danger: '#e5484d',
  good: '#57c46a',
};
