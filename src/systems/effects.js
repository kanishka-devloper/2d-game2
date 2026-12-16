export const MAX_PARTICLES = 48;
const DUST_COUNT = 18;

export function createEffectsState() {
  const ambientDust = [];
  for (let i = 0; i < DUST_COUNT; i++) {
    ambientDust.push({
      x: (i * 197) % 1280,
      y: (i * 113) % 720,
      vx: 6 + (i % 4) * 2.5,
      vy: 3 + (i % 3) * 1.5,
      size: 1.2 + (i % 3) * 0.6,
      alpha: 0.14 + (i % 4) * 0.04,
    });
  }

  return {
    ambientDust,
    particles: [],
    screenFade: 0.25,
  };
}

export function spawnBurst(effects, { x, y, color, count = 8 }) {
  if (!effects) {
    return;
  }
  for (let i = 0; i < count; i++) {
    if (effects.particles.length >= MAX_PARTICLES) {
      effects.particles.shift();
    }
    const angle = (Math.PI * 2 * i) / count + (i % 2) * 0.25;
    const speed = 42 + (i % 4) * 18;
    effects.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2.5 + (i % 3),
      color,
      ttl: 0.45,
      maxTtl: 0.45,
    });
  }
}

export function updateEffects(effects, dt) {
  if (!effects) {
    return;
  }
  if (effects.screenFade > 0) {
    effects.screenFade = Math.max(0, effects.screenFade - dt);
  }

  for (const d of effects.ambientDust) {
    d.x = (d.x + d.vx * dt) % 1280;
    d.y = (d.y + d.vy * dt) % 720;
  }

  for (let i = effects.particles.length - 1; i >= 0; i--) {
    const p = effects.particles[i];
    p.ttl -= dt;
    if (p.ttl <= 0) {
      effects.particles.splice(i, 1);
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
}
