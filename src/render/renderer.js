import { GAME_STATES } from '../state.js';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../input.js';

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

  if (state.mode === GAME_STATES.MENU) {
    drawMenuOverlay(ctx, state.elapsedTime);
  } else if (state.mode === GAME_STATES.PLAYING) {
    drawPlayingHud(ctx);
  } else if (state.mode === GAME_STATES.PAUSED) {
    drawPlayingHud(ctx);
    drawStatusModal(ctx, 'WORK PAUSED', 'Press Esc or Enter to resume');
  } else if (state.mode === GAME_STATES.WON) {
    drawStatusModal(ctx, 'DOME COMPLETED', 'Press Enter to return to menu');
  } else if (state.mode === GAME_STATES.LOST) {
    drawStatusModal(ctx, 'SCAFFOLD COMPROMISED', 'Press Enter to return to menu');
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

  // Subtle fresco dome rib silhouettes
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

  // Soft oculus light shaft
  const pulse = 0.05 + Math.sin(elapsedTime * 0.8) * 0.015;
  const oculusGrad = ctx.createRadialGradient(640, 90, 20, 640, 260, 420);
  oculusGrad.addColorStop(0, `rgba(225, 190, 117, ${pulse + 0.16})`);
  oculusGrad.addColorStop(1, 'rgba(225, 190, 117, 0)');
  ctx.fillStyle = oculusGrad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
}

function drawTimberScaffold(ctx) {
  // Vertical timber posts
  const postXs = [130, 360, 920, 1150];
  for (const x of postXs) {
    ctx.fillStyle = PALETTE.timberDark;
    ctx.fillRect(x - 10, 48, 20, LOGICAL_HEIGHT - 48);
    ctx.fillStyle = PALETTE.timberMid;
    ctx.fillRect(x - 6, 48, 6, LOGICAL_HEIGHT - 48);
  }

  // Horizontal scaffold walkways
  const deckYs = [190, 390, 590];
  for (const y of deckYs) {
    ctx.fillStyle = PALETTE.timberDark;
    ctx.fillRect(70, y, LOGICAL_WIDTH - 140, 18);
    ctx.fillStyle = PALETTE.timberLight;
    ctx.fillRect(70, y, LOGICAL_WIDTH - 140, 4);

    // Muted gold joinery pins
    ctx.fillStyle = PALETTE.goldMuted;
    for (const x of postXs) {
      ctx.beginPath();
      ctx.arc(x, y + 9, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Diagonal bracing
  ctx.strokeStyle = PALETTE.timberMid;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(130, 198);
  ctx.lineTo(360, 398);
  ctx.moveTo(1150, 198);
  ctx.lineTo(920, 398);
  ctx.moveTo(130, 398);
  ctx.lineTo(360, 598);
  ctx.moveTo(1150, 398);
  ctx.lineTo(920, 598);
  ctx.stroke();

  // Outer architectural frame
  ctx.strokeStyle = PALETTE.terracottaDeep;
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, LOGICAL_WIDTH - 36, LOGICAL_HEIGHT - 36);
  ctx.strokeStyle = PALETTE.goldMuted;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(26, 26, LOGICAL_WIDTH - 52, LOGICAL_HEIGHT - 52);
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
  ctx.fillText('Click or press Enter / Space to enter the scaffold', LOGICAL_WIDTH / 2, cardY + 272);
}

function drawPlayingHud(ctx) {
  ctx.fillStyle = 'rgba(36, 24, 17, 0.85)';
  ctx.fillRect(42, 34, LOGICAL_WIDTH - 84, 44);
  ctx.strokeStyle = PALETTE.goldMuted;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(42, 34, LOGICAL_WIDTH - 84, 44);

  ctx.fillStyle = PALETTE.parchmentLight;
  ctx.font = 'bold 16px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.fillText('FRESCO CALIPER — DOME SCAFFOLD', 62, 62);

  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = '15px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'right';
  ctx.fillText('FOUNDATION READY  |  ESC: PAUSE', LOGICAL_WIDTH - 62, 62);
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
