import { GAME_STATES } from '../state.js';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../input.js';
import { LEVELS } from '../levels.js';
import { isLevelUnlocked, isLevelCompleted, TOTAL_LEVELS } from '../systems/campaign.js';

const PALETTE = {
  parchmentLight: '#f3e7cf',
  parchmentMid: '#e4d1ae',
  parchmentDark: '#c9b186',
  terracotta: '#b85d3b',
  terracottaDeep: '#7d3922',
  goldMuted: '#c8a25a',
  goldBright: '#e1be75',
  timberDark: '#2c1e16',
  timberMid: '#432e21',
  timberLight: '#5f4331',
  ink: '#241811',
  inkMuted: '#5b4636',
};

export function renderFrame(ctx, state) {
  ctx.save();
  ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  drawDomeBackdrop(ctx, state.elapsedTime);
  drawTimberScaffold(ctx);
  drawLanes(ctx, state.lanes);
  drawParts(ctx, state.parts);
  drawCalipers(ctx, state.calipers, state.plaster);
  drawNoiseWaves(ctx, state.noise.events);
  drawEffects(ctx, state.effects);
  drawSentries(ctx, state.sentries, state.elapsedTime);

  if (state.mode === GAME_STATES.MENU) {
    drawMenuOverlay(ctx, state.elapsedTime);
  } else if (state.mode === GAME_STATES.HOW_TO_PLAY) {
    drawHowToPlayScreen(ctx);
  } else if (state.mode === GAME_STATES.LEVEL_SELECT) {
    drawLevelSelectScreen(ctx, state);
  } else if (state.mode === GAME_STATES.PLAYING) {
    drawPlayingHud(ctx, state);
    drawFeedbackBar(ctx, state);
    if (state.levelIntroTimer > 0) {
      drawLevelIntroBanner(ctx, state.currentLevel);
    }
  } else if (state.mode === GAME_STATES.PAUSED) {
    drawPlayingHud(ctx, state);
    drawFeedbackBar(ctx, state);
    drawStatusModal(ctx, 'WORK PAUSED', 'Press Esc or Enter to resume');
  } else if (state.mode === GAME_STATES.WON) {
    if (state.currentLevelId >= TOTAL_LEVELS) {
      drawStatusModal(
        ctx,
        'MASTER OF THE DOME',
        'Campaign Complete! Press Enter to view Level Select'
      );
    } else {
      drawStatusModal(
        ctx,
        `LEVEL ${state.currentLevelId} COMPLETE`,
        'Press Enter or Space for Next Level'
      );
    }
  } else if (state.mode === GAME_STATES.LOST) {
    drawStatusModal(ctx, 'TIME EXPIRED', 'Press Enter or Space to Retry Level');
  }

  if (state.effects?.screenFade > 0) {
    const fadeAlpha = Math.min(0.45, state.effects.screenFade * 1.8);
    ctx.fillStyle = `rgba(27, 20, 16, ${fadeAlpha})`;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }

  ctx.restore();
}

function drawDomeBackdrop(ctx, elapsedTime) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
  skyGrad.addColorStop(0, PALETTE.parchmentLight);
  skyGrad.addColorStop(0.58, PALETTE.parchmentMid);
  skyGrad.addColorStop(1, PALETTE.parchmentDark);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.save();
  ctx.translate(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT + 40);
  ctx.strokeStyle = 'rgba(184, 93, 59, 0.16)';
  ctx.lineWidth = 2;

  for (let r = 240; r <= 680; r += 110) {
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }

  const ribCount = 8;
  for (let i = 1; i < ribCount; i++) {
    const angle = Math.PI + (Math.PI * i) / ribCount;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * 720, Math.sin(angle) * 720);
    ctx.stroke();
  }

  ctx.restore();

  const pulse = 0.05 + Math.sin(elapsedTime * 0.8) * 0.015;
  const oculusGrad = ctx.createRadialGradient(640, 90, 20, 640, 260, 420);
  oculusGrad.addColorStop(0, `rgba(225, 190, 117, ${pulse + 0.16})`);
  oculusGrad.addColorStop(1, 'rgba(225, 190, 117, 0)');
  ctx.fillStyle = oculusGrad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
}

