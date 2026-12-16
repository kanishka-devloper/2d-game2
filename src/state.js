import { createLanes, DEFAULT_LANE_CONFIGS } from './entities/lane.js';
import { createPart, updateParts, pushFeedback } from './entities/part.js';
import {
  createCalipers,
  selectCaliper,
  adjustSelectedCaliper,
  updateCalipers,
} from './entities/caliper.js';

export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  WON: 'WON',
  LOST: 'LOST',
});

export const DEFAULT_SPAWN_CONFIG = Object.freeze({
  spawnInterval: 2.1,
  partWidths: [14, 18, 22, 26, 30, 34],
  baseSpeed: 105,
  speedVariance: 18,
  maxActiveParts: 12,
});

export function createInitialState(spawnConfig = DEFAULT_SPAWN_CONFIG) {
  return {
    mode: GAME_STATES.MENU,
    elapsedTime: 0,
    pointer: {
      x: 640,
      y: 360,
      isDown: false,
    },
    lanes: createLanes(DEFAULT_LANE_CONFIGS),
    calipers: createCalipers(createLanes(DEFAULT_LANE_CONFIGS)),
    selectedLaneIndex: 0,
    parts: [],
    nextPartId: 1,
    spawnTimer: 0.6,
    spawnIndex: 0,
    spawnConfig: { ...spawnConfig },
    stats: {
      arrived: 0,
      sortedPlaceholder: 0,
      unsortedPlaceholder: 0,
    },
    feedback: [],
  };
}

export function resetGameplayState(state) {
  state.lanes = createLanes(DEFAULT_LANE_CONFIGS);
  state.calipers = createCalipers(state.lanes);
  state.selectedLaneIndex = 0;
  state.parts = [];
  state.nextPartId = 1;
  state.spawnTimer = 0.6;
  state.spawnIndex = 0;
  state.stats = {
    arrived: 0,
    sortedPlaceholder: 0,
    unsortedPlaceholder: 0,
  };
  state.feedback = [];
}

export function setGameState(state, nextMode) {
  if (!Object.values(GAME_STATES).includes(nextMode)) {
    return false;
  }
  state.mode = nextMode;
  return true;
}

export function updateGameplay(state, dt) {
  if (state.mode !== GAME_STATES.PLAYING) {
    return;
  }

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0 && state.parts.length < state.spawnConfig.maxActiveParts) {
    spawnNextPart(state);
    state.spawnTimer = state.spawnConfig.spawnInterval;
  }

  updateParts(state, dt);
  updateCalipers(state.calipers, dt);

  for (let i = state.feedback.length - 1; i >= 0; i--) {
    state.feedback[i].ttl -= dt;
    if (state.feedback[i].ttl <= 0) {
      state.feedback.splice(i, 1);
    }
  }
}

export function spawnNextPart(state) {
  const lane = state.lanes[state.spawnIndex % state.lanes.length];
  const entryClear = !state.parts.some(
    (p) => p.laneId === lane.id && Math.abs(p.x - lane.startX) < 95
  );
  if (!entryClear) {
    return null;
  }

  const widths = state.spawnConfig.partWidths;
  const width = widths[(state.nextPartId * 3 + state.spawnIndex) % widths.length];
  const speed =
    state.spawnConfig.baseSpeed +
    ((state.nextPartId % 3) - 1) * state.spawnConfig.speedVariance;

  const part = createPart({
    id: state.nextPartId,
    lane,
    width,
    speed,
    materialIndex: state.nextPartId,
    shapeIndex: state.nextPartId + lane.id,
  });

  state.nextPartId += 1;
  state.spawnIndex += 1;
  state.parts.push(part);

  pushFeedback(
    state,
    `Incoming #${part.id}: ${part.width}mm ${part.material.name}`,
    '#c8a25a'
  );
  return part;
}

export function togglePartSortedPlaceholder(state, x, y) {
  for (let i = state.parts.length - 1; i >= 0; i--) {
    const p = state.parts[i];
    const halfW = p.visualWidth / 2 + 6;
    const halfH = p.visualHeight / 2 + 6;
    if (x >= p.x - halfW && x <= p.x + halfW && y >= p.y - halfH && y <= p.y + halfH) {
      p.markedSorted = !p.markedSorted;
      pushFeedback(
        state,
        `Part #${p.id} (${p.width}mm) ${p.markedSorted ? 'marked sorted' : 'unmarked'}`,
        p.markedSorted ? '#e1be75' : '#dfd0b4'
      );
      return p;
    }
  }
  return null;
}

export function selectLane(state, laneIndex) {
  if (state.mode !== GAME_STATES.PLAYING) {
    return null;
  }
  const caliper = selectCaliper(state.calipers, laneIndex);
  if (caliper) {
    state.selectedLaneIndex = laneIndex;
    pushFeedback(state, `Selected Lane ${laneIndex + 1} (${caliper.openingMm}mm)`, '#c8a25a');
  }
  return caliper;
}

export function adjustCaliper(state, deltaSteps) {
  if (state.mode !== GAME_STATES.PLAYING) {
    return null;
  }
  const result = adjustSelectedCaliper(state.calipers, deltaSteps);
  if (result && result.changed) {
    pushFeedback(
      state,
      `Lane ${result.caliper.laneId + 1} Caliper → ${result.caliper.openingMm}mm`,
      '#e1be75'
    );
  }
  return result;
}

