export const DEFAULT_SENTRY_CONFIGS = [
  {
    id: 1,
    x: 340,
    y: 298,
    minX: 200,
    maxX: 980,
    speed: 64,
    direction: 1,
    detectionRadius: 180,
    investigateThreshold: 30,
    alertThreshold: 70,
    investigateDuration: 2.5,
    alertDuration: 2.0,
  },
];

export function createSentries(configs = DEFAULT_SENTRY_CONFIGS) {
  return configs.map((cfg) => ({
    id: cfg.id,
    x: cfg.x,
    y: cfg.y,
    minX: cfg.minX,
    maxX: cfg.maxX,
    speed: cfg.speed,
    direction: cfg.direction ?? 1,
    detectionRadius: cfg.detectionRadius ?? 180,
    investigateThreshold: cfg.investigateThreshold ?? 30,
    alertThreshold: cfg.alertThreshold ?? 70,
    investigateDuration: cfg.investigateDuration ?? 2.5,
    alertDuration: cfg.alertDuration ?? 2.0,
    state: 'patrol', // 'patrol' | 'investigate' | 'alert'
    targetX: cfg.x,
    stateTimer: 0,
  }));
}

export function updateSentries(sentries, noiseEvents, dt) {
  const events = [];

  for (const sentry of sentries) {
    // Check incoming noise events within detection radius
    for (const noise of noiseEvents) {
      const dx = noise.x - sentry.x;
      const dy = noise.y - sentry.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= sentry.detectionRadius) {
        if (noise.level >= sentry.alertThreshold) {
          if (sentry.state !== 'alert') {
            events.push({ sentryId: sentry.id, type: 'alert' });
          }
          sentry.state = 'alert';
          sentry.targetX = Math.max(sentry.minX, Math.min(sentry.maxX, noise.x));
          sentry.stateTimer = sentry.alertDuration;
        } else if (noise.level >= sentry.investigateThreshold && sentry.state !== 'alert') {
          if (sentry.state !== 'investigate') {
            events.push({ sentryId: sentry.id, type: 'investigate' });
          }
          sentry.state = 'investigate';
          sentry.targetX = Math.max(sentry.minX, Math.min(sentry.maxX, noise.x));
          sentry.stateTimer = sentry.investigateDuration;
        }
      }
    }

    // Update movement and state timers
    if (sentry.state === 'patrol') {
      sentry.x += sentry.speed * sentry.direction * dt;
      if (sentry.x >= sentry.maxX) {
        sentry.x = sentry.maxX;
        sentry.direction = -1;
      } else if (sentry.x <= sentry.minX) {
        sentry.x = sentry.minX;
        sentry.direction = 1;
      }
    } else {
      const diff = sentry.targetX - sentry.x;
      const moveSpeed = sentry.state === 'alert' ? sentry.speed * 1.35 : sentry.speed * 1.1;
      if (Math.abs(diff) > 4) {
        sentry.direction = diff >= 0 ? 1 : -1;
        sentry.x += sentry.direction * Math.min(Math.abs(diff), moveSpeed * dt);
      }
      sentry.stateTimer -= dt;
      if (sentry.stateTimer <= 0) {
        sentry.state = 'patrol';
        sentry.stateTimer = 0;
        events.push({ sentryId: sentry.id, type: 'return' });
      }
    }
  }

  return events;
}
