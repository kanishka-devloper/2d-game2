import { evaluatePartAtCaliper } from './caliper.js';
import { emitNoiseEvent } from '../systems/noise.js';
import { spawnBurst } from '../systems/effects.js';

const MATERIALS = [
  { name: 'travertine', fill: '#dfd0b4', stroke: '#8c7656', vein: '#cbb894' },
  { name: 'terracotta', fill: '#c46a47', stroke: '#73341d', vein: '#a95131' },
  { name: 'marble', fill: '#eae4d7', stroke: '#7b7467', vein: '#c4bdb0' },
  { name: 'slate', fill: '#6c7570', stroke: '#3a403d', vein: '#555d59' },
];

const SHAPES = ['hex', 'trapezoid', 'oct', 'arch'];

export function createPart({ id, lane, width, speed, materialIndex, shapeIndex }) {
  const mat = MATERIALS[materialIndex % MATERIALS.length];
  const shape = SHAPES[shapeIndex % SHAPES.length];
  const visualWidth = Math.max(44, Math.min(86, width * 2.4));
  const visualHeight = 46;

  return {
    id,
    laneId: lane.id,
    width,
    visualWidth,
    visualHeight,
    x: lane.startX - visualWidth * 0.5,
    y: lane.centerY,
    speed,
    direction: lane.direction,
    material: mat,
    shape,
    status: 'moving', // 'moving' | 'sorted' | 'rejected'
    measured: false,
    rejectTimer: 0,
    alpha: 1,
  };
}

export function updateParts(state, dt) {
  const minGap = 28;
  const toRemove = new Set();

  for (const lane of state.lanes) {
    if (lane.pulseTimer > 0) {
      lane.pulseTimer = Math.max(0, lane.pulseTimer - dt);
    }

    const caliper = state.calipers[lane.id];
    const laneParts = state.parts
      .filter((p) => p.laneId === lane.id && (p.status === 'moving' || p.status === 'sorted'))
      .sort((a, b) => (lane.direction >= 0 ? b.x - a.x : a.x - b.x));

    for (let i = 0; i < laneParts.length; i++) {
      const part = laneParts[i];
      let nextX = part.x + part.speed * part.direction * dt;

      // Prevent overlapping with the part ahead in the same lane
      if (i > 0) {
        const ahead = laneParts[i - 1];
        const requiredGap = (ahead.visualWidth + part.visualWidth) / 2 + minGap;
        if (lane.direction >= 0) {
          nextX = Math.min(nextX, ahead.x - requiredGap);
        } else {
          nextX = Math.max(nextX, ahead.x + requiredGap);
        }
      }

      part.x = nextX;

      // Measurement at caliper station (once per part)
      if (!part.measured && caliper) {
        const crossedCaliper =
          lane.direction >= 0 ? part.x >= caliper.x : part.x <= caliper.x;
        if (crossedCaliper) {
          part.measured = true;
          const result = evaluatePartAtCaliper(part, caliper);
          caliper.measurePulse = 1;
          caliper.lastOutcome = result.matched ? 'match' : 'reject';

          if (result.matched) {
            part.status = 'sorted';
            state.stats.sorted += 1;
            emitNoiseEvent(state.noise, {
              action: 'part_sorted',
              x: caliper.x,
              y: caliper.y,
            });
            state.onAudioEvent?.('part_sorted');
            spawnBurst(state.effects, {
              x: caliper.x,
              y: caliper.y,
              color: '#e1be75',
              count: 8,
            });
            pushFeedback(
              state,
              `✓ #${part.id}: ${result.partWidth}mm vs ${result.caliperOpening}mm (Δ${result.diff}mm)`,
              '#e1be75'
            );
          } else {
            part.status = 'rejected';
            part.rejectTimer = 0.35;
            state.stats.rejected += 1;
            emitNoiseEvent(state.noise, {
              action: 'part_rejected',
              x: caliper.x,
              y: caliper.y,
            });
            state.onAudioEvent?.('part_rejected');
            spawnBurst(state.effects, {
              x: caliper.x,
              y: caliper.y,
              color: '#e07a5f',
              count: 10,
            });
            pushFeedback(
              state,
              `✗ #${part.id}: ${result.partWidth}mm vs ${result.caliperOpening}mm (Δ${result.diff}mm)`,
              '#e07a5f'
            );
          }
        }
      }

      // Check destination arrival for sorted parts
      if (part.status === 'sorted') {
        const reachedDest =
          lane.direction >= 0
            ? part.x >= lane.destinationX + lane.destinationWidth * 0.45
            : part.x <= lane.destinationX + lane.destinationWidth * 0.55;

        if (reachedDest) {
          lane.pulseTimer = 0.45;
          toRemove.add(part.id);
        }
      }
    }
  }

  // Animate and clean up rejected parts
  for (const part of state.parts) {
    if (part.status === 'rejected') {
      part.rejectTimer -= dt;
      part.y += 45 * dt;
      part.alpha = Math.max(0, part.rejectTimer / 0.35);
      if (part.rejectTimer <= 0) {
        toRemove.add(part.id);
      }
    }
  }

  if (toRemove.size > 0) {
    state.parts = state.parts.filter((p) => !toRemove.has(p.id));
  }
}

export function pushFeedback(state, text, color = '#f3e7cf') {
  state.feedback.unshift({
    text,
    color,
    ttl: 2.4,
  });
  if (state.feedback.length > 4) {
    state.feedback.length = 4;
  }
}
