export const DEFAULT_PLASTER_CONFIG = Object.freeze({
  initialMoisture: 100,
  dryingRatePerSec: 1.8,
  treatmentsMax: 3,
  treatmentRestoreAmount: 45,
  treatmentCooldownSec: 3.0,
});

export function getPlasterStage(moisture) {
  if (moisture <= 0) {
    return 'dry';
  }
  if (moisture <= 30) {
    return 'nearly_dry';
  }
  if (moisture <= 60) {
    return 'mid';
  }
  return 'fresh';
}

export function getResistanceCooldown(stage) {
  if (stage === 'dry') {
    return Infinity;
  }
  if (stage === 'nearly_dry') {
    return 0.24;
  }
  if (stage === 'mid') {
    return 0.14;
  }
  return 0;
}

export function createPlasterState(config = DEFAULT_PLASTER_CONFIG) {
  const moisture = Math.max(0, Math.min(100, config.initialMoisture ?? 100));
  const stage = getPlasterStage(moisture);
  return {
    moisture,
    dryingRatePerSec: config.dryingRatePerSec ?? 1.8,
    treatmentsLeft: config.treatmentsMax ?? 3,
    treatmentsMax: config.treatmentsMax ?? 3,
    treatmentRestoreAmount: config.treatmentRestoreAmount ?? 45,
    treatmentCooldownSec: config.treatmentCooldownSec ?? 3.0,
    cooldownRemaining: 0,
    adjustCooldownRemaining: 0,
    stage,
    locked: stage === 'dry',
  };
}

export function updatePlaster(plaster, dt) {
  plaster.moisture = Math.max(0, plaster.moisture - plaster.dryingRatePerSec * dt);
  if (plaster.cooldownRemaining > 0) {
    plaster.cooldownRemaining = Math.max(0, plaster.cooldownRemaining - dt);
  }
  if (plaster.adjustCooldownRemaining > 0) {
    plaster.adjustCooldownRemaining = Math.max(0, plaster.adjustCooldownRemaining - dt);
  }
  plaster.stage = getPlasterStage(plaster.moisture);
  plaster.locked = plaster.stage === 'dry';
}

export function applyLimeTreatment(plaster) {
  if (plaster.treatmentsLeft <= 0) {
    return { applied: false, reason: 'empty' };
  }
  if (plaster.cooldownRemaining > 0) {
    return { applied: false, reason: 'cooldown' };
  }
  if (plaster.moisture >= 100) {
    return { applied: false, reason: 'full' };
  }

  plaster.treatmentsLeft -= 1;
  plaster.moisture = Math.min(100, plaster.moisture + plaster.treatmentRestoreAmount);
  plaster.cooldownRemaining = plaster.treatmentCooldownSec;
  plaster.adjustCooldownRemaining = 0;
  plaster.stage = getPlasterStage(plaster.moisture);
  plaster.locked = plaster.stage === 'dry';
  return { applied: true, moisture: plaster.moisture, treatmentsLeft: plaster.treatmentsLeft };
}
