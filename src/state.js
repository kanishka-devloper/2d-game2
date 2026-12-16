import { createLanes, DEFAULT_LANE_CONFIGS } from './entities/lane.js';
import { createPart, updateParts, pushFeedback } from './entities/part.js';
import {
  createCalipers,
  selectCaliper,
  adjustSelectedCaliper,
  updateCalipers,
} from './entities/caliper.js';
import {
  createPlasterState,
  updatePlaster,
  applyLimeTreatment,
  getResistanceCooldown,
  DEFAULT_PLASTER_CONFIG,
} from './systems/plaster.js';
import {
  createSentries,
  updateSentries,
  DEFAULT_SENTRY_CONFIGS,
} from './entities/sentry.js';
import {
  createNoiseState,
  emitNoiseEvent,
  updateNoise,
  getActiveNoiseForSentries,
  DEFAULT_NOISE_CONFIG,
} from './systems/noise.js';

export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  WON: 'WON',
  LOST: 'LOST',
});

export const DEFAULT_SPAWN_CONFIG = Object.freeze({
  spawnInterval: 2.4,
  partWidths: [14, 18, 22, 26, 30, 34],
  baseSpeed: 88,
  speedVariance: 12,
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
    plaster: createPlasterState(DEFAULT_PLASTER_CONFIG),
    sentries: createSentries(DEFAULT_SENTRY_CONFIGS),
    noise: createNoiseState(DEFAULT_NOISE_CONFIG),
    audioMuted: false,
    onAudioEvent: null,
    selectedLaneIndex: 0,
    parts: [],
    nextPartId: 1,
    spawnTimer: 0.6,
    spawnIndex: 0,
    spawnConfig: { ...spawnConfig },
    stats: {
      sorted: 0,
      rejected: 0,
      quota: 12,
    },
    feedback: [],
  };
}

export function resetGameplayState(state) {
  state.lanes = createLanes(DEFAULT_LANE_CONFIGS);
  state.calipers = createCalipers(state.lanes);
  state.plaster = createPlasterState(DEFAULT_PLASTER_CONFIG);
  state.sentries = createSentries(DEFAULT_SENTRY_CONFIGS);
  state.noise = createNoiseState(DEFAULT_NOISE_CONFIG);
  state.selectedLaneIndex = 0;
  state.parts = [];
  state.nextPartId = 1;
  state.spawnTimer = 0.6;
  state.spawnIndex = 0;
  state.stats = {
    sorted: 0,
    rejected: 0,
    quota: 12,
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
  updatePlaster(state.plaster, dt);
  updateNoise(state.noise, dt);

  const sentryEvents = updateSentries(
    state.sentries,
    getActiveNoiseForSentries(state.noise),
    dt
  );
  for (const ev of sentryEvents) {
    if (ev.type === 'alert') {
      state.onAudioEvent?.('sentry_alert');
      pushFeedback(state, `Sentry #${ev.sentryId} ALERTED by loud noise!`, '#e07a5f');
    } else if (ev.type === 'investigate') {
      state.onAudioEvent?.('sentry_investigate');
      pushFeedback(state, `Sentry #${ev.sentryId} investigating sound...`, '#e1be75');
    } else if (ev.type === 'return') {
      pushFeedback(state, `Sentry #${ev.sentryId} returned to patrol`, '#dfd0b4');
    }
  }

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
  if (state.plaster.locked) {
    pushFeedback(state, 'Plaster dried! Apply Lime [L] to unlock calipers', '#e07a5f');
    return { caliper: null, changed: false, blocked: 'dry' };
  }
  if (state.plaster.adjustCooldownRemaining > 0) {
    return { caliper: null, changed: false, blocked: 'resistance' };
  }

  const result = adjustSelectedCaliper(state.calipers, deltaSteps);
  if (result && result.changed) {
    state.plaster.adjustCooldownRemaining = getResistanceCooldown(state.plaster.stage);
    const noiseAction =
      state.plaster.stage === 'nearly_dry'
        ? 'caliper_nearly_dry'
        : state.plaster.stage === 'mid'
        ? 'caliper_mid'
        : 'caliper_fresh';
    emitNoiseEvent(state.noise, {
      action: noiseAction,
      x: result.caliper.x,
      y: result.caliper.y,
    });
    state.onAudioEvent?.('caliper_adjust');
    pushFeedback(
      state,
      `Lane ${result.caliper.laneId + 1} Caliper → ${result.caliper.openingMm}mm`,
      '#e1be75'
    );
  }
  return result;
}

export function applyTreatment(state) {
  if (state.mode !== GAME_STATES.PLAYING) {
    return null;
  }
  const res = applyLimeTreatment(state.plaster);
  if (res.applied) {
    const activeCaliper = state.calipers[state.selectedLaneIndex] ?? state.calipers[0];
    if (activeCaliper) {
      emitNoiseEvent(state.noise, {
        action: 'lime_treatment',
        x: activeCaliper.x,
        y: activeCaliper.y,
      });
    }
    state.onAudioEvent?.('lime_treatment');
    pushFeedback(
      state,
      `Fresh lime applied! Moisture ${Math.round(res.moisture)}% (${res.treatmentsLeft} left)`,
      '#8fc0a9'
    );
  } else if (res.reason === 'empty') {
    pushFeedback(state, 'No lime treatments remaining!', '#e07a5f');
  } else if (res.reason === 'cooldown') {
    pushFeedback(
      state,
      `Lime bucket refilling (${state.plaster.cooldownRemaining.toFixed(1)}s)`,
      '#c8a25a'
    );
  }
  return res;
}

