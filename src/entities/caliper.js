export const DEFAULT_CALIPER_CONFIG = Object.freeze({
  stationX: 760,
  initialOpeningMm: 22,
  minMm: 10,
  maxMm: 40,
  stepMm: 1,
  toleranceMm: 1,
});

export function createCalipers(lanes, config = DEFAULT_CALIPER_CONFIG) {
  return lanes.map((lane, index) => ({
    laneId: lane.id,
    x: config.stationX,
    y: lane.centerY,
    openingMm: config.initialOpenings?.[index] ?? config.initialOpeningMm,
    minMm: config.minMm,
    maxMm: config.maxMm,
    stepMm: config.stepMm,
    toleranceMm: config.toleranceMm ?? 1,
    selected: index === 0,
    adjustPulse: 0,
    measurePulse: 0,
    lastOutcome: null,
  }));
}

export function selectCaliper(calipers, laneIndex) {
  if (laneIndex < 0 || laneIndex >= calipers.length) {
    return null;
  }
  for (let i = 0; i < calipers.length; i++) {
    calipers[i].selected = i === laneIndex;
  }
  return calipers[laneIndex];
}

export function adjustSelectedCaliper(calipers, deltaSteps) {
  const active = calipers.find((c) => c.selected);
  if (!active) {
    return null;
  }
  const nextOpening = Math.max(
    active.minMm,
    Math.min(active.maxMm, active.openingMm + deltaSteps * active.stepMm)
  );
  const changed = nextOpening !== active.openingMm;
  active.openingMm = nextOpening;
  if (changed) {
    active.adjustPulse = 1;
  }
  return { caliper: active, changed };
}

export function evaluatePartAtCaliper(part, caliper) {
  const diff = Math.abs(part.width - caliper.openingMm);
  return {
    matched: diff <= caliper.toleranceMm,
    diff,
    partWidth: part.width,
    caliperOpening: caliper.openingMm,
  };
}

export function updateCalipers(calipers, dt) {
  for (const caliper of calipers) {
    if (caliper.adjustPulse > 0) {
      caliper.adjustPulse = Math.max(0, caliper.adjustPulse - dt * 4);
    }
    if (caliper.measurePulse > 0) {
      caliper.measurePulse = Math.max(0, caliper.measurePulse - dt * 2.5);
    }
  }
}
