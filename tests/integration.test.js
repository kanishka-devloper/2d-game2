// Deterministic JavaScriptCore Integration Test Suite for Fresco Caliper
// Run: /System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc -m tests/integration.test.js

let passed = 0;
function assert(condition, message) {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
  passed += 1;
}

// 1. Minimal browser mocks before importing main.js
const listeners = { window: {}, canvas: {} };
const srEl = { textContent: '' };
const noop = () => {};
const grad = { addColorStop: noop };
const mockCtx = {
  save: noop,
  restore: noop,
  clearRect: noop,
  fillRect: noop,
  strokeRect: noop,
  beginPath: noop,
  closePath: noop,
  moveTo: noop,
  lineTo: noop,
  arc: noop,
  quadraticCurveTo: noop,
  stroke: noop,
  fill: noop,
  translate: noop,
  setLineDash: noop,
  createLinearGradient: () => grad,
  createRadialGradient: () => grad,
  fillText: noop,
};
const canvasEl = {
  width: 0,
  height: 0,
  getContext: () => mockCtx,
  addEventListener: (t, fn) => {
    listeners.canvas[t] = fn;
  },
  removeEventListener: noop,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
};

const memStorage = {};
globalThis.localStorage = {
  getItem: (k) => (k in memStorage ? memStorage[k] : null),
  setItem: (k, v) => {
    memStorage[k] = String(v);
  },
};
globalThis.document = {
  getElementById: (id) => (id === 'game-canvas' ? canvasEl : srEl),
};
globalThis.window = {
  addEventListener: (t, fn) => {
    listeners.window[t] = fn;
  },
  removeEventListener: noop,
  requestAnimationFrame: noop,
};

await import('../src/main.js');
const {
  GAME_STATES,
  createInitialState,
  loadLevel,
  setGameState,
  updateGameplay,
  adjustCaliper,
  applyTreatment,
  launchLevelFromSelect,
  completeHowToPlay,
} = await import('../src/state.js');
const { SAVE_KEY, loadCampaignProgress } = await import('../src/systems/campaign.js');
const { LEVELS } = await import('../src/levels.js');
const { createPart } = await import('../src/entities/part.js');
const { emitNoiseEvent } = await import('../src/systems/noise.js');

assert(canvasEl.width === 1280 && canvasEl.height === 720, 'Canvas initialized at 1280x720');

// 2. MENU -> LEVEL_SELECT -> PLAYING transitions
const s = createInitialState();
assert(s.mode === GAME_STATES.MENU, 'Initial mode is MENU');
setGameState(s, GAME_STATES.LEVEL_SELECT);
assert(s.mode === GAME_STATES.LEVEL_SELECT, 'Transitioned to LEVEL_SELECT');
assert(launchLevelFromSelect(s, 2) === false, 'Locked Level 2 cannot launch');
assert(s.mode === GAME_STATES.LEVEL_SELECT, 'Remains on LEVEL_SELECT after locked launch');
assert(launchLevelFromSelect(s, 1) === true && s.mode === GAME_STATES.PLAYING, 'Unlocked Level 1 launches');

// 3. All six levels load with correct configuration & Level 6 has 2 sentries
for (const lvl of LEVELS) {
  loadLevel(s, lvl.id);
  assert(s.lanes.length === lvl.lanes.length, `Level ${lvl.id} lane count`);
  assert(s.calipers.length === lvl.lanes.length, `Level ${lvl.id} caliper count`);
  assert(s.stats.quota === lvl.quota, `Level ${lvl.id} quota`);
  assert(s.sentries.length === lvl.sentries.length, `Level ${lvl.id} sentry count`);
}
loadLevel(s, 6);
assert(s.sentries.length === 2, 'Level 6 initializes with exactly 2 sentries');

