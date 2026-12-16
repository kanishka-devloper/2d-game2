export const DEFAULT_NOISE_CONFIG = Object.freeze({
  maxCombinedLevel: 100,
  actions: {
    caliper_fresh: { intensity: 16, duration: 0.7 },
    caliper_mid: { intensity: 28, duration: 0.85 },
    caliper_nearly_dry: { intensity: 44, duration: 1.0 },
    lime_treatment: { intensity: 24, duration: 0.8 },
    part_sorted: { intensity: 10, duration: 0.5 },
    part_rejected: { intensity: 58, duration: 1.1 },
  },
});

export function createNoiseState(config = DEFAULT_NOISE_CONFIG) {
  return {
    events: [],
    combinedLevel: 0,
    config,
  };
}

export function emitNoiseEvent(noiseState, { action, x, y, intensityOverride }) {
  const spec = noiseState.config.actions[action] ?? { intensity: 15, duration: 0.7 };
  const maxLevel = intensityOverride ?? spec.intensity;
  const event = {
    action,
    x,
    y,
    level: maxLevel,
    maxLevel,
    duration: spec.duration,
    age: 0,
  };
  noiseState.events.push(event);
  recomputeCombinedLevel(noiseState);
  return event;
}

export function updateNoise(noiseState, dt) {
  for (let i = noiseState.events.length - 1; i >= 0; i--) {
    const ev = noiseState.events[i];
    ev.age += dt;
    if (ev.age >= ev.duration) {
      noiseState.events.splice(i, 1);
    } else {
      ev.level = ev.maxLevel * (1 - ev.age / ev.duration);
    }
  }
  recomputeCombinedLevel(noiseState);
}

export function getActiveNoiseForSentries(noiseState) {
  return noiseState.events.map((ev) => ({
    x: ev.x,
    y: ev.y,
    level: ev.level,
  }));
}

function recomputeCombinedLevel(noiseState) {
  let total = 0;
  for (const ev of noiseState.events) {
    total += ev.level;
  }
  noiseState.combinedLevel = Math.min(noiseState.config.maxCombinedLevel, total);
}
