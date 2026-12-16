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
    status: 'moving', // 'moving' | 'sorted' | 'unsorted'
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

    const laneParts = state.parts
      .filter((p) => p.laneId === lane.id && p.status === 'moving')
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

      // Check destination arrival
      const reachedDest =
        lane.direction >= 0
          ? part.x >= lane.destinationX + lane.destinationWidth * 0.45
          : part.x <= lane.destinationX + lane.destinationWidth * 0.55;

      if (reachedDest) {
        part.status = part.markedSorted ? 'sorted' : 'unsorted';
        lane.pulseTimer = 0.45;
        state.stats.arrived += 1;
        if (part.status === 'sorted') {
          state.stats.sortedPlaceholder += 1;
        } else {
          state.stats.unsortedPlaceholder += 1;
        }
        pushFeedback(
          state,
          `Part #${part.id} (${part.width}mm) → ${lane.label.split('·')[0].trim()}`,
          part.status === 'sorted' ? '#e1be75' : '#dfd0b4'
        );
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