function drawTimberScaffold(ctx) {
  const postXs = [100, 360, 920, 1180];
  for (const x of postXs) {
    ctx.fillStyle = PALETTE.timberDark;
    ctx.fillRect(x - 10, 48, 20, LOGICAL_HEIGHT - 48);
    ctx.fillStyle = PALETTE.timberMid;
    ctx.fillRect(x - 6, 48, 6, LOGICAL_HEIGHT - 48);
  }

  ctx.strokeStyle = PALETTE.terracottaDeep;
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, LOGICAL_WIDTH - 36, LOGICAL_HEIGHT - 36);
  ctx.strokeStyle = PALETTE.goldMuted;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(26, 26, LOGICAL_WIDTH - 52, LOGICAL_HEIGHT - 52);
}

function drawLanes(ctx, lanes) {
  for (const lane of lanes) {
    const laneW = lane.endX - lane.startX;

    // Stone/parchment channel bed
    ctx.fillStyle = 'rgba(243, 231, 207, 0.72)';
    ctx.fillRect(lane.startX, lane.y, laneW, lane.height);

    // Timber top & bottom guide rails
    ctx.fillStyle = PALETTE.timberDark;
    ctx.fillRect(lane.startX - 8, lane.y - 6, laneW + 16, 8);
    ctx.fillRect(lane.startX - 8, lane.y + lane.height - 2, laneW + 16, 8);

    // Subtle center guide line with direction chevrons
    ctx.strokeStyle = 'rgba(91, 70, 54, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(lane.startX + 18, lane.centerY);
    ctx.lineTo(lane.destinationX - 16, lane.centerY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Entry arch marker
    ctx.fillStyle = PALETTE.timberMid;
    ctx.fillRect(lane.startX - 10, lane.y + 8, 14, lane.height - 16);
    ctx.fillStyle = lane.accentColor;
    ctx.fillRect(lane.startX - 4, lane.y + 14, 4, lane.height - 28);

    // Destination alcove
    const pulseAlpha = lane.pulseTimer > 0 ? 0.28 * (lane.pulseTimer / 0.45) : 0;
    ctx.fillStyle = 'rgba(44, 30, 22, 0.14)';
    ctx.fillRect(lane.destinationX, lane.y + 4, lane.destinationWidth, lane.height - 8);
    if (pulseAlpha > 0) {
      ctx.fillStyle = `rgba(225, 190, 117, ${pulseAlpha})`;
      ctx.fillRect(lane.destinationX, lane.y + 4, lane.destinationWidth, lane.height - 8);
    }
    ctx.strokeStyle = lane.accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(lane.destinationX + 2, lane.y + 6, lane.destinationWidth - 4, lane.height - 12);

    // Lane emblem in destination zone
    drawLaneEmblem(ctx, lane.emblem, lane.destinationX + lane.destinationWidth / 2, lane.centerY, lane.accentColor);

    // Lane label
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = 'bold 12px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.fillText(lane.label, lane.startX + 12, lane.y + 18);
  }
}

function drawLaneEmblem(ctx, emblem, cx, cy, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (emblem === 'arch') {
    ctx.arc(cx, cy + 6, 14, Math.PI, 0);
    ctx.lineTo(cx + 14, cy + 14);
    ctx.moveTo(cx - 14, cy + 6);
    ctx.lineTo(cx - 14, cy + 14);
  } else if (emblem === 'rosette') {
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.moveTo(cx - 12, cy);
    ctx.lineTo(cx + 12, cy);
    ctx.moveTo(cx, cy - 12);
    ctx.lineTo(cx, cy + 12);
  } else {
    ctx.moveTo(cx - 12, cy - 12);
    ctx.lineTo(cx + 12, cy - 12);
    ctx.lineTo(cx + 8, cy + 12);
    ctx.lineTo(cx - 8, cy + 12);
    ctx.closePath();
  }
  ctx.stroke();
  ctx.restore();
}

function drawParts(ctx, parts) {
  for (const part of parts) {
    ctx.save();
    ctx.globalAlpha = part.alpha ?? 1;
    ctx.translate(part.x, part.y);

    const hw = part.visualWidth / 2;
    const hh = part.visualHeight / 2;

    // Drop shadow
    ctx.fillStyle = 'rgba(27, 20, 16, 0.24)';
    drawPartShapePath(ctx, part.shape, hw, hh, 2, 3);
    ctx.fill();

    // Main stone/ceramic body
    ctx.fillStyle = part.material.fill;
    drawPartShapePath(ctx, part.shape, hw, hh, 0, 0);
    ctx.fill();

    // Subtle material vein
    ctx.strokeStyle = part.material.vein;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.55, -hh * 0.2);
    ctx.lineTo(hw * 0.45, hh * 0.25);
    ctx.stroke();

    // Outer chisel border (gold if sorted, terracotta-red if rejected)
    if (part.status === 'sorted') {
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 3;
    } else if (part.status === 'rejected') {
      ctx.strokeStyle = '#e07a5f';
      ctx.lineWidth = 3;
    } else {
      ctx.strokeStyle = part.material.stroke;
      ctx.lineWidth = 2;
    }
    drawPartShapePath(ctx, part.shape, hw, hh, 0, 0);
    ctx.stroke();

    // Width measurement label
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 13px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${part.width}mm`, 0, 1);

    ctx.restore();
  }
}

function drawNoiseWaves(ctx, events) {
  for (const ev of events) {
    const progress = ev.age / ev.duration;
    const radius = 16 + progress * (40 + ev.maxLevel * 1.1);
    const alpha = Math.max(0, 0.55 * (1 - progress));
    ctx.save();
    ctx.strokeStyle =
      ev.maxLevel >= 40
        ? `rgba(224, 122, 95, ${alpha})`
        : `rgba(225, 190, 117, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ev.x, ev.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawEffects(ctx, effects) {
  if (!effects) {
    return;
  }
  for (const d of effects.ambientDust) {
    ctx.fillStyle = `rgba(243, 231, 207, ${d.alpha})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of effects.particles) {
    const alpha = Math.max(0, p.ttl / p.maxTtl);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    ctx.restore();
  }
}

function drawSentries(ctx, sentries, elapsedTime = 0) {
  for (const sentry of sentries) {
    ctx.save();
    ctx.translate(sentry.x, sentry.y);

    // Detection radius ring
    const ringColor =
      sentry.state === 'alert'
        ? 'rgba(224, 122, 95, 0.35)'
        : sentry.state === 'investigate'
        ? 'rgba(225, 190, 117, 0.3)'
        : 'rgba(200, 162, 90, 0.14)';
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, sentry.detectionRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Watchman cloak & silhouette
    ctx.fillStyle = PALETTE.timberDark;
    ctx.beginPath();
    ctx.moveTo(-10, 14);
    ctx.lineTo(10, 14);
    ctx.lineTo(6, -8);
    ctx.lineTo(-6, -8);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = PALETTE.parchmentMid;
    ctx.beginPath();
    ctx.arc(0, -13, 6, 0, Math.PI * 2);
    ctx.fill();

    // Facing lantern/halberd indicator with subtle sway
    const sway = Math.sin(elapsedTime * 3.5 + sentry.id) * 1.8;
    ctx.fillStyle = sentry.state === 'alert' ? '#e07a5f' : PALETTE.goldBright;
    ctx.beginPath();
    ctx.arc(sentry.direction * 11, -2 + sway, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // State badge
    if (sentry.state !== 'patrol') {
      ctx.fillStyle = sentry.state === 'alert' ? '#c04b38' : PALETTE.terracottaDeep;
      ctx.fillRect(-38, -38, 76, 16);
      ctx.fillStyle = PALETTE.parchmentLight;
      ctx.font = 'bold 10px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sentry.state === 'alert' ? 'ALERT!' : 'INVESTIGATE', 0, -30);
    }

    ctx.restore();
  }
}

function drawPartShapePath(ctx, shape, hw, hh, ox, oy) {
  ctx.beginPath();
  if (shape === 'trapezoid') {
    ctx.moveTo(-hw * 0.78 + ox, -hh + oy);
    ctx.lineTo(hw * 0.78 + ox, -hh + oy);
    ctx.lineTo(hw + ox, hh + oy);
    ctx.lineTo(-hw + ox, hh + oy);
    ctx.closePath();
  } else if (shape === 'hex') {
    ctx.moveTo(-hw * 0.65 + ox, -hh + oy);
    ctx.lineTo(hw * 0.65 + ox, -hh + oy);
    ctx.lineTo(hw + ox, oy);
    ctx.lineTo(hw * 0.65 + ox, hh + oy);
    ctx.lineTo(-hw * 0.65 + ox, hh + oy);
    ctx.lineTo(-hw + ox, oy);
    ctx.closePath();
  } else if (shape === 'oct') {
    const c = 8;
    ctx.moveTo(-hw + c + ox, -hh + oy);
    ctx.lineTo(hw - c + ox, -hh + oy);
    ctx.lineTo(hw + ox, -hh + c + oy);
    ctx.lineTo(hw + ox, hh - c + oy);
    ctx.lineTo(hw - c + ox, hh + oy);
    ctx.lineTo(-hw + c + ox, hh + oy);
    ctx.lineTo(-hw + ox, hh - c + oy);
    ctx.lineTo(-hw + ox, -hh + c + oy);
    ctx.closePath();
  } else {
    // arch
    ctx.moveTo(-hw + ox, hh + oy);
    ctx.lineTo(-hw + ox, -hh * 0.25 + oy);
    ctx.quadraticCurveTo(ox, -hh * 1.25 + oy, hw + ox, -hh * 0.25 + oy);
    ctx.lineTo(hw + ox, hh + oy);
    ctx.closePath();
  }
}

function drawMenuOverlay(ctx, elapsedTime) {
  ctx.fillStyle = 'rgba(27, 20, 16, 0.56)';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  const cardW = 620;
  const cardH = 300;
  const cardX = (LOGICAL_WIDTH - cardW) / 2;
  const cardY = (LOGICAL_HEIGHT - cardH) / 2;

  ctx.fillStyle = PALETTE.parchmentLight;
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = PALETTE.terracottaDeep;
  ctx.lineWidth = 4;
  ctx.strokeRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = PALETTE.goldMuted;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cardX + 10, cardY + 10, cardW - 20, cardH - 20);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.terracottaDeep;
  ctx.font = 'bold 46px Georgia, "Times New Roman", serif';
  ctx.fillText('FRESCO CALIPER', LOGICAL_WIDTH / 2, cardY + 106);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = 'italic 20px Georgia, "Times New Roman", serif';
  ctx.fillText('Renaissance Dome-Scaffold Strategy', LOGICAL_WIDTH / 2, cardY + 146);

  const btnW = 240;
  const btnH = 48;
  const btnX = (LOGICAL_WIDTH - btnW) / 2;
  const btnY = cardY + 190;
  const pulse = 0.88 + Math.sin(elapsedTime * 3) * 0.12;

  ctx.fillStyle = PALETTE.terracotta;
  ctx.fillRect(btnX, btnY, btnW, btnH);
  ctx.strokeStyle = PALETTE.goldBright;
  ctx.lineWidth = 2;
  ctx.strokeRect(btnX, btnY, btnW, btnH);

  ctx.fillStyle = `rgba(243, 231, 207, ${pulse})`;
  ctx.font = 'bold 18px Georgia, "Times New Roman", serif';
  ctx.fillText('BEGIN WORK', LOGICAL_WIDTH / 2, btnY + 30);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '14px Georgia, "Times New Roman", serif';
  ctx.fillText('Click or press Enter / Space to enter  |  [H] HOW TO PLAY', LOGICAL_WIDTH / 2, cardY + 272);
}

function drawHowToPlayScreen(ctx) {
  ctx.fillStyle = 'rgba(27, 20, 16, 0.72)';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  const w = 780;
  const h = 490;
  const x = (LOGICAL_WIDTH - w) / 2;
  const y = (LOGICAL_HEIGHT - h) / 2;

  ctx.fillStyle = PALETTE.parchmentLight;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.terracottaDeep;
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.goldMuted;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.terracottaDeep;
  ctx.font = 'bold 30px Georgia, "Times New Roman", serif';
  ctx.fillText('HOW TO PLAY — WORKSHOP GUIDE', LOGICAL_WIDTH / 2, y + 54);

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.terracottaDeep;
  ctx.font = 'bold 16px Georgia, "Times New Roman", serif';
  ctx.fillText('OBJECTIVE', x + 44, y + 100);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '15px Georgia, "Times New Roman", serif';
  ctx.fillText('Sort incoming stone parts into their lane and match their width within ±1 mm', x + 44, y + 124);
  ctx.fillText('until you reach the level quota before the timer expires.', x + 44, y + 146);

  ctx.fillStyle = PALETTE.terracottaDeep;
  ctx.font = 'bold 16px Georgia, "Times New Roman", serif';
  ctx.fillText('CONTROLS', x + 44, y + 190);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '15px Georgia, "Times New Roman", serif';
  ctx.fillText('• 1, 2, 3 : Select sorting lane', x + 44, y + 216);
  ctx.fillText('• [  /  ] : Decrease or increase caliper opening by 1 mm', x + 44, y + 240);
  ctx.fillText('• L : Apply fresh lime treatment to moisten drying plaster', x + 44, y + 264);
  ctx.fillText('• M : Mute / unmute audio    |    Esc : Pause / resume', x + 44, y + 288);

  ctx.fillStyle = PALETTE.terracottaDeep;
  ctx.font = 'bold 16px Georgia, "Times New Roman", serif';
  ctx.fillText('HAZARDS', x + 44, y + 332);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '15px Georgia, "Times New Roman", serif';
  ctx.fillText('• Drying Plaster: Harder to adjust as it dries; locks calipers at 0%.', x + 44, y + 358);
  ctx.fillText('• Sentries: Loud rejections & dry scrapes alert sentries (-4s time penalty).', x + 44, y + 382);

  const btnW = 240;
  const btnH = 44;
  const btnX = (LOGICAL_WIDTH - btnW) / 2;
  const btnY = y + h - 72;
  ctx.fillStyle = PALETTE.terracotta;
  ctx.fillRect(btnX, btnY, btnW, btnH);
  ctx.strokeStyle = PALETTE.goldBright;
  ctx.lineWidth = 2;
  ctx.strokeRect(btnX, btnY, btnW, btnH);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.parchmentLight;
  ctx.font = 'bold 17px Georgia, "Times New Roman", serif';
  ctx.fillText('START', LOGICAL_WIDTH / 2, btnY + 28);
}

function drawPlayingHud(ctx, state) {
  const hudX = 42;
  const hudY = 28;
  const hudW = LOGICAL_WIDTH - 84;
  const hudH = 62;

  ctx.fillStyle = 'rgba(36, 24, 17, 0.90)';
  ctx.fillRect(hudX, hudY, hudW, hudH);
  ctx.strokeStyle = PALETTE.goldMuted;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(hudX, hudY, hudW, hudH);

  // 1. Campaign / Level & Timer
  const lvlLabel = state.currentLevel
    ? `LVL ${state.currentLevel.id}: ${state.currentLevel.title.toUpperCase()}`
    : 'FRESCO CALIPER';
  ctx.fillStyle = PALETTE.parchmentLight;
  ctx.font = 'bold 14px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.fillText(lvlLabel, 58, 50);

  const timeSec = Math.ceil(state.timeRemainingSec ?? 0);
  const lowTime = timeSec <= 15;
  ctx.fillStyle = lowTime ? '#e07a5f' : PALETTE.goldBright;
  ctx.font = 'bold 13px Georgia, "Times New Roman", serif';
  ctx.fillText(lowTime ? `⏱ TIME: ${timeSec}s (LOW)` : `TIME: ${timeSec}s`, 58, 73);

  // 2. Sorting Progress
  const quotaMet = state.stats.sorted >= state.stats.quota;
  ctx.fillStyle = quotaMet ? '#8fc0a9' : PALETTE.parchmentLight;
  ctx.font = 'bold 13px Georgia, "Times New Roman", serif';
  ctx.fillText(
    quotaMet
      ? `✓ QUOTA: ${state.stats.sorted}/${state.stats.quota}`
      : `QUOTA: ${state.stats.sorted}/${state.stats.quota}`,
    315,
    50
  );
  ctx.fillStyle = state.stats.rejected > 0 ? '#e07a5f' : PALETTE.parchmentDark;
  ctx.font = '12px Georgia, "Times New Roman", serif';
  ctx.fillText(`REJECTED: ${state.stats.rejected}`, 315, 73);

  // 3. Plaster Condition
  const plaster = state.plaster;
  const pct = Math.round(plaster.moisture);
  const barX = 475;
  const barY = 39;
  const barW = 130;
  const barH = 14;
  ctx.fillStyle = 'rgba(27, 20, 16, 0.75)';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle =
    plaster.stage === 'dry'
      ? '#c04b38'
      : plaster.stage === 'nearly_dry'
      ? '#e07a5f'
      : plaster.stage === 'mid'
      ? '#c8a25a'
      : '#8fc0a9';
  ctx.fillRect(barX + 2, barY + 2, ((barW - 4) * pct) / 100, barH - 4);
  ctx.strokeStyle = PALETTE.goldMuted;
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, barY, barW, barH);

  const stageLabel =
    plaster.stage === 'dry'
      ? 'LOCKED'
      : plaster.stage === 'nearly_dry'
      ? 'CRITICAL'
      : plaster.stage === 'mid'
      ? 'FIRMING'
      : 'FRESH';
  ctx.fillStyle = plaster.stage === 'dry' || plaster.stage === 'nearly_dry' ? '#e07a5f' : PALETTE.parchmentLight;
  ctx.font = 'bold 12px Georgia, "Times New Roman", serif';
  ctx.fillText(`PLASTER ${pct}% (${stageLabel})`, barX + barW + 10, 50);

  ctx.fillStyle = plaster.treatmentsLeft > 0 ? PALETTE.goldBright : '#e07a5f';
  ctx.font = '12px Georgia, "Times New Roman", serif';
  ctx.fillText(`LIME [L]: ${plaster.treatmentsLeft}/${plaster.treatmentsMax}`, barX, 73);

  // 4. Stealth & Audio
  const noisePct = Math.round(state.noise.combinedLevel);
  let sentryText = 'SENTRY: NONE';
  let sentryColor = PALETTE.parchmentDark;
  if (state.sentries.length > 0) {
    if (state.sentries.some((s) => s.state === 'alert')) {
      sentryText = '‼ SENTRY: ALERT';
      sentryColor = '#e07a5f';
    } else if (state.sentries.some((s) => s.state === 'investigate')) {
      sentryText = '⚠ SENTRY: INVESTIGATE';
      sentryColor = PALETTE.goldBright;
    } else {
      sentryText = 'SENTRY: PATROL';
      sentryColor = '#8fc0a9';
    }
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = noisePct >= 60 ? '#e07a5f' : PALETTE.parchmentLight;
  ctx.font = 'bold 12px Georgia, "Times New Roman", serif';
  ctx.fillText(`NOISE: ${noisePct}%  |  `, LOGICAL_WIDTH - 205, 50);

  ctx.fillStyle = sentryColor;
  ctx.fillText(sentryText, LOGICAL_WIDTH - 58, 50);

  const audioLabel = state.audioMuted ? 'MUTED' : 'ON';
  ctx.fillStyle = state.audioMuted ? '#e07a5f' : PALETTE.parchmentDark;
  ctx.font = '12px Georgia, "Times New Roman", serif';
  ctx.fillText(`AUDIO [M]: ${audioLabel}  |  ESC: PAUSE`, LOGICAL_WIDTH - 58, 73);
}

function drawFeedbackBar(ctx, state) {
  ctx.fillStyle = 'rgba(36, 24, 17, 0.88)';
  ctx.fillRect(42, 632, LOGICAL_WIDTH - 84, 42);
  ctx.strokeStyle = PALETTE.goldMuted;
  ctx.lineWidth = 1;
  ctx.strokeRect(42, 632, LOGICAL_WIDTH - 84, 42);

  // Caliper network pills
  let pillX = 56;
  ctx.font = 'bold 12px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.parchmentDark;
  ctx.fillText('CALIPERS:', pillX, 657);
  pillX += 78;

  for (let i = 0; i < state.calipers.length; i++) {
    const c = state.calipers[i];
    ctx.fillStyle = c.selected ? PALETTE.terracotta : 'rgba(27, 20, 16, 0.7)';
    ctx.fillRect(pillX, 642, 74, 22);
    ctx.strokeStyle = c.selected ? PALETTE.goldBright : PALETTE.goldMuted;
    ctx.lineWidth = c.selected ? 1.5 : 1;
    ctx.strokeRect(pillX, 642, 74, 22);

    ctx.fillStyle = PALETTE.parchmentLight;
    ctx.textAlign = 'center';
    ctx.fillText(`[${i + 1}] ${c.openingMm}mm`, pillX + 37, 657);
    pillX += 82;
  }

  // Latest workshop log
  const latest = state.feedback?.[0];
  if (latest) {
    ctx.fillStyle = latest.color;
    ctx.font = '13px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.fillText(latest.text, pillX + 12, 657);
  }

  ctx.fillStyle = PALETTE.parchmentDark;
  ctx.font = '12px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'right';
  ctx.fillText('1-3: Lane · [/]: ±1mm · L: Lime', LOGICAL_WIDTH - 56, 657);
}

function drawCalipers(ctx, calipers, plaster) {
  for (const caliper of calipers) {
    ctx.save();
    ctx.translate(caliper.x, caliper.y);

    const halfGap = Math.max(12, Math.min(42, caliper.openingMm * 0.95));
    const isSelected = caliper.selected;
    const pulse = caliper.adjustPulse;

    // Measurement outcome flash
    if (caliper.measurePulse > 0) {
      const flashColor =
        caliper.lastOutcome === 'match'
          ? `rgba(225, 190, 117, ${caliper.measurePulse * 0.45})`
          : `rgba(224, 122, 95, ${caliper.measurePulse * 0.45})`;
      ctx.fillStyle = flashColor;
      ctx.fillRect(-26, -48, 52, 96);
    }

    // Selected lane highlight halo
    if (isSelected) {
      ctx.fillStyle = `rgba(225, 190, 117, ${0.14 + pulse * 0.18})`;
      ctx.fillRect(-34, -52, 68, 104);
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 2;
      ctx.strokeRect(-34, -52, 68, 104);
    }

    // Vertical brass caliper spine
    ctx.fillStyle = isSelected ? PALETTE.goldBright : PALETTE.goldMuted;
    ctx.fillRect(-3, -48, 6, 96);

    // Upper & lower movable jaws
    ctx.fillStyle = PALETTE.timberDark;
    ctx.strokeStyle = isSelected ? PALETTE.goldBright : PALETTE.goldMuted;
    ctx.lineWidth = 1.5;

    // Upper jaw
    ctx.fillRect(-18, -halfGap - 12, 36, 12);
    ctx.strokeRect(-18, -halfGap - 12, 36, 12);

    // Lower jaw
    ctx.fillRect(-18, halfGap, 36, 12);
    ctx.strokeRect(-18, halfGap, 36, 12);

    // Plaster dryness crust indicator on jaws
    if (plaster && plaster.stage !== 'fresh') {
      ctx.strokeStyle =
        plaster.stage === 'dry'
          ? 'rgba(192, 75, 56, 0.8)'
          : plaster.stage === 'nearly_dry'
          ? 'rgba(224, 122, 95, 0.65)'
          : 'rgba(200, 162, 90, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-14, -halfGap - 6);
      ctx.lineTo(14, -halfGap - 6);
      ctx.moveTo(-14, halfGap + 6);
      ctx.lineTo(14, halfGap + 6);
      ctx.stroke();
    }

    // Prominent opening readout badge
    const badgeY = -66;
    ctx.fillStyle = isSelected ? PALETTE.terracottaDeep : PALETTE.timberDark;
    ctx.fillRect(-30, badgeY, 60, 22);
    ctx.strokeStyle = isSelected ? PALETTE.goldBright : PALETTE.goldMuted;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-30, badgeY, 60, 22);

    ctx.fillStyle = PALETTE.parchmentLight;
    ctx.font = 'bold 13px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${caliper.openingMm}mm`, 0, badgeY + 11);

    ctx.restore();
  }
}

function drawLevelIntroBanner(ctx, level) {
  if (!level) {
    return;
  }
  ctx.save();
  ctx.fillStyle = 'rgba(27, 20, 16, 0.78)';
  ctx.fillRect(320, 96, 640, 64);
  ctx.strokeStyle = PALETTE.goldBright;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(320, 96, 640, 64);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 18px Georgia, "Times New Roman", serif';
  ctx.fillText(`LEVEL ${level.id}: ${level.title.toUpperCase()} — ${level.subtitle}`, 640, 120);

  ctx.fillStyle = PALETTE.parchmentLight;
  ctx.font = '13px Georgia, "Times New Roman", serif';
  ctx.fillText(level.description, 640, 144);

  ctx.restore();
}

function drawLevelSelectScreen(ctx, state) {
  ctx.fillStyle = 'rgba(27, 20, 16, 0.72)';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.parchmentLight;
  ctx.font = 'bold 34px Georgia, "Times New Roman", serif';
  ctx.fillText('CAMPAIGN — SELECT SCAFFOLD', LOGICAL_WIDTH / 2, 92);

  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = '15px Georgia, "Times New Roman", serif';
  const statusText = state.campaignProgress.campaignCompleted
    ? 'Campaign Mastered! All 6 Levels Completed'
    : `Unlocked: ${state.campaignProgress.unlockedLevel} / ${TOTAL_LEVELS}  |  Completed: ${state.campaignProgress.completedLevels.length} / ${TOTAL_LEVELS}`;
  ctx.fillText(statusText, LOGICAL_WIDTH / 2, 126);

  const cols = 3;
  const cardW = 320;
  const cardH = 175;
  const gapX = 36;
  const gapY = 28;
  const startX = (LOGICAL_WIDTH - (cols * cardW + (cols - 1) * gapX)) / 2;
  const startY = 170;

  for (let i = 0; i < LEVELS.length; i++) {
    const lvl = LEVELS[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = startX + col * (cardW + gapX);
    const cy = startY + row * (cardH + gapY);

    const unlocked = isLevelUnlocked(state.campaignProgress, lvl.id);
    const completed = isLevelCompleted(state.campaignProgress, lvl.id);
    const selected = state.campaignProgress.selectedLevel === lvl.id;

    ctx.fillStyle = unlocked ? PALETTE.parchmentLight : 'rgba(67, 46, 33, 0.85)';
    ctx.fillRect(cx, cy, cardW, cardH);

    ctx.strokeStyle = selected
      ? PALETTE.goldBright
      : unlocked
      ? PALETTE.terracottaDeep
      : PALETTE.timberLight;
    ctx.lineWidth = selected ? 4 : 2;
    ctx.strokeRect(cx, cy, cardW, cardH);

    ctx.textAlign = 'left';
    ctx.fillStyle = unlocked ? PALETTE.terracottaDeep : PALETTE.parchmentDark;
    ctx.font = 'bold 18px Georgia, "Times New Roman", serif';
    ctx.fillText(`LEVEL ${lvl.id}: ${lvl.title.toUpperCase()}`, cx + 16, cy + 34);

    ctx.fillStyle = unlocked ? PALETTE.inkMuted : PALETTE.parchmentDark;
    ctx.font = 'italic 13px Georgia, "Times New Roman", serif';
    ctx.fillText(lvl.subtitle, cx + 16, cy + 56);

    ctx.fillStyle = unlocked ? PALETTE.ink : PALETTE.parchmentDark;
    ctx.font = '12px Georgia, "Times New Roman", serif';
    ctx.fillText(`Quota: ${lvl.quota}  ·  Time: ${lvl.timeLimitSec}s  ·  Lanes: ${lvl.lanes.length}`, cx + 16, cy + 88);

    const badgeText = completed ? '✓ COMPLETED' : unlocked ? 'UNLOCKED' : 'LOCKED';
    ctx.fillStyle = completed ? '#2d6a4f' : unlocked ? PALETTE.terracotta : PALETTE.timberDark;
    ctx.fillRect(cx + 16, cy + 122, 130, 30);
    ctx.fillStyle = PALETTE.parchmentLight;
    ctx.font = 'bold 12px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText(badgeText, cx + 81, cy + 141);
  }

  const selectedUnlocked = isLevelUnlocked(
    state.campaignProgress,
    state.campaignProgress.selectedLevel
  );
  if (!selectedUnlocked) {
    ctx.textAlign = 'center';
    ctx.fillStyle = state.levelSelectNotice ? '#e07a5f' : PALETTE.goldBright;
    ctx.font = 'bold 14px Georgia, "Times New Roman", serif';
    ctx.fillText('LOCKED — Complete the previous level to unlock.', LOGICAL_WIDTH / 2, 586);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.parchmentLight;
  ctx.font = '14px Georgia, "Times New Roman", serif';
  ctx.fillText('Arrow Keys: Select  |  Enter / Click: Launch  |  Esc: Back to Menu', LOGICAL_WIDTH / 2, 620);
}

function drawStatusModal(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(27, 20, 16, 0.62)';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  const w = 480;
  const h = 180;
  const x = (LOGICAL_WIDTH - w) / 2;
  const y = (LOGICAL_HEIGHT - h) / 2;

  ctx.fillStyle = PALETTE.parchmentLight;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.terracottaDeep;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 30px Georgia, "Times New Roman", serif';
  ctx.fillText(title, LOGICAL_WIDTH / 2, y + 76);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '17px Georgia, "Times New Roman", serif';
  ctx.fillText(subtitle, LOGICAL_WIDTH / 2, y + 124);
}