// 4. Part spawning, caliper adjustment, tolerance matching, and quota completion
loadLevel(s, 1);
setGameState(s, GAME_STATES.PLAYING);
adjustCaliper(s, 1); // 22 -> 23mm
assert(s.calipers[0].openingMm === 23, 'Caliper adjusted to 23mm');
const pMatch = createPart({ id: 901, lane: s.lanes[0], width: 23, speed: 100, materialIndex: 0, shapeIndex: 0 });
pMatch.x = 755;
const pReject = createPart({ id: 902, lane: s.lanes[0], width: 30, speed: 100, materialIndex: 1, shapeIndex: 1 });
pReject.x = 700;
s.parts.push(pMatch, pReject);
for (let i = 0; i < 15; i++) updateGameplay(s, 0.1);
assert(s.stats.sorted === 1 && s.stats.rejected === 1, 'Tolerance match and rejection scored once');

// 5. Plaster drying, near-dry resistance, treatment, and dry lock
s.plaster.moisture = 20;
s.plaster.stage = 'nearly_dry';
s.plaster.adjustCooldownRemaining = 0;
const adjNearDry = adjustCaliper(s, 1);
assert(adjNearDry.changed && Math.abs(s.plaster.adjustCooldownRemaining - 0.24) < 0.001, 'Near-dry resistance is 0.24s');
s.plaster.moisture = 0;
updateGameplay(s, 0.01);
assert(s.plaster.locked && adjustCaliper(s, 1).blocked === 'dry', '0% plaster locks caliper');
const treat = applyTreatment(s);
assert(treat.applied && !s.plaster.locked, 'Lime treatment unlocks plaster');

// 6. Sentry detection, alert penalty (-4s), and shared 8s cooldown
loadLevel(s, 6);
setGameState(s, GAME_STATES.PLAYING);
emitNoiseEvent(s.noise, { action: 'part_rejected', x: s.sentries[0].x, y: s.sentries[0].y, intensityOverride: 80 });
emitNoiseEvent(s.noise, { action: 'part_rejected', x: s.sentries[1].x, y: s.sentries[1].y, intensityOverride: 80 });
updateGameplay(s, 0.1);
assert(Math.abs(s.timeRemainingSec - (105 - 0.1 - 4)) < 0.01, 'Single -4s alert penalty with shared cooldown');

// 7. Pause/resume freezes gameplay timers and animations
const tPaused = s.timeRemainingSec;
const dustPaused = s.effects.ambientDust[0].x;
setGameState(s, GAME_STATES.PAUSED);
updateGameplay(s, 2.0);
assert(s.timeRemainingSec === tPaused && s.effects.ambientDust[0].x === dustPaused, 'PAUSED freezes timer and dust');

// 8. Win/loss transitions and sequential campaign unlocking
loadLevel(s, 1);
setGameState(s, GAME_STATES.PLAYING);
s.stats.sorted = s.stats.quota;
updateGameplay(s, 0.05);
assert(s.mode === GAME_STATES.WON && s.campaignProgress.unlockedLevel === 2, 'Winning Level 1 unlocks Level 2');

loadLevel(s, 2);
setGameState(s, GAME_STATES.PLAYING);
s.timeRemainingSec = 0.05;
updateGameplay(s, 0.1);
assert(s.mode === GAME_STATES.LOST && s.campaignProgress.unlockedLevel === 2, 'Losing Level 2 does not unlock Level 3');

// 9. How to Play onboarding & migration
assert(s.campaignProgress.seenHowToPlay === false, 'Fresh campaign starts with seenHowToPlay=false');
completeHowToPlay(s);
assert(s.campaignProgress.seenHowToPlay === true && s.mode === GAME_STATES.LEVEL_SELECT, 'completeHowToPlay persists flag and enters LEVEL_SELECT');
const reloadedWithFlag = loadCampaignProgress(globalThis.localStorage);
assert(reloadedWithFlag.seenHowToPlay === true, 'seenHowToPlay persists across reload');
globalThis.localStorage.setItem(SAVE_KEY, JSON.stringify({ unlockedLevel: 2, completedLevels: [1] }));
const migrated = loadCampaignProgress(globalThis.localStorage);
assert(migrated.seenHowToPlay === false, 'Legacy save without seenHowToPlay migrates as false');

print(`INTEGRATION_PASS: ${passed} assertions passed`);
